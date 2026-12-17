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

export interface ServerVetService {
  id: string;
  categoria: 'General' | 'Preventivo' | 'Especialidades';
  nombre: string;
  descripcion: string;
  duracionMin: number;
  precio: number;
}

export interface ServerVeterinarian {
  id: string;
  nombreCompleto: string;
  especialidad: string;
  tenantIds: string[];
}

export interface FiscalProfile {
  rfc: string;
  razonSocial: string;
  codigoPostal: string;
  regimenFiscal: string;
  usoCfdi: string;
  correoFiscal: string;
}

export const CLINIC_TENANTS: ClinicTenant[] = [
  {
    id: 'sede-polanco',
    name: 'Clínica Veterinaria · Sede Central Polanco',
    shortName: 'Sede Central Polanco',
    address: 'Av. Presidente Masaryk 412, Col. Polanco, Miguel Hidalgo, Ciudad de México',
    postalCode: '11560',
    phone: '+52 55 5280 4190',
    email: 'citas@clinicalvet.mx',
    emisorRfc: process.env['CLINIC_EMISOR_RFC']?.trim() || 'CVP200115M42',
    emisorName: process.env['CLINIC_EMISOR_NAME']?.trim() || 'CLINICA VETERINARIA PRECISION SA DE CV',
    regimenFiscal: '601',
  },
  {
    id: 'sede-roma',
    name: 'Clínica Veterinaria · Sede Roma Norte',
    shortName: 'Sede Roma Norte',
    address: 'Av. Álvaro Obregón 185, Col. Roma Norte, Cuauhtémoc, Ciudad de México',
    postalCode: '06700',
    phone: '+52 55 4123 8900',
    email: 'roma@clinicalvet.mx',
    emisorRfc: process.env['CLINIC_EMISOR_RFC']?.trim() || 'CVP200115M42',
    emisorName: process.env['CLINIC_EMISOR_NAME']?.trim() || 'CLINICA VETERINARIA PRECISION SA DE CV',
    regimenFiscal: '601',
  },
  {
    id: 'sede-delvalle',
    name: 'Clínica Veterinaria · Sede Del Valle',
    shortName: 'Sede Del Valle',
    address: 'Av. de los Insurgentes Sur 1420, Col. Del Valle, Benito Juárez, Ciudad de México',
    postalCode: '03100',
    phone: '+52 55 4120 8890',
    email: 'delvalle@clinicalvet.mx',
    emisorRfc: process.env['CLINIC_EMISOR_RFC']?.trim() || 'CVP200115M42',
    emisorName: process.env['CLINIC_EMISOR_NAME']?.trim() || 'CLINICA VETERINARIA PRECISION SA DE CV',
    regimenFiscal: '601',
  },
];

export const SERVER_SERVICES: ServerVetService[] = [
  {
    id: 'srv-1',
    categoria: 'General',
    nombre: 'Consulta médica general',
    descripcion: 'Evaluación clínica integral, signos vitales y diagnóstico inicial.',
    duracionMin: 30,
    precio: 450,
  },
  {
    id: 'srv-2',
    categoria: 'General',
    nombre: 'Seguimiento postoperatorio',
    descripcion: 'Revisión de herida quirúrgica, retiro de puntos y control de recuperación.',
    duracionMin: 20,
    precio: 320,
  },
  {
    id: 'srv-3',
    categoria: 'Preventivo',
    nombre: 'Esquema de vacunación',
    descripcion: 'Aplicación de vacuna múltiple o antirrábica con actualización de cartilla.',
    duracionMin: 25,
    precio: 580,
  },
  {
    id: 'srv-4',
    categoria: 'Preventivo',
    nombre: 'Desparasitación integral',
    descripcion: 'Control preventivo interno y externo ajustado al peso del paciente.',
    duracionMin: 20,
    precio: 390,
  },
  {
    id: 'srv-5',
    categoria: 'Especialidades',
    nombre: 'Limpieza dental ultrasónica',
    descripcion: 'Profilaxis dental completa con pulido y revisión periodontal.',
    duracionMin: 45,
    precio: 2800,
  },
  {
    id: 'srv-6',
    categoria: 'Especialidades',
    nombre: 'Control cardiológico de seguimiento',
    descripcion: 'Auscultación especializada, electrocardiograma y evaluación de presión arterial.',
    duracionMin: 35,
    precio: 1600,
  },
];

export const SERVER_VETERINARIANS: ServerVeterinarian[] = [
  {
    id: 'vet-1',
    nombreCompleto: 'Dra. Valentina Morales',
    especialidad: 'Medicina Interna y Felinos',
    tenantIds: ['sede-polanco', 'sede-roma', 'sede-delvalle'],
  },
  {
    id: 'vet-2',
    nombreCompleto: 'Dr. Alejandro Ruiz',
    especialidad: 'Odontología y Cirugía Veterinaria',
    tenantIds: ['sede-polanco', 'sede-roma', 'sede-delvalle'],
  },
  {
    id: 'vet-3',
    nombreCompleto: 'Dra. Sofía Mendoza',
    especialidad: 'Medicina General Veterinaria',
    tenantIds: ['sede-polanco', 'sede-roma', 'sede-delvalle'],
  },
  {
    id: 'vet-4',
    nombreCompleto: 'Dr. Mateo Ríos',
    especialidad: 'Cardiología y Diagnóstico Clínico',
    tenantIds: ['sede-polanco', 'sede-roma', 'sede-delvalle'],
  },
];

export const FIXED_CLINIC_BUSY_SLOTS = new Set([
  '08:30 - 09:00',
  '10:00 - 10:30',
  '11:30 - 12:00',
  '15:00 - 15:30',
]);

export const DEFAULT_TIME_SLOTS = [
  '08:00 - 08:30',
  '08:30 - 09:00',
  '09:00 - 09:30',
  '09:30 - 10:00',
  '10:00 - 10:30',
  '10:30 - 11:00',
  '11:00 - 11:30',
  '11:30 - 12:00',
  '14:00 - 14:30',
  '14:30 - 15:00',
  '15:00 - 15:30',
  '15:30 - 16:00',
];

export function resolveTenant(tenantId?: string | null): ClinicTenant {
  const clean = (tenantId ?? '').trim();
  return CLINIC_TENANTS.find((t) => t.id === clean) ?? CLINIC_TENANTS[0];
}

export function getServiceById(serviceId: string): ServerVetService | undefined {
  return SERVER_SERVICES.find((s) => s.id === serviceId);
}

export function getVeterinarianById(vetId: string): ServerVeterinarian | undefined {
  return SERVER_VETERINARIANS.find((v) => v.id === vetId);
}

export function calculateTaxBreakdown(totalMxn: number): {
  subtotal: number;
  iva: number;
  total: number;
} {
  const roundedTotal = Number(totalMxn.toFixed(2));
  const subtotal = Number((roundedTotal / 1.16).toFixed(2));
  const iva = Number((roundedTotal - subtotal).toFixed(2));
  return {subtotal, iva, total: roundedTotal};
}

export const DEFAULT_FISCAL_PROFILE: FiscalProfile = {
  rfc: 'XAXX010101000',
  razonSocial: 'PUBLICO EN GENERAL',
  codigoPostal: '06700',
  regimenFiscal: '616',
  usoCfdi: 'S01',
  correoFiscal: '',
};
