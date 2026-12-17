import crypto from 'node:crypto';
import type {NextFunction, Request, Response} from 'express';
import helmet from 'helmet';

export interface StructuredLogEntry {
  ts: string;
  level: 'info' | 'warn' | 'error';
  reqId: string;
  method: string;
  path: string;
  status?: number;
  durationMs?: number;
  tenantId?: string;
  userId?: string;
  event?: string;
  detail?: string;
}

export function logStructured(entry: Omit<StructuredLogEntry, 'ts'>): void {
  const line: StructuredLogEntry = {
    ts: new Date().toISOString(),
    ...entry,
  };
  if (entry.level === 'error') {
    console.error(JSON.stringify(line));
  } else if (entry.level === 'warn') {
    console.warn(JSON.stringify(line));
  } else {
    console.log(JSON.stringify(line));
  }
}

export function createSecurityHeadersMiddleware() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://js.stripe.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: [
          "'self'",
          'https://api.stripe.com',
          'https://checkout.stripe.com',
          'https://accounts.google.com',
          'https://oauth2.googleapis.com',
        ],
        frameSrc: ["'self'", 'https://checkout.stripe.com', 'https://accounts.google.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'", 'https://checkout.stripe.com', 'https://accounts.google.com'],
        frameAncestors: ["'self'", 'https://aistudio.google.com', 'https://*.google.com'],
      },
    },
    frameguard: false,
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: {policy: 'same-origin-allow-popups'},
    referrerPolicy: {policy: 'strict-origin-when-cross-origin'},
  });
}

export function requestContextMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incomingId =
    typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id'].length <= 64
      ? req.headers['x-request-id']
      : crypto.randomUUID();
  const startedAt = Date.now();
  res.setHeader('X-Request-Id', incomingId);
  (req as Request & {reqId?: string}).reqId = incomingId;

  res.on('finish', () => {
    if (!req.path.startsWith('/api')) return;
    logStructured({
      level: res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      reqId: incomingId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
      tenantId:
        typeof req.headers['x-clinic-tenant'] === 'string'
          ? req.headers['x-clinic-tenant']
          : undefined,
    });
  });

  next();
}

interface RateBucket {
  timestamps: number[];
}

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  skip?: (req: Request) => boolean;
}

const rateBuckets = new Map<string, RateBucket>();

export function clearRateLimitBuckets(): void {
  rateBuckets.clear();
}

export function createRateLimiter(options: RateLimiterOptions) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (options.skip?.(req)) {
      next();
      return;
    }

    const now = Date.now();
    const cutoff = now - options.windowMs;
    const forwardedFor = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwardedFor === 'string' ? forwardedFor.split(',')[0].trim() : req.ip) || 'unknown';
    const key = `${options.keyPrefix}:${clientIp}`;

    const bucket = rateBuckets.get(key) ?? {timestamps: []};
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= options.maxRequests) {
      const oldest = bucket.timestamps[0] ?? now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        error: `Demasiadas solicitudes consecutivas. Intenta nuevamente en ${retryAfterSec} segundos.`,
        retryAfterSec,
      });
      return;
    }

    bucket.timestamps.push(now);
    rateBuckets.set(key, bucket);
    if (rateBuckets.size > 5000) {
      for (const [k, b] of rateBuckets.entries()) {
        if (b.timestamps.every((ts) => ts <= cutoff)) rateBuckets.delete(k);
      }
    }

    res.setHeader('X-RateLimit-Limit', String(options.maxRequests));
    res.setHeader(
      'X-RateLimit-Remaining',
      String(Math.max(0, options.maxRequests - bucket.timestamps.length)),
    );
    next();
  };
}
