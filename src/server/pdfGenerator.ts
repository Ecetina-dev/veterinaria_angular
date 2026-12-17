import PDFDocument from 'pdfkit';
import {PutObjectCommand, S3Client} from '@aws-sdk/client-s3';
import type {ClinicTenant} from './clinicCatalog';
import type {CfdiStampResult} from './cfdiGenerator';

export interface PdfReceiptData {
  folio: string;
  fechaEmision: string;
  fechaHoraLarga: string;
  subtotal: number;
  iva: number;
  total: number;
  metodoPago: string;
  autorizacion: string;
  estado: string;
  items: {concepto: string; detalle: string; cantidad: number; importe: number}[];
}

export interface PdfPetData {
  id: string;
  nombre: string;
  especie: string;
  raza: string;
  sexo: string;
  edadTexto: string;
  pesoKg: number;
  color: string;
  microchip: string;
  esterilizado: string;
  alergias: string;
  senasParticulares: string;
  activo: boolean;
  consultas: {
    fechaHora: string;
    veterinario: string;
    tipoConsulta: string;
    temperatura: string;
    frecuenciaCardiaca: string | null;
    pesoKg: string;
    padecimientos: string;
    diagnostico: string;
    tratamiento: string;
  }[];
  vacunas: {
    nombre: string;
    fechaAplicacion: string;
    proximaDosis: string;
    lote: string;
    veterinario: string;
    estado: string;
  }[];
  desparasitaciones: {
    producto: string;
    tipo: string;
    fechaAplicacion: string;
    proximaDosis: string;
    dosis: string;
    veterinario: string;
  }[];
}

export interface PdfTutorData {
  fullName: string;
  email: string;
  phone: string;
  address: string;
}

function formatMxn(val: number): string {
  return `$${val.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})} MXN`;
}

function renderPdfToBuffer(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({margin: 48, size: 'LETTER'});
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer | Uint8Array) => chunks.push(Buffer.from(chunk)));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    build(doc);
    doc.end();
  });
}

export async function generateReceiptPdfBuffer(params: {
  receipt: PdfReceiptData;
  tutor: PdfTutorData;
  tenant: ClinicTenant;
  cfdi?: CfdiStampResult | null;
}): Promise<Buffer> {
  const {receipt, tutor, tenant, cfdi} = params;
  return renderPdfToBuffer((doc) => {
    doc.fillColor('#002855').fontSize(18).font('Helvetica-Bold').text(tenant.name);
    doc.fillColor('#44474e').fontSize(9).font('Helvetica').text(tenant.address);
    doc.text(`Tel: ${tenant.phone}  |  RFC Emisor: ${tenant.emisorRfc}  |  C.P. ${tenant.postalCode}`);
    doc.moveDown(0.8);

    doc
      .strokeColor('#c4c6cf')
      .lineWidth(1)
      .moveTo(48, doc.y)
      .lineTo(564, doc.y)
      .stroke();
    doc.moveDown(0.8);

    doc.fillColor('#002855').fontSize(13).font('Helvetica-Bold').text(`COMPROBANTE DIGITAL · ${receipt.folio}`);
    doc.fillColor('#1a1c1e').fontSize(10).font('Helvetica').text(`Emisión: ${receipt.fechaHoraLarga}`);
    doc.text(`Titular: ${tutor.fullName} (${tutor.email})`);
    doc.text(`Método de pago: ${receipt.metodoPago}  |  Autorización: ${receipt.autorizacion}`);

    if (cfdi) {
      doc.moveDown(0.6);
      doc.fillColor('#005b8f').font('Helvetica-Bold').fontSize(10).text('TIMBRE FISCAL DIGITAL (CFDI 4.0 · SAT)');
      doc.fillColor('#1a1c1e').font('Helvetica').fontSize(9);
      doc.text(`UUID SAT: ${cfdi.uuidSat}`);
      doc.text(`Receptor: ${cfdi.nombreReceptor} · RFC: ${cfdi.rfcReceptor} · CP: ${cfdi.codigoPostalReceptor}`);
      doc.text(`Régimen: ${cfdi.regimenFiscalReceptor}  |  Uso CFDI: ${cfdi.usoCfdi}  |  Certificado SAT: ${cfdi.noCertificadoSat}`);
    }

    doc.moveDown(1);
    doc.fillColor('#002855').font('Helvetica-Bold').fontSize(10).text('Conceptos facturados:');
    doc.moveDown(0.4);

    for (const item of receipt.items) {
      doc.fillColor('#1a1c1e').font('Helvetica-Bold').fontSize(10).text(`${item.concepto} (x${item.cantidad}) — ${formatMxn(item.importe)}`);
      doc.fillColor('#44474e').font('Helvetica').fontSize(9).text(`   ${item.detalle}`);
      doc.moveDown(0.35);
    }

    doc.moveDown(0.6);
    doc
      .strokeColor('#c4c6cf')
      .lineWidth(0.75)
      .moveTo(320, doc.y)
      .lineTo(564, doc.y)
      .stroke();
    doc.moveDown(0.5);

    doc.fillColor('#44474e').font('Helvetica').fontSize(10).text(`Subtotal: ${formatMxn(receipt.subtotal)}`, {align: 'right'});
    doc.text(`IVA (16%): ${formatMxn(receipt.iva)}`, {align: 'right'});
    doc.fillColor('#002855').font('Helvetica-Bold').fontSize(12).text(`Total Pagado: ${formatMxn(receipt.total)}`, {align: 'right'});

    if (cfdi) {
      doc.moveDown(1);
      doc.fillColor('#44474e').font('Helvetica-Bold').fontSize(8).text('Cadena Original del Complemento de Certificación Digital del SAT:');
      doc.font('Helvetica').fontSize(7).text(cfdi.cadenaOriginal, {width: 516});
      doc.moveDown(0.3);
      doc.font('Helvetica-Bold').fontSize(8).text('Sello Digital del CFDI:');
      doc.font('Helvetica').fontSize(7).text(cfdi.selloCfd, {width: 516});
    }
  });
}

export async function generatePetDossierPdfBuffer(params: {
  pet: PdfPetData;
  tutor: PdfTutorData;
  tenant: ClinicTenant;
}): Promise<Buffer> {
  const {pet, tutor, tenant} = params;
  return renderPdfToBuffer((doc) => {
    doc.fillColor('#002855').fontSize(17).font('Helvetica-Bold').text(`${tenant.name}`);
    doc.fillColor('#44474e').fontSize(9).font('Helvetica').text(`Expediente Clínico Oficial · ${tenant.address} · Tel: ${tenant.phone}`);
    doc.moveDown(0.8);

    doc
      .strokeColor('#002855')
      .lineWidth(1.5)
      .moveTo(48, doc.y)
      .lineTo(564, doc.y)
      .stroke();
    doc.moveDown(0.8);

    doc.fillColor('#002855').fontSize(14).font('Helvetica-Bold').text(`Paciente: ${pet.nombre} (${pet.especie} · ${pet.raza})`);
    doc.fillColor('#1a1c1e').fontSize(10).font('Helvetica');
    doc.text(`Tutor responsable: ${tutor.fullName} · Tel: ${tutor.phone} · ${tutor.email}`);
    doc.text(`Sexo: ${pet.sexo}  |  Edad: ${pet.edadTexto}  |  Peso: ${pet.pesoKg} kg  |  Color: ${pet.color}`);
    doc.text(`Microchip: ${pet.microchip || 'No registrado'}  |  Esterilizado: ${pet.esterilizado}  |  Estado: ${pet.activo ? 'Activo' : 'Dado de baja'}`);
    doc.text(`Alergias: ${pet.alergias || 'Ninguna conocida'}`);
    doc.text(`Señas particulares: ${pet.senasParticulares || 'No registradas'}`);

    doc.moveDown(1);
    doc.fillColor('#002855').fontSize(12).font('Helvetica-Bold').text(`Historial Clínico (${pet.consultas.length} consultas)`);
    doc.moveDown(0.4);

    if (pet.consultas.length === 0) {
      doc.fillColor('#44474e').font('Helvetica').fontSize(10).text('Sin consultas médicas registradas.');
    } else {
      for (const c of pet.consultas) {
        doc.fillColor('#1a1c1e').font('Helvetica-Bold').fontSize(10).text(`${c.fechaHora} — ${c.tipoConsulta}`);
        doc.fillColor('#44474e').font('Helvetica').fontSize(9).text(`Atendida por: ${c.veterinario} | Temp: ${c.temperatura} | Peso: ${c.pesoKg}${c.frecuenciaCardiaca ? ` | FC: ${c.frecuenciaCardiaca}` : ''}`);
        doc.fillColor('#1a1c1e').fontSize(9).text(`Padecimientos: ${c.padecimientos}`);
        doc.text(`Diagnóstico: ${c.diagnostico}`);
        doc.text(`Tratamiento: ${c.tratamiento}`);
        doc.moveDown(0.5);
      }
    }

    doc.moveDown(0.6);
    doc.fillColor('#002855').fontSize(12).font('Helvetica-Bold').text(`Cartilla de Vacunación (${pet.vacunas.length})`);
    doc.moveDown(0.4);
    if (pet.vacunas.length === 0) {
      doc.fillColor('#44474e').font('Helvetica').fontSize(10).text('Sin vacunas registradas.');
    } else {
      for (const v of pet.vacunas) {
        doc.fillColor('#1a1c1e').font('Helvetica').fontSize(9).text(`• ${v.nombre} (${v.estado}) — Aplicada: ${v.fechaAplicacion} | Próxima: ${v.proximaDosis} | Lote: ${v.lote}`);
      }
    }

    doc.moveDown(0.8);
    doc.fillColor('#002855').fontSize(12).font('Helvetica-Bold').text(`Control de Desparasitación (${pet.desparasitaciones.length})`);
    doc.moveDown(0.4);
    if (pet.desparasitaciones.length === 0) {
      doc.fillColor('#44474e').font('Helvetica').fontSize(10).text('Sin desparasitaciones registradas.');
    } else {
      for (const d of pet.desparasitaciones) {
        doc.fillColor('#1a1c1e').font('Helvetica').fontSize(9).text(`• ${d.producto} (${d.tipo}) — Dosis: ${d.dosis} | Aplicada: ${d.fechaAplicacion} | Próxima: ${d.proximaDosis}`);
      }
    }
  });
}

export async function archiveArtifactToAwsS3(params: {
  key: string;
  body: Buffer | string;
  contentType: string;
}): Promise<{archived: boolean; bucket?: string; key?: string}> {
  const bucket = process.env['AWS_S3_BUCKET']?.trim();
  const region = process.env['AWS_REGION']?.trim();
  const accessKeyId = process.env['AWS_ACCESS_KEY_ID']?.trim();
  const secretAccessKey = process.env['AWS_SECRET_ACCESS_KEY']?.trim();

  if (!bucket || !region || !accessKeyId || !secretAccessKey) {
    return {archived: false};
  }

  const s3 = new S3Client({
    region,
    credentials: {accessKeyId, secretAccessKey},
  });

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
      ServerSideEncryption: 'AES256',
    }),
  );

  return {archived: true, bucket, key: params.key};
}
