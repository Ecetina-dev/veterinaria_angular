export interface ClinicTenant {
  id: string;
  name: string;
  shortName: string;
  address: string;
  postalCode: string;
  phone: string;
  email: string;
  emisorRfc: string;
  emisorName: string;
  regimenFiscal: string;
}

export interface FiscalProfile {
  rfc: string;
  razonSocial: string;
  codigoPostal: string;
  regimenFiscal: string;
  usoCfdi: string;
  correoFiscal: string;
}

export interface AuditLogEntry {
  id: string;
  tenantId: string;
  ownerId: string;
  actorEmail: string;
  category: 'auth' | 'clinical' | 'appointment' | 'payment' | 'cfdi' | 'notification';
  action: string;
  resourceId: string;
  summary: string;
  ipAddress: string;
  createdAt: string;
}

export interface NotificationLogEntry {
  id: string;
  tenantId: string;
  ownerId: string;
  channel: 'aws-ses' | 'aws-sns' | 'resend' | 'sandbox';
  type: 'password_reset' | 'appointment_confirmation' | 'payment_receipt' | 'vaccine_reminder';
  recipient: string;
  subject: string;
  previewText: string;
  status: 'sent' | 'logged';
  providerMessageId?: string;
  createdAt: string;
}

export interface ClientUser {
  id: string;
  tenantId?: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  initials: string;
  avatarUrl: string;
  fiscalProfile?: FiscalProfile;
  privacyAcceptedVersion: string;
  privacyAcceptedAt: string;
}

export interface ConsultationRecord {
  id: string;
  fechaHora: string;
  veterinario: string;
  tipoConsulta: string;
  temperatura: string;
  frecuenciaCardiaca: string | null;
  pesoKg: string;
  padecimientos: string;
  diagnostico: string;
  tratamiento: string;
}

export interface VaccineRecord {
  id: string;
  nombre: string;
  fechaAplicacion: string;
  proximaDosis: string;
  lote: string;
  veterinario: string;
  estado: 'Al día' | 'Próxima';
}

export interface DewormingRecord {
  id: string;
  producto: string;
  tipo: 'Interna' | 'Externa' | 'Integral';
  fechaAplicacion: string;
  proximaDosis: string;
  dosis: string;
  veterinario: string;
}

export interface PetReminder {
  id: string;
  petId: string;
  petSlug: string;
  petName: string;
  tipo: 'Refuerzo' | 'Desparasitación' | 'Control';
  titulo: string;
  fechaProgramada: string;
  diasRestantes: number;
  icon: string;
}

export interface Pet {
  id: string;
  slug: string;
  nombre: string;
  especie: string;
  raza: string;
  sexo: 'Macho' | 'Hembra';
  edadTexto: string;
  fechaNacimiento: string;
  pesoKg: number;
  color: string;
  microchip: string;
  esterilizado: 'Sí' | 'No' | 'No registrado';
  alergias: string;
  senasParticulares: string;
  activo: boolean;
  consultas: ConsultationRecord[];
  vacunas: VaccineRecord[];
  desparasitaciones: DewormingRecord[];
}

export interface VetService {
  id: string;
  categoria: 'General' | 'Preventivo' | 'Especialidades';
  nombre: string;
  descripcion: string;
  duracionMin: number;
  precio: number;
}

export interface Veterinarian {
  id: string;
  nombreCompleto: string;
  especialidad: string;
}

export type AppointmentStatus = 'Confirmada' | 'Pendiente' | 'Atendida' | 'Cancelada';
export type AppointmentOrigin = 'Web' | 'Móvil' | 'Telefónica' | 'Presencial';

export interface Appointment {
  id: string;
  folio: string;
  petId: string;
  petName: string;
  petSummary: string;
  serviceId: string;
  serviceName: string;
  duracionMin: number;
  veterinarioId: string;
  veterinarioNombre: string;
  veterinarioEspecialidad: string;
  fechaIso: string; // YYYY-MM-DD
  fechaTexto: string;
  horaSlot: string;
  origen: AppointmentOrigin;
  estado: AppointmentStatus;
  costoTotal: number;
  pagadoACuenta: number;
  saldoPendiente: number;
  canceladaPorClinica?: boolean;
  motivoCancelacion?: string;
}

export interface ReceiptItem {
  concepto: string;
  detalle: string;
  cantidad: number;
  importe: number;
}

export interface Receipt {
  folio: string;
  fechaEmision: string;
  fechaHoraLarga: string;
  subtotal: number;
  iva: number;
  total: number;
  metodoPago: string;
  autorizacion: string;
  hasPdf: boolean;
  estado: 'Pagado';
  items: ReceiptItem[];
  cfdiUuid?: string;
  cfdiFechaTimbrado?: string;
  cfdiRfcReceptor?: string;
  cfdiPacProvider?: string;
}

export interface BookingDraft {
  petId: string | null;
  serviceId: string | null;
  veterinarioId: string;
  fechaIso: string;
  horaSlot: string;
}
