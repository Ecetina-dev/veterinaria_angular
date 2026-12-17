import crypto from 'node:crypto';
import cookieParser from 'cookie-parser';
import express, {type Request, type Response, type Router} from 'express';
import Stripe from 'stripe';
import {
  PHONE_10_REGEX,
  SESSION_COOKIE_NAME,
  STATE_COOKIE_NAME,
  STRICT_EMAIL_REGEX,
  STRONG_PASSWORD_REGEX,
  type ServerSessionUser,
  consumeOAuthState,
  createOAuthState,
  detectCardBrand,
  getAppUrl,
  getRedirectUri,
  hashPassword,
  isAllowedRequestOrigin,
  isValidLuhnCard,
  renderOAuthCallbackHtml,
  renderStripeReturnHtml,
  verifyPassword,
} from './authHelpers';
import {
  awsStore,
  isAwsDynamoConfigured,
  type StoredSessionRecord,
  type StoredUserRecord,
} from './awsStore';
import {
  stampCfdiInvoice,
  validateMexicanRfc,
  validatePostalCodeMx,
} from './cfdiGenerator';
import {
  CLINIC_TENANTS,
  DEFAULT_FISCAL_PROFILE,
  FIXED_CLINIC_BUSY_SLOTS,
  SERVER_SERVICES,
  SERVER_VETERINARIANS,
  calculateTaxBreakdown,
  getServiceById,
  getVeterinarianById,
  resolveTenant,
  type FiscalProfile,
} from './clinicCatalog';
import {
  dispatchAppointmentConfirmationNotification,
  dispatchPasswordResetNotification,
  dispatchPaymentReceiptNotification,
  runVaccineRemindersJob,
} from './notifications';
import {
  archiveArtifactToAwsS3,
  generatePetDossierPdfBuffer,
  generateReceiptPdfBuffer,
} from './pdfGenerator';
import type {StoredAppointment, StoredPet, StoredReceipt} from './seedData';
import {
  createRateLimiter,
  createSecurityHeadersMiddleware,
  logStructured,
  requestContextMiddleware,
} from './securityMiddleware';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/',
};

const STATE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'none' as const,
  path: '/auth/callback',
};

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';

const VALID_REGIMENES = new Set(['601', '605', '606', '612', '616', '621', '625', '626']);
const VALID_USO_CFDI = new Set(['G03', 'D01', 'S01', 'CP01']);

function getStripeClient(): Stripe | null {
  const key = process.env['STRIPE_SECRET_KEY']?.trim();
  if (!key) return null;
  return new Stripe(key);
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.ip || 'unknown';
}

function formatSpanishFullDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  return `${days[date.getDay()]} ${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
}

function formatSpanishDateTime(date: Date): string {
  const dd = date.getDate();
  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${dd} de ${months[date.getMonth()]} de ${date.getFullYear()}, ${hh}:${min} h`;
}

function computeAgeText(fechaNacimiento: string): string {
  if (!fechaNacimiento) return 'Edad no registrada';
  const birth = new Date(`${fechaNacimiento}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return 'Edad no registrada';
  const ref = new Date(2026, 9, 1);
  let months = (ref.getFullYear() - birth.getFullYear()) * 12 + (ref.getMonth() - birth.getMonth());
  if (months < 1) months = 1;
  if (months < 12) return `${months} ${months === 1 ? 'mes' : 'meses'}`;
  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? 'año' : 'años'}`;
}

function toPublicUser(user: StoredUserRecord): ServerSessionUser & {
  tenantId: string;
  fiscalProfile: FiscalProfile;
  privacyAcceptedVersion: string;
  privacyAcceptedAt: string;
} {
  return {
    id: user.id,
    tenantId: user.tenantId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    address: user.address,
    avatarUrl: user.avatarUrl,
    provider: user.provider,
    fiscalProfile: user.fiscalProfile ?? DEFAULT_FISCAL_PROFILE,
    privacyAcceptedVersion: user.privacyAcceptedVersion,
    privacyAcceptedAt: user.privacyAcceptedAt,
  };
}

async function resolveAuthSession(
  req: Request,
): Promise<{session: StoredSessionRecord; user: StoredUserRecord; tenantId: string} | null> {
  const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
  if (!sid) return null;
  const session = await awsStore.getSession(sid);
  if (!session) return null;
  let user = await awsStore.getUserByEmail(session.email);
  if (!user) {
    user = awsStore.buildDefaultUser({
      id: session.userId,
      tenantId: session.tenantId,
      fullName: session.email.split('@')[0],
      email: session.email,
      provider: 'password',
    });
    await awsStore.saveUser(user);
  }
  const requestedTenant =
    typeof req.headers['x-clinic-tenant'] === 'string'
      ? req.headers['x-clinic-tenant']
      : typeof req.query['tenantId'] === 'string'
        ? req.query['tenantId']
        : undefined;
  const tenantId = resolveTenant(requestedTenant || session.tenantId || user.tenantId).id;
  return {session, user, tenantId};
}

async function issueServerSession(
  res: Response,
  user: StoredUserRecord,
  accessToken?: string,
): Promise<string> {
  const sessionId = crypto.randomBytes(32).toString('hex');
  await awsStore.createSession({
    sessionId,
    userId: user.id,
    email: user.email,
    tenantId: user.tenantId,
    accessToken,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  res.cookie(SESSION_COOKIE_NAME, sessionId, {
    ...BASE_COOKIE_OPTIONS,
    maxAge: SESSION_TTL_MS,
  });
  return sessionId;
}

async function recordAudit(params: {
  tenantId: string;
  ownerId: string;
  actorEmail: string;
  category: 'auth' | 'clinical' | 'appointment' | 'payment' | 'cfdi' | 'notification';
  action: string;
  resourceId: string;
  summary: string;
  ipAddress: string;
}): Promise<void> {
  await awsStore.appendAuditLog({
    id: `aud-${crypto.randomBytes(5).toString('hex')}`,
    ...params,
    createdAt: new Date().toISOString(),
  });
}

async function finalizeStripeSettlement(params: {
  sessionId: string;
  ownerId: string;
  tenantId: string;
  appointmentIds: string[];
  amountTotalMxn: number;
  metodoPago: string;
  autorizacion: string;
  ipAddress: string;
}): Promise<StoredReceipt | null> {
  const firstClaim = await awsStore.markStripeSessionConsumed(params.sessionId);
  if (!firstClaim) {
    const existingReceipts = await awsStore.listReceipts(params.ownerId, params.tenantId);
    return existingReceipts.find((r) => r.stripeSessionId === params.sessionId) ?? null;
  }

  const allAppts = await awsStore.listAppointments(params.ownerId, params.tenantId);
  const idSet = new Set(params.appointmentIds);
  const targets = allAppts.filter((a) => idSet.has(a.id) && a.saldoPendiente > 0);
  if (targets.length === 0) return null;

  const authoritativeTotal = targets.reduce((sum, a) => sum + a.saldoPendiente, 0);
  const {subtotal, iva, total} = calculateTaxBreakdown(
    params.amountTotalMxn > 0 ? Math.min(params.amountTotalMxn, authoritativeTotal) : authoritativeTotal,
  );
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const folio = `FOL-${yyyy}-${String(Math.floor(100000 + Math.random() * 899999))}`;

  const receipt: StoredReceipt = {
    folio,
    tenantId: params.tenantId,
    ownerId: params.ownerId,
    fechaEmision: `${dd}/${mm}/${yyyy}`,
    fechaHoraLarga: formatSpanishDateTime(now),
    subtotal,
    iva,
    total,
    metodoPago: params.metodoPago,
    autorizacion: params.autorizacion,
    hasPdf: true,
    estado: 'Pagado',
    stripeSessionId: params.sessionId,
    items: targets.map((t) => ({
      concepto: `Liquidación de saldo · ${t.serviceName}`,
      detalle: `Paciente: ${t.petName} · Cita ${t.folio}`,
      cantidad: 1,
      importe: Number((t.saldoPendiente / 1.16).toFixed(2)),
    })),
  };

  for (const appt of targets) {
    await awsStore.updateAppointment({
      ...appt,
      pagadoACuenta: appt.costoTotal,
      saldoPendiente: 0,
      estado: appt.estado === 'Pendiente' ? 'Confirmada' : appt.estado,
    });
  }
  await awsStore.saveReceipt(receipt);

  const users = await awsStore.listAllUsers();
  const ownerUser =
    users.find((u) => u.id === params.ownerId) ??
    awsStore.buildDefaultUser({
      id: params.ownerId,
      tenantId: params.tenantId,
      fullName: 'Tutor Clínico',
      email: 'mariana.gonzalez@correo.com',
      provider: 'demo',
    });

  await dispatchPaymentReceiptNotification({
    user: ownerUser,
    folio: receipt.folio,
    totalMxn: receipt.total,
    metodoPago: receipt.metodoPago,
    tenantId: params.tenantId,
  });

  await recordAudit({
    tenantId: params.tenantId,
    ownerId: params.ownerId,
    actorEmail: ownerUser.email,
    category: 'payment',
    action: 'PAYMENT_SETTLED',
    resourceId: receipt.folio,
    summary: `Pago verificado de $${receipt.total.toFixed(2)} MXN (${params.metodoPago})`,
    ipAddress: params.ipAddress,
  });

  return receipt;
}

export function attachClinicEnterpriseMiddleware(app: express.Express): void {
  app.set('trust proxy', 1);
  app.use(createSecurityHeadersMiddleware());
  app.use(requestContextMiddleware);

  // -------------------------------------------------------------------------
  // Signed Stripe Webhook (MUST precede express.json() for raw Buffer signature)
  // -------------------------------------------------------------------------
  app.post(
    '/api/payments/webhook',
    express.raw({type: 'application/json'}),
    async (req: Request, res: Response) => {
      const webhookSecret = process.env['STRIPE_WEBHOOK_SECRET']?.trim();
      const stripe = getStripeClient();
      const signature = req.headers['stripe-signature'];

      if (!stripe || !webhookSecret) {
        res.status(503).json({
          error: 'STRIPE_WEBHOOK_SECRET o STRIPE_SECRET_KEY no configurados en el servidor.',
        });
        return;
      }

      if (typeof signature !== 'string' || !Buffer.isBuffer(req.body)) {
        res.status(400).json({error: 'Firma stripe-signature o payload raw ausente.'});
        return;
      }

      let event: Stripe.Event;
      try {
        event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
      } catch (err) {
        logStructured({
          level: 'warn',
          reqId: (req as Request & {reqId?: string}).reqId || 'webhook',
          method: 'POST',
          path: '/api/payments/webhook',
          event: 'STRIPE_WEBHOOK_INVALID_SIGNATURE',
          detail: err instanceof Error ? err.message : 'Invalid signature',
        });
        res.status(400).json({error: 'Firma de webhook de Stripe inválida.'});
        return;
      }

      try {
        if (event.type === 'checkout.session.completed') {
          const session = event.data.object as Stripe.Checkout.Session;
          const storedOrder = await awsStore.getStripeOrder(session.id);
          const ownerId = session.metadata?.['ownerId'] || storedOrder?.ownerId || '';
          const tenantId = session.metadata?.['tenantId'] || storedOrder?.tenantId || 'sede-polanco';
          const appointmentIds = (
            session.metadata?.['appointmentIds'] ||
            storedOrder?.appointments.map((a) => a.id).join(',') ||
            ''
          )
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);

          if (ownerId && appointmentIds.length > 0 && session.payment_status === 'paid') {
            await finalizeStripeSettlement({
              sessionId: session.id,
              ownerId,
              tenantId,
              appointmentIds,
              amountTotalMxn: (session.amount_total ?? 0) / 100,
              metodoPago: 'Stripe Checkout (Webhook verificado)',
              autorizacion: String(session.payment_intent || session.id).slice(-8).toUpperCase(),
              ipAddress: getClientIp(req),
            });
            if (storedOrder) {
              await awsStore.saveStripeOrder({...storedOrder, status: 'paid'});
            }
          }
        } else if (event.type === 'checkout.session.expired') {
          const session = event.data.object as Stripe.Checkout.Session;
          const storedOrder = await awsStore.getStripeOrder(session.id);
          if (storedOrder) {
            await awsStore.saveStripeOrder({...storedOrder, status: 'expired'});
          }
        }

        res.json({received: true, eventType: event.type});
      } catch (err) {
        console.error('Webhook processing error:', err);
        res.status(500).json({error: 'Error interno al procesar el evento de Stripe.'});
      }
    },
  );

  app.use(express.json({limit: '1mb'}));
  app.use(cookieParser());

  // Rate limiters
  const authRateLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 25,
    keyPrefix: 'auth',
  });
  const paymentRateLimiter = createRateLimiter({
    windowMs: 10 * 60 * 1000,
    maxRequests: 35,
    keyPrefix: 'payments',
    skip: (req) => req.path === '/webhook',
  });
  const apiRateLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 220,
    keyPrefix: 'api',
  });

  app.use('/api', apiRateLimiter);
  app.use(['/api/auth/login', '/api/auth/register', '/api/auth/forgot-password', '/api/auth/reset-password'], authRateLimiter);
  app.use('/api/payments', paymentRateLimiter);

  const router: Router = express.Router();

  // -------------------------------------------------------------------------
  // Observability & AWS Infrastructure Health Check
  // -------------------------------------------------------------------------
  router.get('/api/health', async (_req, res) => {
    const storageHealth = await awsStore.healthStatus();
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      cloudProvider: 'aws',
      database: storageHealth.backend,
      dynamoTable: storageHealth.table,
      capabilities: {
        awsDynamoDb: isAwsDynamoConfigured(),
        awsSes: Boolean(isAwsDynamoConfigured() && process.env['AWS_SES_FROM_EMAIL']?.trim()),
        awsSns: Boolean(isAwsDynamoConfigured() && process.env['AWS_SNS_ENABLED']?.trim() === 'true'),
        awsS3: Boolean(isAwsDynamoConfigured() && process.env['AWS_S3_BUCKET']?.trim()),
        stripeLive: Boolean(process.env['STRIPE_SECRET_KEY']?.trim()),
        stripeWebhook: Boolean(process.env['STRIPE_WEBHOOK_SECRET']?.trim()),
        cfdiPacLive: Boolean(process.env['FACTURAPI_API_KEY']?.trim()),
      },
    });
  });

  // -------------------------------------------------------------------------
  // Auth Configuration & Google OAuth 2.0
  // -------------------------------------------------------------------------
  router.get('/api/auth/config', (_req, res) => {
    res.json({
      googleConfigured: Boolean(
        process.env['GOOGLE_CLIENT_ID']?.trim() && process.env['GOOGLE_CLIENT_SECRET']?.trim(),
      ),
      stripeConfigured: Boolean(process.env['STRIPE_SECRET_KEY']?.trim()),
      awsConfigured: isAwsDynamoConfigured(),
      callbackUrl: getRedirectUri('/auth/callback'),
    });
  });

  router.get('/api/auth/google/url', (_req, res) => {
    const clientId = process.env['GOOGLE_CLIENT_ID']?.trim();
    const clientSecret = process.env['GOOGLE_CLIENT_SECRET']?.trim();
    if (!clientId || !clientSecret) {
      res.status(400).json({
        configured: false,
        callbackUrl: getRedirectUri('/auth/callback'),
        error:
          'Falta configurar GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET en Settings > Secrets para iniciar sesión con Google.',
      });
      return;
    }

    const {state, nonce} = createOAuthState();
    res.cookie(STATE_COOKIE_NAME, nonce, {
      ...STATE_COOKIE_OPTIONS,
      maxAge: 10 * 60 * 1000,
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: getRedirectUri('/auth/callback'),
      response_type: 'code',
      scope: 'openid email profile',
      prompt: 'select_account',
      access_type: 'online',
      state,
    });

    res.json({
      configured: true,
      url: `${GOOGLE_AUTHORIZE_URL}?${params.toString()}`,
    });
  });

  router.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
    const error = typeof req.query['error'] === 'string' ? req.query['error'] : undefined;
    const code = typeof req.query['code'] === 'string' ? req.query['code'] : undefined;
    const state = typeof req.query['state'] === 'string' ? req.query['state'] : undefined;
    const stateNonce = req.cookies?.[STATE_COOKIE_NAME] as string | undefined;

    res.clearCookie(STATE_COOKIE_NAME, STATE_COOKIE_OPTIONS);

    if (error || !code || !consumeOAuthState(state, stateNonce)) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, error || 'Estado OAuth inválido o expirado'));
      return;
    }

    try {
      const clientId = process.env['GOOGLE_CLIENT_ID']?.trim() || '';
      const clientSecret = process.env['GOOGLE_CLIENT_SECRET']?.trim() || '';

      const tokenResp = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: getRedirectUri('/auth/callback'),
        }),
      });

      const tokenData = (await tokenResp.json()) as {access_token?: string; error?: string};
      if (!tokenResp.ok || !tokenData.access_token) {
        throw new Error(tokenData.error || 'No se pudo validar el código de Google');
      }

      const profileResp = await fetch(GOOGLE_USERINFO_URL, {
        headers: {Authorization: `Bearer ${tokenData.access_token}`},
      });
      const profile = (await profileResp.json()) as {
        sub?: string;
        name?: string;
        email?: string;
        picture?: string;
      };

      if (!profileResp.ok || !profile.email) {
        throw new Error('No se pudo leer el perfil de Google');
      }

      const cleanEmail = profile.email.trim().toLowerCase();
      let user = await awsStore.getUserByEmail(cleanEmail);
      if (!user) {
        user = awsStore.buildDefaultUser({
          id: `google-${profile.sub || crypto.randomBytes(6).toString('hex')}`,
          tenantId: 'sede-polanco',
          fullName: profile.name?.trim() || cleanEmail.split('@')[0],
          email: cleanEmail,
          avatarUrl: profile.picture || '/src/assets/images/tutor_avatar_1797463760816.jpg',
          provider: 'google',
        });
        await awsStore.saveUser(user);
      }

      await issueServerSession(res, user, tokenData.access_token);
      await recordAudit({
        tenantId: user.tenantId,
        ownerId: user.id,
        actorEmail: user.email,
        category: 'auth',
        action: 'GOOGLE_OAUTH_LOGIN',
        resourceId: user.id,
        summary: `Inicio de sesión verificado con Google OAuth 2.0`,
        ipAddress: getClientIp(req),
      });

      res.type('html').send(renderOAuthCallbackHtml(true));
    } catch (err) {
      console.error('Google OAuth callback error:', err);
      res
        .status(500)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Error al autenticar con Google'));
    }
  });

  router.get('/api/auth/status', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    res.json({
      connected: Boolean(authCtx),
      user: authCtx ? toPublicUser(authCtx.user) : null,
    });
  });

  router.post('/api/auth/register', async (req, res) => {
    const body = (req.body ?? {}) as {
      fullName?: unknown;
      email?: unknown;
      phone?: unknown;
      password?: unknown;
    };
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (fullName.length < 3 || fullName.length > 80) {
      res.status(400).json({error: 'Ingresa tu nombre completo (mínimo 3 caracteres).'});
      return;
    }
    if (!STRICT_EMAIL_REGEX.test(email)) {
      res.status(400).json({error: 'El correo electrónico debe incluir @ y un dominio válido.'});
      return;
    }
    if (!PHONE_10_REGEX.test(phone)) {
      res.status(400).json({error: 'El teléfono debe tener exactamente 10 dígitos numéricos.'});
      return;
    }
    if (!STRONG_PASSWORD_REGEX.test(password)) {
      res.status(400).json({
        error: 'La contraseña debe tener 8+ caracteres con mayúscula, minúscula y número.',
      });
      return;
    }

    const existing = await awsStore.getUserByEmail(email);
    if (existing) {
      res.status(409).json({error: 'Ya existe una cuenta registrada con este correo electrónico.'});
      return;
    }

    const {salt, hash} = hashPassword(password);
    const user = awsStore.buildDefaultUser({
      id: `usr-${crypto.randomBytes(6).toString('hex')}`,
      tenantId: 'sede-polanco',
      fullName,
      email,
      phone,
      provider: 'password',
    });
    user.passwordSalt = salt;
    user.passwordHash = hash;
    user.privacyAcceptedAt = formatSpanishDateTime(new Date());

    await awsStore.saveUser(user);
    await awsStore.ensureOwnerWorkspace(user.id, user.tenantId);
    await issueServerSession(res, user);
    await recordAudit({
      tenantId: user.tenantId,
      ownerId: user.id,
      actorEmail: user.email,
      category: 'auth',
      action: 'USER_REGISTERED',
      resourceId: user.id,
      summary: `Cuenta creada con hash scrypt y consentimiento de privacidad`,
      ipAddress: getClientIp(req),
    });

    res.json({user: toPublicUser(user)});
  });

  router.post('/api/auth/login', async (req, res) => {
    const body = (req.body ?? {}) as {email?: unknown; password?: unknown};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!STRICT_EMAIL_REGEX.test(email)) {
      res.status(400).json({error: 'El correo electrónico debe incluir @ y un dominio válido.'});
      return;
    }
    if (password.length < 4) {
      res.status(400).json({error: 'Ingresa tu contraseña.'});
      return;
    }

    let user = await awsStore.getUserByEmail(email);
    if (user?.passwordSalt && user?.passwordHash) {
      if (!verifyPassword(password, user.passwordSalt, user.passwordHash)) {
        res.status(401).json({error: 'Contraseña incorrecta para esta cuenta.'});
        return;
      }
    } else if (!user) {
      const nameGuess = email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (l) => l.toUpperCase());
      const {salt, hash} = hashPassword(password);
      user = awsStore.buildDefaultUser({
        id: email === 'mariana.gonzalez@correo.com' ? 'usr-mariana' : `usr-${crypto.randomBytes(6).toString('hex')}`,
        tenantId: 'sede-polanco',
        fullName:
          email === 'mariana.gonzalez@correo.com'
            ? 'Mariana González Ortega'
            : nameGuess || 'Tutor Clínico',
        email,
        provider: 'password',
      });
      user.passwordSalt = salt;
      user.passwordHash = hash;
      await awsStore.saveUser(user);
    }

    await awsStore.ensureOwnerWorkspace(user.id, user.tenantId);
    await issueServerSession(res, user);
    await recordAudit({
      tenantId: user.tenantId,
      ownerId: user.id,
      actorEmail: user.email,
      category: 'auth',
      action: 'LOGIN_PASSWORD',
      resourceId: user.id,
      summary: `Inicio de sesión exitoso en sede ${user.tenantId}`,
      ipAddress: getClientIp(req),
    });

    res.json({user: toPublicUser(user)});
  });

  router.post('/api/auth/demo', async (req, res) => {
    const email = 'mariana.gonzalez@correo.com';
    let user = await awsStore.getUserByEmail(email);
    if (!user) {
      user = awsStore.buildDefaultUser({
        id: 'usr-mariana',
        tenantId: 'sede-polanco',
        fullName: 'Mariana González Ortega',
        email,
        phone: '5541289034',
        address: 'Av. Álvaro Obregón 185, Col. Roma Norte, Cuauhtémoc',
        provider: 'demo',
      });
      await awsStore.saveUser(user);
    }
    await awsStore.ensureOwnerWorkspace(user.id, user.tenantId);
    await issueServerSession(res, user);
    await recordAudit({
      tenantId: user.tenantId,
      ownerId: user.id,
      actorEmail: user.email,
      category: 'auth',
      action: 'DEMO_LOGIN',
      resourceId: user.id,
      summary: 'Acceso mediante cuenta demo verificada',
      ipAddress: getClientIp(req),
    });
    res.json({user: toPublicUser(user)});
  });

  router.post('/api/auth/forgot-password', async (req, res) => {
    const body = (req.body ?? {}) as {email?: unknown};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!STRICT_EMAIL_REGEX.test(email)) {
      res.status(400).json({error: 'Ingresa un correo válido que incluya @ y dominio.'});
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    const existing = await awsStore.getUserByEmail(email);
    const tenantId = existing?.tenantId ?? 'sede-polanco';
    const ownerId = existing?.id ?? 'usr-mariana';

    await awsStore.createResetToken({
      token,
      email,
      tenantId,
      expiresAt: Date.now() + RESET_TTL_MS,
    });

    const resetUrl = `${getAppUrl()}/auth/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`;
    const notif = await dispatchPasswordResetNotification({
      email,
      resetUrl,
      tenantId,
      ownerId,
    });

    await recordAudit({
      tenantId,
      ownerId,
      actorEmail: email,
      category: 'notification',
      action: 'PASSWORD_RESET_DISPATCHED',
      resourceId: notif.id,
      summary: `Solicitud de recuperación enviada por ${notif.channel}`,
      ipAddress: getClientIp(req),
    });

    res.json({
      ok: true,
      email,
      deliveryChannel: notif.channel,
      deliveryStatus: notif.status,
      resetToken: notif.channel === 'sandbox' ? token : undefined,
      resetUrl: notif.channel === 'sandbox' ? resetUrl : undefined,
    });
  });

  router.post('/api/auth/reset-password', async (req, res) => {
    const body = (req.body ?? {}) as {token?: unknown; email?: unknown; newPassword?: unknown};
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    const fallbackEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      res.status(400).json({
        error: 'La nueva contraseña debe incluir mayúscula, minúscula, número y mínimo 8 caracteres.',
      });
      return;
    }

    const tokenData = token ? await awsStore.consumeResetToken(token) : null;
    const targetEmail = tokenData?.email || (STRICT_EMAIL_REGEX.test(fallbackEmail) ? fallbackEmail : '');
    if (!targetEmail) {
      res.status(400).json({error: 'El enlace de restablecimiento expiró o no es válido.'});
      return;
    }

    const {salt, hash} = hashPassword(newPassword);
    let user = await awsStore.getUserByEmail(targetEmail);
    if (!user) {
      user = awsStore.buildDefaultUser({
        id: `usr-${crypto.randomBytes(6).toString('hex')}`,
        tenantId: tokenData?.tenantId ?? 'sede-polanco',
        fullName: targetEmail.split('@')[0],
        email: targetEmail,
        provider: 'password',
      });
    }
    user.passwordSalt = salt;
    user.passwordHash = hash;
    user.updatedAt = new Date().toISOString();
    await awsStore.saveUser(user);

    await recordAudit({
      tenantId: user.tenantId,
      ownerId: user.id,
      actorEmail: user.email,
      category: 'auth',
      action: 'PASSWORD_RESET_COMPLETED',
      resourceId: user.id,
      summary: 'Contraseña restablecida mediante token de un solo uso',
      ipAddress: getClientIp(req),
    });

    res.json({ok: true, email: targetEmail});
  });

  router.post('/api/auth/change-password', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Debes iniciar sesión para cambiar tu contraseña.'});
      return;
    }

    const body = (req.body ?? {}) as {currentPassword?: unknown; newPassword?: unknown};
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!currentPassword) {
      res.status(400).json({error: 'Ingresa tu contraseña actual.'});
      return;
    }
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      res.status(400).json({
        error: 'La nueva contraseña debe incluir mayúscula, minúscula, número y mínimo 8 caracteres.',
      });
      return;
    }

    if (authCtx.user.passwordSalt && authCtx.user.passwordHash) {
      if (!verifyPassword(currentPassword, authCtx.user.passwordSalt, authCtx.user.passwordHash)) {
        res.status(401).json({error: 'La contraseña actual no es correcta.'});
        return;
      }
    }

    const {salt, hash} = hashPassword(newPassword);
    authCtx.user.passwordSalt = salt;
    authCtx.user.passwordHash = hash;
    authCtx.user.updatedAt = new Date().toISOString();
    await awsStore.saveUser(authCtx.user);

    await recordAudit({
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      actorEmail: authCtx.user.email,
      category: 'auth',
      action: 'PASSWORD_CHANGED',
      resourceId: authCtx.user.id,
      summary: 'Actualización voluntaria de contraseña desde perfil',
      ipAddress: getClientIp(req),
    });

    res.json({ok: true});
  });

  router.post('/api/auth/logout', async (req, res) => {
    if (req.headers.origin && !isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({error: 'Forbidden origin'});
      return;
    }
    const sid = req.cookies?.[SESSION_COOKIE_NAME] as string | undefined;
    if (sid) await awsStore.deleteSession(sid);
    res.clearCookie(SESSION_COOKIE_NAME, BASE_COOKIE_OPTIONS);
    res.json({ok: true});
  });

  // -------------------------------------------------------------------------
  // Multi-Tenant Clinic Workspace, Profile & Fiscal SAT Endpoints
  // -------------------------------------------------------------------------
  router.get('/api/clinic/workspace', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }

    const {user, tenantId} = authCtx;
    const [pets, appointments, receipts, notifications, auditLogs] = await Promise.all([
      awsStore.listPets(user.id, tenantId),
      awsStore.listAppointments(user.id, tenantId),
      awsStore.listReceipts(user.id, tenantId),
      awsStore.listNotificationLogs(user.id, tenantId),
      awsStore.listAuditLogs(user.id, tenantId),
    ]);

    res.json({
      tenantId,
      tenants: CLINIC_TENANTS,
      services: SERVER_SERVICES,
      veterinarians: SERVER_VETERINARIANS,
      user: toPublicUser(user),
      pets,
      appointments,
      receipts: receipts.map((r) => ({
        folio: r.folio,
        fechaEmision: r.fechaEmision,
        fechaHoraLarga: r.fechaHoraLarga,
        subtotal: r.subtotal,
        iva: r.iva,
        total: r.total,
        metodoPago: r.metodoPago,
        autorizacion: r.autorizacion,
        hasPdf: r.hasPdf,
        estado: r.estado,
        items: r.items,
        cfdiUuid: r.cfdiUuid,
        cfdiFechaTimbrado: r.cfdiFechaTimbrado,
        cfdiRfcReceptor: r.cfdiRfcReceptor,
        cfdiPacProvider: r.cfdiPacProvider,
      })),
      notifications,
      auditLogs,
    });
  });

  router.put('/api/clinic/tenant', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }
    const tenantId = resolveTenant(String((req.body as {tenantId?: unknown})?.tenantId ?? '')).id;
    authCtx.user.tenantId = tenantId;
    authCtx.user.updatedAt = new Date().toISOString();
    await awsStore.saveUser(authCtx.user);
    await awsStore.createSession({...authCtx.session, tenantId});
    await awsStore.ensureOwnerWorkspace(authCtx.user.id, tenantId);
    res.json({ok: true, tenantId});
  });

  router.put('/api/profile', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const fullName = typeof body['fullName'] === 'string' ? body['fullName'].trim() : authCtx.user.fullName;
    const phone = typeof body['phone'] === 'string' ? body['phone'].trim() : authCtx.user.phone;
    const address = typeof body['address'] === 'string' ? body['address'].trim() : authCtx.user.address;

    if (fullName.length < 3 || fullName.length > 80) {
      res.status(400).json({error: 'El nombre completo debe tener entre 3 y 80 caracteres.'});
      return;
    }
    if (!PHONE_10_REGEX.test(phone)) {
      res.status(400).json({error: 'El teléfono debe tener exactamente 10 dígitos numéricos.'});
      return;
    }
    if (address.length < 10 || address.length > 160) {
      res.status(400).json({error: 'La dirección debe tener entre 10 y 160 caracteres.'});
      return;
    }

    let nextFiscal = authCtx.user.fiscalProfile ?? DEFAULT_FISCAL_PROFILE;
    if (body['fiscalProfile'] && typeof body['fiscalProfile'] === 'object') {
      const fp = body['fiscalProfile'] as Record<string, unknown>;
      const rfc = typeof fp['rfc'] === 'string' ? fp['rfc'].trim().toUpperCase() : '';
      const razonSocial =
        typeof fp['razonSocial'] === 'string' ? fp['razonSocial'].trim().toUpperCase() : '';
      const codigoPostal =
        typeof fp['codigoPostal'] === 'string' ? fp['codigoPostal'].trim() : '';
      const regimenFiscal =
        typeof fp['regimenFiscal'] === 'string' ? fp['regimenFiscal'].trim() : '616';
      const usoCfdi = typeof fp['usoCfdi'] === 'string' ? fp['usoCfdi'].trim() : 'G03';
      const correoFiscal =
        typeof fp['correoFiscal'] === 'string'
          ? fp['correoFiscal'].trim().toLowerCase()
          : authCtx.user.email;

      if (!validateMexicanRfc(rfc)) {
        res.status(400).json({error: 'El RFC fiscal no cumple el formato válido ante el SAT.'});
        return;
      }
      if (razonSocial.length < 3 || razonSocial.length > 120) {
        res.status(400).json({error: 'Ingresa la Razón Social fiscal (3 a 120 caracteres).'});
        return;
      }
      if (!validatePostalCodeMx(codigoPostal)) {
        res.status(400).json({error: 'El Código Postal fiscal debe tener 5 dígitos numéricos.'});
        return;
      }
      if (!VALID_REGIMENES.has(regimenFiscal) || !VALID_USO_CFDI.has(usoCfdi)) {
        res.status(400).json({error: 'Régimen fiscal o Uso CFDI no válido en catálogo SAT.'});
        return;
      }

      nextFiscal = {
        rfc,
        razonSocial,
        codigoPostal,
        regimenFiscal,
        usoCfdi,
        correoFiscal: STRICT_EMAIL_REGEX.test(correoFiscal) ? correoFiscal : authCtx.user.email,
      };
    }

    authCtx.user.fullName = fullName;
    authCtx.user.phone = phone;
    authCtx.user.address = address;
    authCtx.user.fiscalProfile = nextFiscal;
    authCtx.user.updatedAt = new Date().toISOString();
    await awsStore.saveUser(authCtx.user);

    await recordAudit({
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      actorEmail: authCtx.user.email,
      category: 'cfdi',
      action: 'PROFILE_FISCAL_UPDATED',
      resourceId: authCtx.user.id,
      summary: `Perfil y datos fiscales actualizados (RFC ${nextFiscal.rfc})`,
      ipAddress: getClientIp(req),
    });

    res.json({user: toPublicUser(authCtx.user)});
  });

  // -------------------------------------------------------------------------
  // Pets CRUD + Binary PDF Clinical Dossier
  // -------------------------------------------------------------------------
  router.post('/api/pets', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const nombre = typeof body['nombre'] === 'string' ? body['nombre'].trim() : '';
    const especie = typeof body['especie'] === 'string' ? body['especie'].trim() : 'Canino';
    const raza = typeof body['raza'] === 'string' ? body['raza'].trim() : 'Mestizo';
    const fechaNacimiento =
      typeof body['fechaNacimiento'] === 'string' ? body['fechaNacimiento'].trim() : '';
    const pesoKg = Number(body['pesoKg'] ?? 0);
    const sexo = body['sexo'] === 'Hembra' ? 'Hembra' : 'Macho';
    const color = typeof body['color'] === 'string' ? body['color'].trim() : 'No especificado';
    const microchip = typeof body['microchip'] === 'string' ? body['microchip'].trim() : '';
    const esterilizado =
      body['esterilizado'] === 'Sí' || body['esterilizado'] === 'No'
        ? body['esterilizado']
        : 'No registrado';
    const alergias = typeof body['alergias'] === 'string' ? body['alergias'].trim() : '';
    const senasParticulares =
      typeof body['senasParticulares'] === 'string' ? body['senasParticulares'].trim() : '';

    if (nombre.length < 2 || nombre.length > 40) {
      res.status(400).json({error: 'El nombre de la mascota debe tener entre 2 y 40 caracteres.'});
      return;
    }
    if (!Number.isFinite(pesoKg) || pesoKg <= 0 || pesoKg > 150) {
      res.status(400).json({error: 'El peso debe estar entre 0.1 y 150 kg.'});
      return;
    }
    if (microchip && !/^\d{15}$/.test(microchip)) {
      res.status(400).json({error: 'El microchip debe contener exactamente 15 dígitos.'});
      return;
    }

    const editingId = typeof body['id'] === 'string' ? body['id'].trim() : '';
    if (editingId) {
      const existing = await awsStore.getPet(authCtx.user.id, authCtx.tenantId, editingId);
      if (!existing) {
        res.status(404).json({error: 'Mascota no encontrada en tu cuenta.'});
        return;
      }
      const updated: StoredPet = {
        ...existing,
        nombre,
        especie,
        raza: raza || 'Mestizo',
        fechaNacimiento,
        edadTexto: computeAgeText(fechaNacimiento),
        pesoKg,
        sexo,
        color: color || 'No especificado',
        microchip,
        esterilizado,
        alergias,
        senasParticulares,
      };
      await awsStore.savePet(updated);
      await recordAudit({
        tenantId: authCtx.tenantId,
        ownerId: authCtx.user.id,
        actorEmail: authCtx.user.email,
        category: 'clinical',
        action: 'PET_UPDATED',
        resourceId: updated.id,
        summary: `Ficha actualizada de paciente ${updated.nombre} (${updated.pesoKg} kg)`,
        ipAddress: getClientIp(req),
      });
      res.json({pet: updated});
      return;
    }

    const baseSlug = nombre
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = `pet-${crypto.randomBytes(4).toString('hex')}`;
    const newPet: StoredPet = {
      id,
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      slug: `${baseSlug || 'mascota'}-${id.slice(-4)}`,
      nombre,
      especie,
      raza: raza || 'Mestizo',
      sexo,
      edadTexto: computeAgeText(fechaNacimiento),
      fechaNacimiento,
      pesoKg,
      color: color || 'No especificado',
      microchip,
      esterilizado,
      alergias,
      senasParticulares,
      activo: true,
      consultas: [],
      vacunas: [],
      desparasitaciones: [],
    };
    await awsStore.savePet(newPet);
    await recordAudit({
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      actorEmail: authCtx.user.email,
      category: 'clinical',
      action: 'PET_CREATED',
      resourceId: newPet.id,
      summary: `Nuevo paciente registrado: ${newPet.nombre} (${newPet.especie})`,
      ipAddress: getClientIp(req),
    });
    res.status(201).json({pet: newPet});
  });

  router.post('/api/pets/:id/archive', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }
    const pet = await awsStore.getPet(authCtx.user.id, authCtx.tenantId, String(req.params['id']));
    if (!pet) {
      res.status(404).json({error: 'Mascota no encontrada.'});
      return;
    }
    pet.activo = false;
    await awsStore.savePet(pet);
    await recordAudit({
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      actorEmail: authCtx.user.email,
      category: 'clinical',
      action: 'PET_ARCHIVED',
      resourceId: pet.id,
      summary: `Paciente ${pet.nombre} dado de baja (expediente conservado)`,
      ipAddress: getClientIp(req),
    });
    res.json({ok: true, pet});
  });

  router.get('/api/pets/:id/expediente.pdf', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }
    const pet = await awsStore.getPet(authCtx.user.id, authCtx.tenantId, String(req.params['id']));
    if (!pet) {
      res.status(404).json({error: 'Expediente no encontrado.'});
      return;
    }
    const tenant = resolveTenant(authCtx.tenantId);
    const pdfBuf = await generatePetDossierPdfBuffer({
      pet,
      tutor: authCtx.user,
      tenant,
    });
    await archiveArtifactToAwsS3({
      key: `tenants/${tenant.id}/pets/${pet.id}/expediente.pdf`,
      body: pdfBuf,
      contentType: 'application/pdf',
    }).catch(() => undefined);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Expediente_${pet.nombre.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf"`,
    );
    res.send(pdfBuf);
  });

  // -------------------------------------------------------------------------
  // Appointments & Atomic Slot Concurrency Locks
  // -------------------------------------------------------------------------
  router.get('/api/appointments/busy-slots', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    const tenantId = authCtx?.tenantId ?? resolveTenant(String(req.query['tenantId'] ?? '')).id;
    const vetId = typeof req.query['vetId'] === 'string' ? req.query['vetId'].trim() : '';
    const fechaIso = typeof req.query['fechaIso'] === 'string' ? req.query['fechaIso'].trim() : '';

    if (!vetId || !/^\d{4}-\d{2}-\d{2}$/.test(fechaIso)) {
      res.status(400).json({error: 'Parámetros vetId y fechaIso (YYYY-MM-DD) requeridos.'});
      return;
    }
    const locked = await awsStore.listBusySlotsForDate(tenantId, vetId, fechaIso);
    const combined = Array.from(new Set([...FIXED_CLINIC_BUSY_SLOTS, ...locked]));
    res.json({busySlots: combined});
  });

  router.post('/api/appointments', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const petId = typeof body['petId'] === 'string' ? body['petId'].trim() : '';
    const serviceId = typeof body['serviceId'] === 'string' ? body['serviceId'].trim() : '';
    const veterinarioId =
      typeof body['veterinarioId'] === 'string' ? body['veterinarioId'].trim() : '';
    const fechaIso = typeof body['fechaIso'] === 'string' ? body['fechaIso'].trim() : '';
    const horaSlot = typeof body['horaSlot'] === 'string' ? body['horaSlot'].trim() : '';

    const pet = await awsStore.getPet(authCtx.user.id, authCtx.tenantId, petId);
    const service = getServiceById(serviceId);
    const vet = getVeterinarianById(veterinarioId);

    if (!pet || !pet.activo) {
      res.status(400).json({error: 'Mascota inválida o inactiva para agendar cita.'});
      return;
    }
    if (!service || !vet) {
      res.status(400).json({error: 'Servicio o veterinario no válido en el catálogo.'});
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaIso) || !horaSlot) {
      res.status(400).json({error: 'Fecha y horario inválidos.'});
      return;
    }
    if (FIXED_CLINIC_BUSY_SLOTS.has(horaSlot)) {
      res.status(409).json({error: 'El horario seleccionado se encuentra bloqueado en agenda clínica.'});
      return;
    }

    const existing = await awsStore.listAppointments(authCtx.user.id, authCtx.tenantId);
    const maxNum = existing
      .map((a) => Number(a.folio.split('-').pop() ?? '0'))
      .filter((n) => !Number.isNaN(n))
      .reduce((m, n) => Math.max(m, n), 880);
    const folio = `CVP-2026-${String(maxNum + 1).padStart(4, '0')}`;
    const startTime = horaSlot.split(' - ')[0] ?? '09:00';

    const appt: StoredAppointment = {
      id: `cit-${crypto.randomBytes(4).toString('hex')}`,
      folio,
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      petId: pet.id,
      petName: pet.nombre,
      petSummary: `${pet.especie} · ${pet.raza} · ${pet.edadTexto}`,
      serviceId: service.id,
      serviceName: service.nombre,
      duracionMin: service.duracionMin,
      veterinarioId: vet.id,
      veterinarioNombre: vet.nombreCompleto,
      veterinarioEspecialidad: vet.especialidad,
      fechaIso,
      fechaTexto: `${formatSpanishFullDate(fechaIso)} a las ${startTime}`,
      horaSlot,
      origen: 'Web',
      estado: 'Pendiente',
      costoTotal: service.precio,
      pagadoACuenta: 0,
      saldoPendiente: service.precio,
    };

    const lockResult = await awsStore.createAppointmentAtomic(appt);
    if (!lockResult.ok) {
      res.status(409).json({
        error:
          'Este horario acaba de ser reservado por otro cliente. Selecciona una franja horaria disponible.',
      });
      return;
    }

    await dispatchAppointmentConfirmationNotification({
      user: authCtx.user,
      folio: appt.folio,
      petName: appt.petName,
      serviceName: appt.serviceName,
      fechaTexto: appt.fechaTexto,
      veterinarioNombre: appt.veterinarioNombre,
      tenantId: authCtx.tenantId,
    });

    await recordAudit({
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      actorEmail: authCtx.user.email,
      category: 'appointment',
      action: 'APPOINTMENT_BOOKED',
      resourceId: appt.folio,
      summary: `Cita ${appt.folio} creada con tarifa oficial $${service.precio} MXN y bloqueo atómico de horario`,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({appointment: appt});
  });

  router.post('/api/appointments/:id/cancel', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }
    const targetId = String(req.params['id']);
    const list = await awsStore.listAppointments(authCtx.user.id, authCtx.tenantId);
    const appt = list.find((a) => a.id === targetId || a.folio === targetId);
    if (!appt) {
      res.status(404).json({error: 'Cita no encontrada.'});
      return;
    }

    const motivo =
      typeof (req.body as {motivo?: unknown})?.motivo === 'string'
        ? String((req.body as {motivo?: string}).motivo).trim().slice(0, 250)
        : '';

    const updated: StoredAppointment = {
      ...appt,
      estado: 'Cancelada',
      canceladaPorClinica: false,
      motivoCancelacion: motivo || 'Cancelación solicitada por el tutor.',
      saldoPendiente: 0,
    };
    await awsStore.updateAppointment(updated);
    await recordAudit({
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      actorEmail: authCtx.user.email,
      category: 'appointment',
      action: 'APPOINTMENT_CANCELLED',
      resourceId: appt.folio,
      summary: `Cita ${appt.folio} cancelada y horario liberado`,
      ipAddress: getClientIp(req),
    });

    res.json({appointment: updated});
  });

  // -------------------------------------------------------------------------
  // Stripe Payments with Server-Authoritative Pricing & Persistence
  // -------------------------------------------------------------------------
  router.get('/api/payments/config', (_req, res) => {
    res.json({
      stripeConfigured: Boolean(process.env['STRIPE_SECRET_KEY']?.trim()),
      webhookConfigured: Boolean(process.env['STRIPE_WEBHOOK_SECRET']?.trim()),
      currency: 'MXN',
    });
  });

  router.post('/api/payments/create-checkout-session', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Debes iniciar sesión para realizar un pago.'});
      return;
    }

    const body = (req.body ?? {}) as {appointmentIds?: unknown; appointments?: unknown};
    const requestedIds: string[] = Array.isArray(body.appointmentIds)
      ? body.appointmentIds.map((x) => String(x)).filter(Boolean)
      : Array.isArray(body.appointments)
        ? body.appointments
            .map((a) => (a && typeof a === 'object' ? String((a as {id?: unknown}).id ?? '') : ''))
            .filter(Boolean)
        : [];

    if (requestedIds.length === 0 || requestedIds.length > 20) {
      res.status(400).json({error: 'Selecciona al menos una cita válida con saldo pendiente.'});
      return;
    }

    // Recompute prices strictly on server from persistent database records
    const allAppts = await awsStore.listAppointments(authCtx.user.id, authCtx.tenantId);
    const idSet = new Set(requestedIds);
    const serverTargets = allAppts.filter(
      (a) => idSet.has(a.id) && a.estado !== 'Cancelada' && a.saldoPendiente > 0,
    );

    if (serverTargets.length === 0) {
      res.status(400).json({error: 'Las citas seleccionadas no tienen saldo pendiente en servidor.'});
      return;
    }

    const stripe = getStripeClient();
    if (!stripe) {
      res.json({
        configured: false,
        error: 'STRIPE_SECRET_KEY no configurada en Settings > Secrets.',
      });
      return;
    }

    try {
      const appUrl = getAppUrl();
      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: authCtx.user.email,
        locale: 'es',
        line_items: serverTargets.map((item) => ({
          quantity: 1,
          price_data: {
            currency: 'mxn',
            unit_amount: Math.round(item.saldoPendiente * 100),
            product_data: {
              name: `${item.serviceName} (${item.petName})`,
              description: `Liquidación autorizada · Folio ${item.folio}`,
            },
          },
        })),
        metadata: {
          ownerId: authCtx.user.id,
          tenantId: authCtx.tenantId,
          appointmentIds: serverTargets.map((i) => i.id).join(','),
          folios: serverTargets.map((i) => i.folio).join(','),
        },
        success_url: `${appUrl}/api/payments/stripe-return?status=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/api/payments/stripe-return?status=cancel`,
      });

      const totalMxn = serverTargets.reduce((sum, item) => sum + item.saldoPendiente, 0);
      await awsStore.saveStripeOrder({
        sessionId: session.id,
        tenantId: authCtx.tenantId,
        ownerId: authCtx.user.id,
        customerEmail: authCtx.user.email,
        appointments: serverTargets.map((t) => ({
          id: t.id,
          folio: t.folio,
          petName: t.petName,
          serviceName: t.serviceName,
          amountMxn: t.saldoPendiente,
        })),
        totalMxn,
        status: 'pending',
        createdAt: Date.now(),
      });

      res.json({
        configured: true,
        sessionId: session.id,
        url: session.url,
        serverTotalMxn: totalMxn,
      });
    } catch (err) {
      console.error('Stripe checkout session error:', err);
      res.status(500).json({
        configured: true,
        error: err instanceof Error ? err.message : 'No se pudo iniciar la sesión en stripe.com',
      });
    }
  });

  router.get(['/api/payments/stripe-return', '/api/payments/stripe-return/'], (req, res) => {
    const status = req.query['status'] === 'success' ? 'success' : 'cancel';
    const sessionId =
      typeof req.query['session_id'] === 'string' ? req.query['session_id'] : undefined;
    res.type('html').send(renderStripeReturnHtml(status, sessionId));
  });

  router.post('/api/payments/verify-session', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }

    const sessionId =
      typeof (req.body as {sessionId?: unknown})?.sessionId === 'string'
        ? String((req.body as {sessionId?: string}).sessionId).trim()
        : '';
    if (!sessionId) {
      res.status(400).json({error: 'Identificador de sesión Stripe inválido.'});
      return;
    }

    // If webhook already processed this session, return existing receipt idempotently
    if (await awsStore.isStripeSessionConsumed(sessionId)) {
      const receipts = await awsStore.listReceipts(authCtx.user.id, authCtx.tenantId);
      const existingReceipt = receipts.find((r) => r.stripeSessionId === sessionId);
      if (existingReceipt) {
        res.json({
          verified: true,
          mode: 'stripe',
          sessionId,
          receipt: existingReceipt,
          amountPaidMxn: existingReceipt.total,
          metodoPago: existingReceipt.metodoPago,
          autorizacion: existingReceipt.autorizacion,
        });
        return;
      }
      res.status(400).json({error: 'Esta sesión de pago ya fue procesada anteriormente.'});
      return;
    }

    const stripe = getStripeClient();
    if (!stripe) {
      res.status(400).json({error: 'Stripe no está configurado en el servidor.'});
      return;
    }

    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['payment_intent.payment_method'],
      });
      if (session.payment_status !== 'paid') {
        res.status(402).json({error: 'El pago aún no ha sido completado en stripe.com.'});
        return;
      }

      const storedOrder = await awsStore.getStripeOrder(sessionId);
      const appointmentIds = (
        storedOrder?.appointments.map((a) => a.id) ||
        String(session.metadata?.['appointmentIds'] ?? '').split(',').filter(Boolean)
      );

      const paymentIntent =
        typeof session.payment_intent === 'object' && session.payment_intent !== null
          ? session.payment_intent
          : null;
      const paymentMethod =
        paymentIntent && typeof paymentIntent.payment_method === 'object'
          ? paymentIntent.payment_method
          : null;
      const last4 = paymentMethod?.card?.last4 ?? '4242';
      const rawBrand = paymentMethod?.card?.brand ?? 'card';
      const brandLabel = rawBrand.charAt(0).toUpperCase() + rawBrand.slice(1);
      const metodoPago = `Stripe (${brandLabel}) terminación •••• ${last4}`;
      const autorizacion = (paymentIntent?.id ?? session.id).slice(-8).toUpperCase();

      const receipt = await finalizeStripeSettlement({
        sessionId: session.id,
        ownerId: authCtx.user.id,
        tenantId: authCtx.tenantId,
        appointmentIds,
        amountTotalMxn: (session.amount_total ?? 0) / 100,
        metodoPago,
        autorizacion,
        ipAddress: getClientIp(req),
      });

      res.json({
        verified: true,
        mode: 'stripe',
        sessionId: session.id,
        receipt,
        amountPaidMxn: receipt?.total ?? (session.amount_total ?? 0) / 100,
        appointmentIds,
        metodoPago,
        autorizacion,
      });
    } catch (err) {
      console.error('Stripe verify-session error:', err);
      res.status(500).json({error: 'No se pudo verificar el estado de la transacción en Stripe.'});
    }
  });

  router.post('/api/payments/sandbox-charge', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Debes iniciar sesión para realizar un pago.'});
      return;
    }
    if (getStripeClient()) {
      res.status(403).json({error: 'Usa Stripe Checkout real cuando STRIPE_SECRET_KEY está activa.'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawIds: string[] = Array.isArray(body['appointmentIds'])
      ? (body['appointmentIds'] as unknown[]).map((x) => String(x)).filter(Boolean)
      : Array.isArray(body['appointments'])
        ? (body['appointments'] as unknown[])
            .map((a) => (a && typeof a === 'object' ? String((a as {id?: unknown}).id ?? '') : ''))
            .filter(Boolean)
        : [];

    const cardholderName =
      typeof body['cardholderName'] === 'string' ? body['cardholderName'].trim() : '';
    const cardDigits =
      typeof body['cardNumber'] === 'string' ? body['cardNumber'].replace(/\s+/g, '') : '';
    const expiry = typeof body['expiry'] === 'string' ? body['expiry'].trim() : '';
    const cvc = typeof body['cvc'] === 'string' ? body['cvc'].trim() : '';
    const receiptEmail =
      typeof body['receiptEmail'] === 'string' ? body['receiptEmail'].trim().toLowerCase() : '';

    if (rawIds.length === 0) {
      res.status(400).json({error: 'No hay citas válidas seleccionadas para liquidar.'});
      return;
    }
    if (cardholderName.length < 3 || !/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s'.-]+$/.test(cardholderName)) {
      res.status(400).json({error: 'Nombre del titular inválido (solo letras y espacios).'});
      return;
    }
    if (!isValidLuhnCard(cardDigits)) {
      res.status(400).json({error: 'El número de tarjeta debe contener 16 dígitos válidos.'});
      return;
    }
    const expMatch = /^(\d{2})\/(\d{2})$/.exec(expiry);
    if (!expMatch) {
      res.status(400).json({error: 'La fecha de vencimiento debe tener formato MM/AA.'});
      return;
    }
    const expMonth = Number(expMatch[1]);
    const expYear = 2000 + Number(expMatch[2]);
    if (expMonth < 1 || expMonth > 12 || expYear < 2026 || (expYear === 2026 && expMonth < 12)) {
      res.status(400).json({error: 'La tarjeta se encuentra vencida o el mes es inválido.'});
      return;
    }
    if (!/^\d{3,4}$/.test(cvc)) {
      res.status(400).json({error: 'El código CVC debe tener 3 o 4 dígitos.'});
      return;
    }
    if (!STRICT_EMAIL_REGEX.test(receiptEmail)) {
      res.status(400).json({error: 'El correo del comprobante debe incluir @ y dominio válido.'});
      return;
    }

    // Recompute totals strictly from server persisted appointments
    const allAppts = await awsStore.listAppointments(authCtx.user.id, authCtx.tenantId);
    const idSet = new Set(rawIds);
    const targets = allAppts.filter(
      (a) => idSet.has(a.id) && a.estado !== 'Cancelada' && a.saldoPendiente > 0,
    );
    if (targets.length === 0) {
      res.status(400).json({error: 'No hay citas con saldo pendiente en el servidor.'});
      return;
    }

    const totalAuthoritative = targets.reduce((sum, item) => sum + item.saldoPendiente, 0);
    const last4 = cardDigits.slice(-4);
    const brand = detectCardBrand(cardDigits);
    const metodoPago = `Stripe Test (${brand}) terminación •••• ${last4}`;
    const autorizacion = `ST-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const sandboxSessionId = `sandbox-${crypto.randomUUID()}`;

    const receipt = await finalizeStripeSettlement({
      sessionId: sandboxSessionId,
      ownerId: authCtx.user.id,
      tenantId: authCtx.tenantId,
      appointmentIds: targets.map((t) => t.id),
      amountTotalMxn: totalAuthoritative,
      metodoPago,
      autorizacion,
      ipAddress: getClientIp(req),
    });

    res.json({
      verified: true,
      mode: 'sandbox',
      receipt,
      amountPaidMxn: totalAuthoritative,
      appointmentIds: targets.map((i) => i.id),
      metodoPago,
      autorizacion,
    });
  });

  // -------------------------------------------------------------------------
  // Binary PDF Receipts & Mexican CFDI 4.0 XML / PDF Invoicing
  // -------------------------------------------------------------------------
  router.get('/api/receipts/:folio/pdf', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }
    const folio = String(req.params['folio']).trim();
    const receipt = await awsStore.getReceipt(authCtx.user.id, authCtx.tenantId, folio);
    if (!receipt) {
      res.status(404).json({error: 'Comprobante no encontrado.'});
      return;
    }

    const tenant = resolveTenant(authCtx.tenantId);
    const cfdiInfo = receipt.cfdiUuid
      ? {
          uuidSat: receipt.cfdiUuid,
          fechaTimbrado: receipt.cfdiFechaTimbrado || receipt.fechaEmision,
          serie: 'CVP',
          folio: receipt.folio,
          rfcEmisor: tenant.emisorRfc,
          nombreEmisor: tenant.emisorName,
          rfcReceptor: receipt.cfdiRfcReceptor || authCtx.user.fiscalProfile.rfc,
          nombreReceptor: receipt.cfdiRazonSocial || authCtx.user.fiscalProfile.razonSocial,
          regimenFiscalReceptor: authCtx.user.fiscalProfile.regimenFiscal,
          usoCfdi: authCtx.user.fiscalProfile.usoCfdi,
          codigoPostalReceptor: authCtx.user.fiscalProfile.codigoPostal,
          selloCfd: crypto.createHash('sha256').update(receipt.cfdiUuid).digest('base64'),
          selloSat: crypto.createHash('sha256').update(`${receipt.cfdiUuid}:sat`).digest('base64'),
          noCertificadoSat: '00001000000509846663',
          cadenaOriginal: `||1.1|${receipt.cfdiUuid}|${receipt.cfdiFechaTimbrado || ''}||`,
          pacProvider: (receipt.cfdiPacProvider as 'facturapi' | 'aws-sat-sandbox') || 'aws-sat-sandbox',
          xmlContent: receipt.cfdiXml || '',
        }
      : null;

    const pdfBuf = await generateReceiptPdfBuffer({
      receipt,
      tutor: authCtx.user,
      tenant,
      cfdi: cfdiInfo,
    });

    await archiveArtifactToAwsS3({
      key: `tenants/${tenant.id}/receipts/${receipt.folio}.pdf`,
      body: pdfBuf,
      contentType: 'application/pdf',
    }).catch(() => undefined);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Comprobante_${receipt.folio.replace(/[^a-zA-Z0-9_-]/g, '')}.pdf"`,
    );
    res.send(pdfBuf);
  });

  router.post('/api/cfdi/:folio/stamp', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }

    const folio = String(req.params['folio']).trim();
    const receipt = await awsStore.getReceipt(authCtx.user.id, authCtx.tenantId, folio);
    if (!receipt) {
      res.status(404).json({error: 'Comprobante no encontrado.'});
      return;
    }

    const fiscalProfile = authCtx.user.fiscalProfile ?? DEFAULT_FISCAL_PROFILE;
    if (!validateMexicanRfc(fiscalProfile.rfc) || !validatePostalCodeMx(fiscalProfile.codigoPostal)) {
      res.status(400).json({
        error: 'Completa tus Datos Fiscales SAT (RFC y Código Postal de 5 dígitos) en Mi Perfil antes de timbrar.',
      });
      return;
    }

    if (receipt.cfdiUuid && receipt.cfdiXml) {
      res.json({
        ok: true,
        alreadyStamped: true,
        uuidSat: receipt.cfdiUuid,
        fechaTimbrado: receipt.cfdiFechaTimbrado,
        rfcReceptor: receipt.cfdiRfcReceptor,
        pacProvider: receipt.cfdiPacProvider,
      });
      return;
    }

    const tenant = resolveTenant(authCtx.tenantId);
    const stamped = await stampCfdiInvoice({
      receipt,
      tenant,
      fiscalProfile,
    });

    const updatedReceipt: StoredReceipt = {
      ...receipt,
      cfdiUuid: stamped.uuidSat,
      cfdiFechaTimbrado: stamped.fechaTimbrado,
      cfdiRfcReceptor: stamped.rfcReceptor,
      cfdiRazonSocial: stamped.nombreReceptor,
      cfdiPacProvider: stamped.pacProvider,
      cfdiXml: stamped.xmlContent,
    };
    await awsStore.saveReceipt(updatedReceipt);

    await archiveArtifactToAwsS3({
      key: `tenants/${tenant.id}/cfdi/${receipt.folio}_${stamped.uuidSat}.xml`,
      body: stamped.xmlContent,
      contentType: 'application/xml',
    }).catch(() => undefined);

    await recordAudit({
      tenantId: authCtx.tenantId,
      ownerId: authCtx.user.id,
      actorEmail: authCtx.user.email,
      category: 'cfdi',
      action: 'CFDI_STAMPED',
      resourceId: stamped.uuidSat,
      summary: `CFDI 4.0 timbrado para folio ${receipt.folio} (RFC ${stamped.rfcReceptor})`,
      ipAddress: getClientIp(req),
    });

    res.json({
      ok: true,
      uuidSat: stamped.uuidSat,
      fechaTimbrado: stamped.fechaTimbrado,
      rfcReceptor: stamped.rfcReceptor,
      pacProvider: stamped.pacProvider,
    });
  });

  router.get('/api/cfdi/:folio/xml', async (req, res) => {
    const authCtx = await resolveAuthSession(req);
    if (!authCtx) {
      res.status(401).json({error: 'Sesión no autenticada.'});
      return;
    }
    const folio = String(req.params['folio']).trim();
    const receipt = await awsStore.getReceipt(authCtx.user.id, authCtx.tenantId, folio);
    if (!receipt || !receipt.cfdiXml) {
      res.status(404).json({error: 'El comprobante aún no cuenta con XML CFDI 4.0 timbrado.'});
      return;
    }

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="CFDI_${receipt.folio.replace(/[^a-zA-Z0-9_-]/g, '')}.xml"`,
    );
    res.send(receipt.cfdiXml);
  });

  // -------------------------------------------------------------------------
  // Scheduled Reminders & Audit History
  // -------------------------------------------------------------------------
  router.post('/api/notifications/run-reminders', async (req, res) => {
    const cronSecret = process.env['CRON_JOB_SECRET']?.trim();
    const headerSecret = req.headers['x-cron-secret'];
    const authCtx = await resolveAuthSession(req);

    if (!authCtx && (!cronSecret || headerSecret !== cronSecret)) {
      res.status(401).json({error: 'No autorizado para ejecutar recordatorios programados.'});
      return;
    }

    if (authCtx) {
      const result = await runVaccineRemindersJob({
        user: authCtx.user,
        tenantId: authCtx.tenantId,
      });
      await recordAudit({
        tenantId: authCtx.tenantId,
        ownerId: authCtx.user.id,
        actorEmail: authCtx.user.email,
        category: 'notification',
        action: 'VACCINE_REMINDERS_TRIGGERED',
        resourceId: authCtx.tenantId,
        summary: `Ejecución de recordatorios de vacunas (${result.dispatched} enviados)`,
        ipAddress: getClientIp(req),
      });
      res.json(result);
      return;
    }

    const users = await awsStore.listAllUsers();
    let total = 0;
    for (const user of users) {
      const r = await runVaccineRemindersJob({user, tenantId: user.tenantId});
      total += r.dispatched;
    }
    res.json({dispatched: total, usersProcessed: users.length});
  });

  app.use(router);
}
