import type {PdfPetData} from './pdfGenerator';

export interface StoredAppointment {
  id: string;
  folio: string;
  tenantId: string;
  ownerId: string;
  petId: string;
  petName: string;
  petSummary: string;
  serviceId: string;
  serviceName: string;
  duracionMin: number;
  veterinarioId: string;
  veterinarioNombre: string;
  veterinarioEspecialidad: string;
  fechaIso: string;
  fechaTexto: string;
  horaSlot: string;
  origen: 'Web' | 'Móvil' | 'Telefónica' | 'Presencial';
  estado: 'Confirmada' | 'Pendiente' | 'Atendida' | 'Cancelada';
  costoTotal: number;
  pagadoACuenta: number;
  saldoPendiente: number;
  canceladaPorClinica?: boolean;
  motivoCancelacion?: string;
}

export interface StoredReceipt {
  folio: string;
  tenantId: string;
  ownerId: string;
  fechaEmision: string;
  fechaHoraLarga: string;
  subtotal: number;
  iva: number;
  total: number;
  metodoPago: string;
  autorizacion: string;
  hasPdf: boolean;
  estado: 'Pagado';
  stripeSessionId?: string;
  items: {concepto: string; detalle: string; cantidad: number; importe: number}[];
  cfdiUuid?: string;
  cfdiFechaTimbrado?: string;
  cfdiRfcReceptor?: string;
  cfdiRazonSocial?: string;
  cfdiPacProvider?: string;
  cfdiXml?: string;
}

export type StoredPet = PdfPetData & {
  tenantId: string;
  ownerId: string;
  slug: string;
  fechaNacimiento: string;
};

export function createSeedPets(ownerId: string, tenantId: string): StoredPet[] {
  return [
    {
      id: 'pet-1',
      tenantId,
      ownerId,
      slug: 'luna',
      nombre: 'Luna',
      especie: 'Canino',
      raza: 'Golden Retriever',
      sexo: 'Hembra',
      edadTexto: '4 años',
      fechaNacimiento: '2022-05-15',
      pesoKg: 26.5,
      color: 'Dorado',
      microchip: '985112004589321',
      esterilizado: 'Sí',
      alergias: '',
      senasParticulares: 'Mancha blanca en el pecho',
      activo: true,
      consultas: [
        {
          fechaHora: 'Viernes 2 de octubre de 2026 a las 10:30',
          veterinario: 'Dra. Sofía Mendoza',
          tipoConsulta: 'Consulta general',
          temperatura: '38.5 °C',
          frecuenciaCardiaca: '90 lpm',
          pesoKg: '26.5 kg',
          padecimientos:
            'Prurito leve en pabellón auricular derecho y sacudidas ocasionales de cabeza desde hace 48 horas.',
          diagnostico: 'Otitis externa leve unilateral sin perforación timpánica.',
          tratamiento:
            'Limpieza ótica cada 24 h y aplicación de gotas óticas combinadas (4 gotas cada 12 h durante 7 días).',
        },
        {
          fechaHora: 'Jueves 14 de mayo de 2026 a las 16:15',
          veterinario: 'Dr. Alejandro Ruiz',
          tipoConsulta: 'Control preventivo',
          temperatura: '38.3 °C',
          frecuenciaCardiaca: null,
          pesoKg: '26.1 kg',
          padecimientos: 'Sin signos clínicos de alarma. Revisión semestral de rutina.',
          diagnostico: 'Estado general saludable. Condición corporal 5/9.',
          tratamiento: 'Mantener dieta habitual y pauta de ejercicio diario.',
        },
      ],
      vacunas: [
        {
          nombre: 'Vacuna Séxtuple Canina',
          fechaAplicacion: '05 de octubre de 2025',
          proximaDosis: '05 de octubre de 2026',
          lote: 'VS-2025-882',
          veterinario: 'Dra. Sofía Mendoza',
          estado: 'Próxima',
        },
        {
          nombre: 'Vacuna Antirrábica Anual',
          fechaAplicacion: '14 de mayo de 2026',
          proximaDosis: '14 de mayo de 2027',
          lote: 'VR-2026-114',
          veterinario: 'Dr. Alejandro Ruiz',
          estado: 'Al día',
        },
      ],
      desparasitaciones: [
        {
          producto: 'Simparica Trio 20-40 kg',
          tipo: 'Integral',
          fechaAplicacion: '02 de septiembre de 2026',
          proximaDosis: '02 de diciembre de 2026',
          dosis: '1 tableta masticable',
          veterinario: 'Dra. Sofía Mendoza',
        },
      ],
    },
    {
      id: 'pet-2',
      tenantId,
      ownerId,
      slug: 'milo',
      nombre: 'Milo',
      especie: 'Felino',
      raza: 'Siamés',
      sexo: 'Macho',
      edadTexto: '2 años',
      fechaNacimiento: '2023-11-03',
      pesoKg: 4.8,
      color: 'Crema y chocolate',
      microchip: '985112007841209',
      esterilizado: 'No registrado',
      alergias: 'Pollo y derivados avícolas',
      senasParticulares: 'Punta de la oreja izquierda ligeramente redondeada',
      activo: true,
      consultas: [
        {
          fechaHora: 'Martes 18 de agosto de 2026 a las 12:30',
          veterinario: 'Dra. Valentina Morales',
          tipoConsulta: 'Control preventivo',
          temperatura: '38.4 °C',
          frecuenciaCardiaca: '165 lpm',
          pesoKg: '4.8 kg',
          padecimientos: 'Revisión anual felina y control de peso.',
          diagnostico: 'Paciente sano, hidratación adecuada y dentadura limpia.',
          tratamiento: 'Continuar con dieta hipoalergénica a base de salmón.',
        },
      ],
      vacunas: [
        {
          nombre: 'Triple Felina',
          fechaAplicacion: '18 de agosto de 2026',
          proximaDosis: '18 de agosto de 2027',
          lote: 'TF-2026-309',
          veterinario: 'Dra. Valentina Morales',
          estado: 'Al día',
        },
      ],
      desparasitaciones: [
        {
          producto: 'Revolution Plus Gatos',
          tipo: 'Integral',
          fechaAplicacion: '16 de julio de 2026',
          proximaDosis: '16 de octubre de 2026',
          dosis: '1 pipeta tópica (2.6–5 kg)',
          veterinario: 'Dr. Mateo Ríos',
        },
      ],
    },
    {
      id: 'pet-3',
      tenantId,
      ownerId,
      slug: 'max',
      nombre: 'Max',
      especie: 'Canino',
      raza: 'Bulldog Francés',
      sexo: 'Macho',
      edadTexto: '5 años',
      fechaNacimiento: '2021-04-10',
      pesoKg: 11.8,
      color: 'Atigrado oscuro',
      microchip: '985112003312045',
      esterilizado: 'Sí',
      alergias: 'Ninguna conocida',
      senasParticulares: 'Pliegue nasal pronunciado y mancha blanca en pata delantera izquierda',
      activo: true,
      consultas: [
        {
          fechaHora: 'Jueves 10 de septiembre de 2026 a las 12:00',
          veterinario: 'Dra. Sofía Mendoza',
          tipoConsulta: 'Control preventivo',
          temperatura: '38.2 °C',
          frecuenciaCardiaca: '102 lpm',
          pesoKg: '11.8 kg',
          padecimientos: 'Control bioquímico pre-anestésico y revisión respiratoria rutinaria.',
          diagnostico: 'Valores hepáticos y renales dentro de parámetros normales.',
          tratamiento: 'Apto para profilaxis dental programada.',
        },
      ],
      vacunas: [
        {
          nombre: 'Vacuna Antirrábica Anual',
          fechaAplicacion: '10 de septiembre de 2026',
          proximaDosis: '10 de septiembre de 2027',
          lote: 'VR-2026-114',
          veterinario: 'Dra. Sofía Mendoza',
          estado: 'Al día',
        },
      ],
      desparasitaciones: [
        {
          producto: 'NexGard Spectra 7.5-15 kg',
          tipo: 'Integral',
          fechaAplicacion: '10 de septiembre de 2026',
          proximaDosis: '10 de diciembre de 2026',
          dosis: '1 tableta masticable',
          veterinario: 'Dra. Sofía Mendoza',
        },
      ],
    },
  ];
}

export function createSeedAppointments(ownerId: string, tenantId: string): StoredAppointment[] {
  return [
    {
      id: 'cit-1',
      folio: 'CVP-2026-0842',
      tenantId,
      ownerId,
      petId: 'pet-1',
      petName: 'Luna',
      petSummary: 'Canino · Golden Retriever · 4 años',
      serviceId: 'srv-1',
      serviceName: 'Consulta general y vacunación anual',
      duracionMin: 30,
      veterinarioId: 'vet-2',
      veterinarioNombre: 'Dr. Alejandro Ruiz',
      veterinarioEspecialidad: 'Medicina General y Preventiva',
      fechaIso: '2026-10-02',
      fechaTexto: 'Viernes 2 de octubre de 2026 a las 10:30',
      horaSlot: '10:30 - 11:00',
      origen: 'Web',
      estado: 'Confirmada',
      costoTotal: 1250,
      pagadoACuenta: 800,
      saldoPendiente: 450,
    },
    {
      id: 'cit-2',
      folio: 'CVP-2026-0859',
      tenantId,
      ownerId,
      petId: 'pet-3',
      petName: 'Max',
      petSummary: 'Canino · Bulldog Francés · 5 años',
      serviceId: 'srv-5',
      serviceName: 'Limpieza dental ultrasónica',
      duracionMin: 45,
      veterinarioId: 'vet-2',
      veterinarioNombre: 'Dr. Alejandro Ruiz',
      veterinarioEspecialidad: 'Odontología y Cirugía Veterinaria',
      fechaIso: '2026-10-07',
      fechaTexto: 'Miércoles 7 de octubre de 2026 a las 16:00',
      horaSlot: '16:00 - 16:45',
      origen: 'Móvil',
      estado: 'Pendiente',
      costoTotal: 2800,
      pagadoACuenta: 0,
      saldoPendiente: 2800,
    },
    {
      id: 'cit-3',
      folio: 'CVP-2026-0871',
      tenantId,
      ownerId,
      petId: 'pet-2',
      petName: 'Milo',
      petSummary: 'Felino · Siamés · 2 años',
      serviceId: 'srv-6',
      serviceName: 'Control cardiológico de seguimiento',
      duracionMin: 35,
      veterinarioId: 'vet-4',
      veterinarioNombre: 'Dr. Mateo Ríos',
      veterinarioEspecialidad: 'Cardiología y Diagnóstico Clínico',
      fechaIso: '2026-10-12',
      fechaTexto: 'Lunes 12 de octubre de 2026 a las 09:15',
      horaSlot: '09:00 - 09:30',
      origen: 'Telefónica',
      estado: 'Confirmada',
      costoTotal: 1600,
      pagadoACuenta: 1600,
      saldoPendiente: 0,
    },
    {
      id: 'cit-4',
      folio: 'CVP-2026-0714',
      tenantId,
      ownerId,
      petId: 'pet-3',
      petName: 'Max',
      petSummary: 'Canino · Bulldog Francés · 5 años',
      serviceId: 'srv-4',
      serviceName: 'Desparasitación interna y perfil bioquímico',
      duracionMin: 30,
      veterinarioId: 'vet-3',
      veterinarioNombre: 'Dra. Sofía Mendoza',
      veterinarioEspecialidad: 'Medicina General Veterinaria',
      fechaIso: '2026-09-10',
      fechaTexto: 'Jueves 10 de septiembre de 2026 a las 12:00',
      horaSlot: '12:00 - 12:30',
      origen: 'Presencial',
      estado: 'Atendida',
      costoTotal: 1450,
      pagadoACuenta: 1450,
      saldoPendiente: 0,
    },
    {
      id: 'cit-5',
      folio: 'CVP-2026-0798',
      tenantId,
      ownerId,
      petId: 'pet-1',
      petName: 'Luna',
      petSummary: 'Canino · Golden Retriever · 4 años',
      serviceId: 'srv-1',
      serviceName: 'Control dermatológico',
      duracionMin: 30,
      veterinarioId: 'vet-2',
      veterinarioNombre: 'Dr. Alejandro Ruiz',
      veterinarioEspecialidad: 'Medicina General Veterinaria',
      fechaIso: '2026-09-28',
      fechaTexto: 'Lunes 28 de septiembre de 2026 a las 11:00',
      horaSlot: '11:00 - 11:30',
      origen: 'Web',
      estado: 'Cancelada',
      costoTotal: 950,
      pagadoACuenta: 0,
      saldoPendiente: 0,
      canceladaPorClinica: true,
      motivoCancelacion:
        'Reprogramación de agenda quirúrgica de urgencia con el especialista asignado.',
    },
  ];
}

export function createSeedReceipts(ownerId: string, tenantId: string): StoredReceipt[] {
  return [
    {
      folio: 'FOL-2026-004812',
      tenantId,
      ownerId,
      fechaEmision: '02/10/2026',
      fechaHoraLarga: 'Viernes 2 de octubre de 2026 a las 10:30',
      subtotal: 1064.28,
      iva: 170.28,
      total: 1234.56,
      metodoPago: 'Tarjeta de crédito terminación •••• 4821',
      autorizacion: '904218',
      hasPdf: true,
      estado: 'Pagado',
      items: [
        {
          concepto: 'Consulta general veterinaria',
          detalle: 'Paciente: Max (Bulldog Francés)',
          cantidad: 1,
          importe: 550.0,
        },
        {
          concepto: 'Vacuna antirrábica anual',
          detalle: 'Lote: VR-2026-114',
          cantidad: 1,
          importe: 320.0,
        },
        {
          concepto: 'Perfil bioquímico básico',
          detalle: 'Laboratorio clínico interno',
          cantidad: 1,
          importe: 194.28,
        },
      ],
    },
    {
      folio: 'FOL-2026-004789',
      tenantId,
      ownerId,
      fechaEmision: '21/09/2026',
      fechaHoraLarga: 'Lunes 21 de septiembre de 2026 a las 17:15',
      subtotal: 732.76,
      iva: 117.24,
      total: 850.0,
      metodoPago: 'Tarjeta de débito terminación •••• 1104',
      autorizacion: '882310',
      hasPdf: true,
      estado: 'Pagado',
      items: [
        {
          concepto: 'Anticipo de consulta y vacunación',
          detalle: 'Paciente: Luna (Golden Retriever) · Folio CVP-2026-0842',
          cantidad: 1,
          importe: 732.76,
        },
      ],
    },
    {
      folio: 'FOL-2026-004710',
      tenantId,
      ownerId,
      fechaEmision: '10/09/2026',
      fechaHoraLarga: 'Jueves 10 de septiembre de 2026 a las 12:30',
      subtotal: 500.0,
      iva: 80.0,
      total: 580.0,
      metodoPago: 'Transferencia SPEI',
      autorizacion: '774102',
      hasPdf: true,
      estado: 'Pagado',
      items: [
        {
          concepto: 'Esquema de vacunación preventiva',
          detalle: 'Paciente: Milo (Siamés)',
          cantidad: 1,
          importe: 500.0,
        },
      ],
    },
  ];
}
