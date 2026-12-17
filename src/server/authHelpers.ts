import crypto from 'node:crypto';

const STATE_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING_STATES = 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_SESSIONS = 5000;
const MAX_USERS = 2000;
const RESET_TTL_MS = 15 * 60 * 1000;

export const STRICT_EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PHONE_10_REGEX = /^\d{10}$/;
export const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S{8,64}$/;

export interface ServerSessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  avatarUrl: string;
  provider: 'google' | 'password' | 'demo';
}

interface PendingStateEntry {
  nonceHash: string;
  expiresAt: number;
}

interface SessionEntry {
  user: ServerSessionUser;
  accessToken?: string;
  expiresAt: number;
}

interface RegisteredUserRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  passwordSalt: string;
  passwordHash: string;
}

interface PendingResetEntry {
  email: string;
  expiresAt: number;
}

interface PendingStripeOrder {
  appointments: {id: string; folio: string; petName: string; serviceName: string; amountMxn: number}[];
  totalMxn: number;
  createdAt: number;
}

const globalStore = globalThis as typeof globalThis & {
  __clinicOAuthStates?: Map<string, PendingStateEntry>;
  __clinicSessions?: Map<string, SessionEntry>;
  __clinicUsers?: Map<string, RegisteredUserRecord>;
  __clinicResetTokens?: Map<string, PendingResetEntry>;
  __clinicStripePending?: Map<string, PendingStripeOrder>;
  __clinicStripeConsumed?: Set<string>;
};

const pendingStates: Map<string, PendingStateEntry> = (globalStore.__clinicOAuthStates ??= new Map());
const sessions: Map<string, SessionEntry> = (globalStore.__clinicSessions ??= new Map());
const registeredUsers: Map<string, RegisteredUserRecord> = (globalStore.__clinicUsers ??= new Map());
const resetTokens: Map<string, PendingResetEntry> = (globalStore.__clinicResetTokens ??= new Map());
export const pendingStripeOrders: Map<string, PendingStripeOrder> =
  (globalStore.__clinicStripePending ??= new Map());
export const consumedStripeSessions: Set<string> =
  (globalStore.__clinicStripeConsumed ??= new Set());

export const STATE_COOKIE_NAME = 'oauth_state_nonce';
export const SESSION_COOKIE_NAME = 'oauth_session';

export function getAppUrl(): string {
  const raw = process.env['APP_URL'] || 'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

export function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  return originHeader === getExpectedOrigin();
}

export function getRedirectUri(callbackPath = '/auth/callback'): string {
  return `${getAppUrl()}${callbackPath}`;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function createOAuthState(): {state: string; nonce: string} {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS,
  });
  return {state, nonce};
}

export function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined,
): boolean {
  if (!incomingState || !cookieNonce) return false;
  const entry = pendingStates.get(incomingState);
  if (!entry) return false;
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return false;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  return expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function createSession(user: ServerSessionUser, accessToken?: string): string {
  const now = Date.now();
  for (const [key, entry] of sessions.entries()) {
    if (entry.expiresAt <= now) sessions.delete(key);
  }
  while (sessions.size >= MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
  const sessionId = crypto.randomBytes(32).toString('hex');
  sessions.set(sessionId, {user, accessToken, expiresAt: now + SESSION_TTL_MS});
  return sessionId;
}

export function getSession(sessionId: string | undefined): SessionEntry | null {
  if (!sessionId) return null;
  const entry = sessions.get(sessionId);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    sessions.delete(sessionId);
    return null;
  }
  return entry;
}

export function deleteSession(sessionId: string | undefined): void {
  if (sessionId) sessions.delete(sessionId);
}

export function hashPassword(password: string): {salt: string; hash: string} {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return {salt, hash: derived};
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  return actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function registerUserAccount(data: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): ServerSessionUser {
  const normalizedEmail = data.email.trim().toLowerCase();
  while (registeredUsers.size >= MAX_USERS) {
    const oldestKey = registeredUsers.keys().next().value;
    if (!oldestKey) break;
    registeredUsers.delete(oldestKey);
  }
  const {salt, hash} = hashPassword(data.password);
  const id = `usr-${crypto.randomBytes(6).toString('hex')}`;
  const record: RegisteredUserRecord = {
    id,
    fullName: data.fullName.trim(),
    email: normalizedEmail,
    phone: data.phone.trim(),
    address: 'Ciudad de México',
    passwordSalt: salt,
    passwordHash: hash,
  };
  registeredUsers.set(normalizedEmail, record);
  return {
    id: record.id,
    fullName: record.fullName,
    email: record.email,
    phone: record.phone,
    address: record.address,
    avatarUrl: '/src/assets/images/tutor_avatar_1797463760816.jpg',
    provider: 'password',
  };
}

export function findRegisteredUser(email: string): RegisteredUserRecord | undefined {
  return registeredUsers.get(email.trim().toLowerCase());
}

export function updateRegisteredUserPassword(email: string, newPassword: string): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = registeredUsers.get(normalizedEmail);
  const {salt, hash} = hashPassword(newPassword);
  if (existing) {
    existing.passwordSalt = salt;
    existing.passwordHash = hash;
    registeredUsers.set(normalizedEmail, existing);
    return true;
  }
  const nameGuess = normalizedEmail
    .split('@')[0]
    .replace(/[._-]+/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());
  registeredUsers.set(normalizedEmail, {
    id: `usr-${crypto.randomBytes(6).toString('hex')}`,
    fullName: nameGuess || 'Tutor Clínico',
    email: normalizedEmail,
    phone: '5541289034',
    address: 'Ciudad de México',
    passwordSalt: salt,
    passwordHash: hash,
  });
  return true;
}

export function createPasswordResetToken(email: string): string {
  const token = crypto.randomBytes(24).toString('hex');
  resetTokens.set(token, {
    email: email.trim().toLowerCase(),
    expiresAt: Date.now() + RESET_TTL_MS,
  });
  return token;
}

export function consumePasswordResetToken(token: string): string | null {
  const entry = resetTokens.get(token);
  if (!entry) return null;
  resetTokens.delete(token);
  if (entry.expiresAt <= Date.now()) return null;
  return entry.email;
}

export function isValidLuhnCard(cardDigits: string): boolean {
  if (!/^\d{16}$/.test(cardDigits)) return false;
  let sum = 0;
  let shouldDouble = false;
  for (let i = cardDigits.length - 1; i >= 0; i--) {
    let digit = Number(cardDigits[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

export function detectCardBrand(cardDigits: string): string {
  if (cardDigits.startsWith('4')) return 'Visa';
  if (/^5[1-5]/.test(cardDigits)) return 'Mastercard';
  if (/^3[47]/.test(cardDigits)) return 'American Express';
  return 'Tarjeta bancaria';
}

export function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? {type: 'OAUTH_AUTH_SUCCESS'}
    : {type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'No se pudo completar el acceso con Google'};
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Autenticación con Google completada. Esta ventana se cerrará automáticamente.'
    : 'No fue posible iniciar sesión con Google. Puedes cerrar esta ventana.';

  return `<!doctype html>
<html lang="es">
  <head><meta charset="utf-8" /><title>Autenticación con Google</title></head>
  <body style="font-family:Inter,Arial,sans-serif;padding:24px;color:#1a1c1e;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/inicio';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}

export function renderStripeReturnHtml(
  status: 'success' | 'cancel',
  sessionId?: string,
): string {
  const payload =
    status === 'success' && sessionId
      ? {type: 'STRIPE_CHECKOUT_SUCCESS', sessionId}
      : {type: 'STRIPE_CHECKOUT_CANCEL'};
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText =
    status === 'success'
      ? 'Pago procesado en Stripe. Confirmando comprobante en el portal...'
      : 'Pago cancelado en Stripe. Puedes cerrar esta ventana.';

  return `<!doctype html>
<html lang="es">
  <head><meta charset="utf-8" /><title>Stripe Checkout · Clínica Veterinaria</title></head>
  <body style="font-family:Inter,Arial,sans-serif;padding:24px;color:#1a1c1e;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/pagos';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}
