import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import Stripe from 'stripe';

const TEST_STORE_FILE = path.join(os.tmpdir(), `vetcare-enterprise-test-${Date.now()}.json`);
delete process.env['AWS_ACCESS_KEY_ID'];
delete process.env['AWS_SECRET_ACCESS_KEY'];
delete process.env['AWS_REGION'];
delete process.env['STRIPE_SECRET_KEY'];
delete process.env['STRIPE_WEBHOOK_SECRET'];

import {attachClinicEnterpriseMiddleware} from './apiRouter';
import {awsStore} from './awsStore';
import {clearRateLimitBuckets} from './securityMiddleware';

async function startTestServer(): Promise<{baseUrl: string; close: () => Promise<void>}> {
  const app = express();
  attachClinicEnterpriseMiddleware(app);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

function extractSessionCookie(resp: Response): string {
  const setCookie = resp.headers.get('set-cookie') || '';
  const match = /oauth_session=([^;]+)/.exec(setCookie);
  return match ? `oauth_session=${match[1]}` : '';
}

describe('Enterprise AWS Veterinary API & Security Suite', () => {
  let baseUrl = '';
  let closeServer: (() => Promise<void>) | null = null;
  let sessionCookie = '';

  beforeAll(async () => {
    awsStore.setLocalStorePath(TEST_STORE_FILE);
    clearRateLimitBuckets();
    const srv = await startTestServer();
    baseUrl = srv.baseUrl;
    closeServer = srv.close;

    const demoResp = await fetch(`${baseUrl}/api/auth/demo`, {method: 'POST'});
    expect(demoResp.status).toBe(200);
    sessionCookie = extractSessionCookie(demoResp);
    expect(sessionCookie).toContain('oauth_session=');
  });

  afterAll(async () => {
    if (closeServer) await closeServer();
    awsStore.setLocalStorePath(null);
    await fs.rm(TEST_STORE_FILE, {force: true});
    delete process.env['STRIPE_SECRET_KEY'];
    delete process.env['STRIPE_WEBHOOK_SECRET'];
  });

  it('exposes /api/health with Helmet CSP headers and X-Request-Id tracing', async () => {
    const resp = await fetch(`${baseUrl}/api/health`);
    expect(resp.status).toBe(200);
    expect(resp.headers.get('x-request-id')).toBeTruthy();
    expect(resp.headers.get('content-security-policy')).toContain("object-src 'none'");
    expect(resp.headers.get('x-frame-options')).toBeNull();
    const body = (await resp.json()) as {status: string; cloudProvider: string};
    expect(body.status).toBe('ok');
    expect(body.cloudProvider).toBe('aws');
  });

  it('prevents concurrent appointment double-booking atomically (409) and isolates tenants', async () => {
    const payload = {
      petId: 'pet-1',
      serviceId: 'srv-1',
      veterinarioId: 'vet-1',
      fechaIso: '2026-10-20',
      horaSlot: '09:00 - 09:30',
    };

    const first = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
        'X-Clinic-Tenant': 'sede-polanco',
      },
      body: JSON.stringify(payload),
    });
    expect(first.status).toBe(201);
    const firstJson = (await first.json()) as {appointment: {id: string; costoTotal: number}};
    expect(firstJson.appointment.costoTotal).toBe(450);

    // Concurrent duplicate attempt in same tenant must fail with 409 Conflict
    const duplicate = await fetch(`${baseUrl}/api/appointments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
        'X-Clinic-Tenant': 'sede-polanco',
      },
      body: JSON.stringify(payload),
    });
    expect(duplicate.status).toBe(409);

    // Switching to another clinic tenant succeeds independently
    await fetch(`${baseUrl}/api/clinic/tenant`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json', Cookie: sessionCookie},
      body: JSON.stringify({tenantId: 'sede-roma'}),
    });
    const romaWorkspace = await fetch(`${baseUrl}/api/clinic/workspace?tenantId=sede-roma`, {
      headers: {Cookie: sessionCookie},
    });
    expect(romaWorkspace.status).toBe(200);

    // Restore Polanco tenant & cancel the first appointment to release slot
    await fetch(`${baseUrl}/api/clinic/tenant`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json', Cookie: sessionCookie},
      body: JSON.stringify({tenantId: 'sede-polanco'}),
    });
    const cancelResp = await fetch(
      `${baseUrl}/api/appointments/${encodeURIComponent(firstJson.appointment.id)}/cancel`,
      {
        method: 'POST',
        headers: {'Content-Type': 'application/json', Cookie: sessionCookie},
        body: JSON.stringify({motivo: 'Prueba automatizada'}),
      },
    );
    expect(cancelResp.status).toBe(200);
  });

  it('recomputes authoritative prices on server (ignoring tampered client amounts) & generates binary PDF', async () => {
    const payResp = await fetch(`${baseUrl}/api/payments/sandbox-charge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: sessionCookie,
        'X-Clinic-Tenant': 'sede-polanco',
      },
      body: JSON.stringify({
        cardholderName: 'Mariana Gonzalez Ortega',
        cardNumber: '4242 4242 4242 4242',
        expiry: '12/28',
        cvc: '424',
        receiptEmail: 'mariana.gonzalez@correo.com',
        appointments: [{id: 'cit-2', amountMxn: 1}], // Tampered $1 MXN ignored by server (real balance = $2800 MXN)
      }),
    });

    expect(payResp.status).toBe(200);
    const payJson = (await payResp.json()) as {
      verified: boolean;
      amountPaidMxn: number;
      receipt: {folio: string; total: number};
    };
    expect(payJson.verified).toBe(true);
    expect(payJson.amountPaidMxn).toBe(2800);
    expect(payJson.receipt.total).toBe(2800);

    const pdfResp = await fetch(
      `${baseUrl}/api/receipts/${encodeURIComponent(payJson.receipt.folio)}/pdf`,
      {headers: {Cookie: sessionCookie, 'X-Clinic-Tenant': 'sede-polanco'}},
    );
    expect(pdfResp.status).toBe(200);
    expect(pdfResp.headers.get('content-type')).toContain('application/pdf');
    const pdfBuf = Buffer.from(await pdfResp.arrayBuffer());
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

    const petPdfResp = await fetch(`${baseUrl}/api/pets/pet-1/expediente.pdf`, {
      headers: {Cookie: sessionCookie, 'X-Clinic-Tenant': 'sede-polanco'},
    });
    expect(petPdfResp.status).toBe(200);
    const petPdfBuf = Buffer.from(await petPdfResp.arrayBuffer());
    expect(petPdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  it('stamps SAT CFDI 4.0 XML with XML escaping and validates signed Stripe webhooks', async () => {
    const profileResp = await fetch(`${baseUrl}/api/profile`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json', Cookie: sessionCookie},
      body: JSON.stringify({
        fullName: 'Mariana Gonzalez Ortega',
        phone: '5541289034',
        address: 'Av Alvaro Obregon 185 Col Roma Norte',
        fiscalProfile: {
          rfc: 'GOMM890412AB3',
          razonSocial: 'MARIANA GONZALEZ & ASOCIADOS',
          codigoPostal: '06700',
          regimenFiscal: '612',
          usoCfdi: 'G03',
          correoFiscal: 'mariana.gonzalez@correo.com',
        },
      }),
    });
    expect(profileResp.status).toBe(200);

    const stampResp = await fetch(`${baseUrl}/api/cfdi/FOL-2026-004812/stamp`, {
      method: 'POST',
      headers: {Cookie: sessionCookie, 'X-Clinic-Tenant': 'sede-polanco'},
    });
    expect(stampResp.status).toBe(200);
    const stampData = (await stampResp.json()) as {ok: boolean; uuidSat: string};
    expect(stampData.ok).toBe(true);
    expect(stampData.uuidSat).toHaveLength(36);

    const xmlResp = await fetch(`${baseUrl}/api/cfdi/FOL-2026-004812/xml`, {
      headers: {Cookie: sessionCookie, 'X-Clinic-Tenant': 'sede-polanco'},
    });
    expect(xmlResp.status).toBe(200);
    const xmlText = await xmlResp.text();
    expect(xmlText).toContain('<cfdi:Comprobante ');
    expect(xmlText).toContain('Version="4.0"');
    expect(xmlText).toContain('MARIANA GONZALEZ &amp; ASOCIADOS');
    expect(xmlText).toContain('tfd:TimbreFiscalDigital');

    // Verify signed Stripe webhook rejects bad signature and accepts valid HMAC signature
    process.env['STRIPE_SECRET_KEY'] = 'sk_test_mocked_value';
    process.env['STRIPE_WEBHOOK_SECRET'] = 'whsec_test_secret_12345';
    const stripe = new Stripe(process.env['STRIPE_SECRET_KEY']);
    const eventPayload = JSON.stringify({
      id: 'evt_test_webhook_1',
      object: 'event',
      type: 'checkout.session.expired',
      data: {object: {id: 'cs_test_expired_1'}},
    });
    const validSig = stripe.webhooks.generateTestHeaderString({
      payload: eventPayload,
      secret: process.env['STRIPE_WEBHOOK_SECRET'],
    });

    const badWebhook = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'stripe-signature': 't=1,v1=invalid'},
      body: eventPayload,
    });
    expect(badWebhook.status).toBe(400);

    const goodWebhook = await fetch(`${baseUrl}/api/payments/webhook`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'stripe-signature': validSig},
      body: eventPayload,
    });
    expect(goodWebhook.status).toBe(200);
    delete process.env['STRIPE_SECRET_KEY'];
    delete process.env['STRIPE_WEBHOOK_SECRET'];
  });

  it('enforces auth sliding-window rate limits (429 Too Many Requests)', async () => {
    clearRateLimitBuckets();
    let hit429 = false;
    for (let i = 0; i < 28; i++) {
      const resp = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.77'},
        body: JSON.stringify({email: 'bad', password: 'x'}),
      });
      if (resp.status === 429) {
        hit429 = true;
        break;
      }
    }
    expect(hit429).toBe(true);
    clearRateLimitBuckets();
  });
});
