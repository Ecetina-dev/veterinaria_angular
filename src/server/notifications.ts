import crypto from 'node:crypto';
import {SESClient, SendEmailCommand} from '@aws-sdk/client-ses';
import {PublishCommand, SNSClient} from '@aws-sdk/client-sns';
import {awsStore, type NotificationLogRecord, type StoredUserRecord} from './awsStore';
import {resolveTenant} from './clinicCatalog';

function getAwsCredentials() {
  const region = process.env['AWS_REGION']?.trim();
  const accessKeyId = process.env['AWS_ACCESS_KEY_ID']?.trim();
  const secretAccessKey = process.env['AWS_SECRET_ACCESS_KEY']?.trim();
  if (!region || !accessKeyId || !secretAccessKey) return null;
  return {region, credentials: {accessKeyId, secretAccessKey}};
}

async function sendEmailViaAwsOrProvider(params: {
  to: string;
  subject: string;
  textBody: string;
  htmlBody: string;
}): Promise<{channel: 'aws-ses' | 'resend' | 'sandbox'; status: 'sent' | 'logged'; messageId?: string}> {
  const awsCreds = getAwsCredentials();
  const sesFrom = process.env['AWS_SES_FROM_EMAIL']?.trim();

  if (awsCreds && sesFrom) {
    try {
      const ses = new SESClient(awsCreds);
      const result = await ses.send(
        new SendEmailCommand({
          Source: sesFrom,
          Destination: {ToAddresses: [params.to]},
          Message: {
            Subject: {Data: params.subject, Charset: 'UTF-8'},
            Body: {
              Text: {Data: params.textBody, Charset: 'UTF-8'},
              Html: {Data: params.htmlBody, Charset: 'UTF-8'},
            },
          },
        }),
      );
      return {channel: 'aws-ses', status: 'sent', messageId: result.MessageId};
    } catch (err) {
      console.error('AWS SES delivery error:', err);
    }
  }

  const resendKey = process.env['RESEND_API_KEY']?.trim();
  if (resendKey) {
    try {
      const fromAddr = sesFrom || 'Clínica Veterinaria <onboarding@resend.dev>';
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddr,
          to: [params.to],
          subject: params.subject,
          text: params.textBody,
          html: params.htmlBody,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {id?: string};
        return {channel: 'resend', status: 'sent', messageId: data.id};
      }
    } catch (err) {
      console.error('Resend delivery error:', err);
    }
  }

  return {channel: 'sandbox', status: 'logged'};
}

async function sendSmsViaAwsSns(params: {
  phone10: string;
  message: string;
}): Promise<{channel: 'aws-sns' | 'sandbox'; status: 'sent' | 'logged'; messageId?: string}> {
  const awsCreds = getAwsCredentials();
  const snsEnabled = process.env['AWS_SNS_ENABLED']?.trim().toLowerCase() === 'true';
  if (!awsCreds || !snsEnabled || !/^\d{10}$/.test(params.phone10)) {
    return {channel: 'sandbox', status: 'logged'};
  }

  try {
    const sns = new SNSClient(awsCreds);
    const result = await sns.send(
      new PublishCommand({
        PhoneNumber: `+52${params.phone10}`,
        Message: params.message.slice(0, 160),
      }),
    );
    return {channel: 'aws-sns', status: 'sent', messageId: result.MessageId};
  } catch (err) {
    console.error('AWS SNS SMS error:', err);
    return {channel: 'sandbox', status: 'logged'};
  }
}

export async function dispatchPasswordResetNotification(params: {
  email: string;
  resetUrl: string;
  tenantId: string;
  ownerId: string;
}): Promise<NotificationLogRecord> {
  const tenant = resolveTenant(params.tenantId);
  const subject = `Restablece tu contraseña · ${tenant.shortName}`;
  const textBody = `Hola, recibimos una solicitud para restablecer tu contraseña en ${tenant.name}. Usa este enlace válido por 15 minutos: ${params.resetUrl}`;
  const htmlBody = `<div style="font-family:Inter,Arial,sans-serif;padding:20px;color:#1a1c1e;"><h2>${tenant.name}</h2><p>Haz clic en el siguiente botón para definir una nueva contraseña (válido por 15 minutos):</p><p><a href="${params.resetUrl}" style="display:inline-block;padding:10px 18px;background:#002855;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:600;">Restablecer contraseña</a></p></div>`;

  const delivery = await sendEmailViaAwsOrProvider({
    to: params.email,
    subject,
    textBody,
    htmlBody,
  });

  const record: NotificationLogRecord = {
    id: `ntf-${crypto.randomBytes(5).toString('hex')}`,
    tenantId: params.tenantId,
    ownerId: params.ownerId,
    channel: delivery.channel,
    type: 'password_reset',
    recipient: params.email,
    subject,
    previewText: `Enlace de recuperación enviado a ${params.email}`,
    status: delivery.status,
    providerMessageId: delivery.messageId,
    createdAt: new Date().toISOString(),
  };
  await awsStore.appendNotificationLog(record);
  return record;
}

export async function dispatchAppointmentConfirmationNotification(params: {
  user: StoredUserRecord;
  folio: string;
  petName: string;
  serviceName: string;
  fechaTexto: string;
  veterinarioNombre: string;
  tenantId: string;
}): Promise<void> {
  const tenant = resolveTenant(params.tenantId);
  const subject = `Cita confirmada ${params.folio} · ${params.petName}`;
  const textBody = `Confirmación de cita ${params.folio} en ${tenant.name}. Mascota: ${params.petName}. Servicio: ${params.serviceName}. Médico: ${params.veterinarioNombre}. Fecha: ${params.fechaTexto}.`;
  const htmlBody = `<div style="font-family:Inter,Arial,sans-serif;padding:20px;color:#1a1c1e;"><h2>Cita registrada · ${params.folio}</h2><p><strong>Sede:</strong> ${tenant.name}</p><p><strong>Paciente:</strong> ${params.petName}</p><p><strong>Servicio:</strong> ${params.serviceName}</p><p><strong>Veterinario:</strong> ${params.veterinarioNombre}</p><p><strong>Horario:</strong> ${params.fechaTexto}</p></div>`;

  const emailRes = await sendEmailViaAwsOrProvider({
    to: params.user.email,
    subject,
    textBody,
    htmlBody,
  });

  await awsStore.appendNotificationLog({
    id: `ntf-${crypto.randomBytes(5).toString('hex')}`,
    tenantId: params.tenantId,
    ownerId: params.user.id,
    channel: emailRes.channel,
    type: 'appointment_confirmation',
    recipient: params.user.email,
    subject,
    previewText: `${params.folio} · ${params.petName} (${params.fechaTexto})`,
    status: emailRes.status,
    providerMessageId: emailRes.messageId,
    createdAt: new Date().toISOString(),
  });

  const smsRes = await sendSmsViaAwsSns({
    phone10: params.user.phone,
    message: `${tenant.shortName}: Cita ${params.folio} para ${params.petName} el ${params.fechaTexto}.`,
  });
  if (smsRes.status === 'sent') {
    await awsStore.appendNotificationLog({
      id: `ntf-${crypto.randomBytes(5).toString('hex')}`,
      tenantId: params.tenantId,
      ownerId: params.user.id,
      channel: 'aws-sns',
      type: 'appointment_confirmation',
      recipient: `+52${params.user.phone}`,
      subject: `SMS Cita ${params.folio}`,
      previewText: `Confirmación SMS enviada a +52${params.user.phone}`,
      status: 'sent',
      providerMessageId: smsRes.messageId,
      createdAt: new Date().toISOString(),
    });
  }
}

export async function dispatchPaymentReceiptNotification(params: {
  user: StoredUserRecord;
  folio: string;
  totalMxn: number;
  metodoPago: string;
  tenantId: string;
}): Promise<void> {
  const tenant = resolveTenant(params.tenantId);
  const subject = `Comprobante de pago ${params.folio} · ${tenant.shortName}`;
  const formatted = `$${params.totalMxn.toFixed(2)} MXN`;
  const textBody = `Gracias por tu pago en ${tenant.name}. Folio: ${params.folio}. Total: ${formatted}. Método: ${params.metodoPago}.`;
  const htmlBody = `<div style="font-family:Inter,Arial,sans-serif;padding:20px;color:#1a1c1e;"><h2>Comprobante de pago ${params.folio}</h2><p>Hemos confirmado tu pago de <strong>${formatted}</strong> mediante ${params.metodoPago}.</p><p>Ya puedes descargar tu PDF y timbrar CFDI 4.0 desde tu portal.</p></div>`;

  const emailRes = await sendEmailViaAwsOrProvider({
    to: params.user.email,
    subject,
    textBody,
    htmlBody,
  });

  await awsStore.appendNotificationLog({
    id: `ntf-${crypto.randomBytes(5).toString('hex')}`,
    tenantId: params.tenantId,
    ownerId: params.user.id,
    channel: emailRes.channel,
    type: 'payment_receipt',
    recipient: params.user.email,
    subject,
    previewText: `Pago ${formatted} · ${params.folio}`,
    status: emailRes.status,
    providerMessageId: emailRes.messageId,
    createdAt: new Date().toISOString(),
  });
}

export async function runVaccineRemindersJob(params: {
  user: StoredUserRecord;
  tenantId: string;
}): Promise<{dispatched: number; notifications: NotificationLogRecord[]}> {
  const pets = await awsStore.listPets(params.user.id, params.tenantId);
  const sent: NotificationLogRecord[] = [];
  const tenant = resolveTenant(params.tenantId);

  for (const pet of pets) {
    if (!pet.activo) continue;
    for (const vac of pet.vacunas) {
      if (vac.estado === 'Próxima') {
        const subject = `Recordatorio de vacuna: ${vac.nombre} (${pet.nombre})`;
        const emailRes = await sendEmailViaAwsOrProvider({
          to: params.user.email,
          subject,
          textBody: `${tenant.name}: Recuerda aplicar ${vac.nombre} a ${pet.nombre}. Próxima dosis: ${vac.proximaDosis}.`,
          htmlBody: `<div style="font-family:Inter,Arial,sans-serif;padding:20px;color:#1a1c1e;"><h3>Recordatorio preventivo · ${pet.nombre}</h3><p>Está próxima la dosis de <strong>${vac.nombre}</strong> (fecha sugerida: ${vac.proximaDosis}).</p></div>`,
        });

        await sendSmsViaAwsSns({
          phone10: params.user.phone,
          message: `${tenant.shortName}: Recordatorio de ${vac.nombre} para ${pet.nombre} (${vac.proximaDosis}).`,
        });

        const log: NotificationLogRecord = {
          id: `ntf-${crypto.randomBytes(5).toString('hex')}`,
          tenantId: params.tenantId,
          ownerId: params.user.id,
          channel: emailRes.channel,
          type: 'vaccine_reminder',
          recipient: params.user.email,
          subject,
          previewText: `${pet.nombre}: ${vac.nombre} (${vac.proximaDosis})`,
          status: emailRes.status,
          providerMessageId: emailRes.messageId,
          createdAt: new Date().toISOString(),
        };
        await awsStore.appendNotificationLog(log);
        sent.push(log);
      }
    }
  }

  return {dispatched: sent.length, notifications: sent};
}
