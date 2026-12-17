export type PublicServiceCategory = 'Todos' | 'Medicina' | 'Preventivo' | 'Estética' | 'Dental';

export interface PublicServiceItem {
  id: string;
  code: string;
  bookingServiceId: string;
  name: string;
  category: Exclude<PublicServiceCategory, 'Todos'>;
  durationLabel: string;
  priceMxn: number;
  description: string;
  icon: string;
}

export interface PublicBenefitItem {
  code: string;
  title: string;
  description: string;
  detailLabel: string;
  icon: string;
  featured?: boolean;
}

export interface ClinicalProofMetric {
  value: string;
  label: string;
  context: string;
}

export interface MobileAppFeature {
  title: string;
  description: string;
  icon: string;
}

export type MobileInstallPlatform = 'ios' | 'android' | 'web';

export interface MobileInstallGuide {
  platform: MobileInstallPlatform;
  label: string;
  requirement: string;
  subtitle: string;
  steps: string[];
  storeName: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface LegalSection {
  title: string;
  body: string;
}

export const HERO_IMAGE_URL = '/src/assets/images/hero_clinic.jpg';

export const CLINIC_PUBLIC_INFO = {
  brandName: 'Clínica Veterinaria Plenumsoft',
  shortName: 'Plenumsoft Veterinaria',
  city: 'Mérida, Yucatán',
  country: 'México',
  address: 'Calle 21 #124, Mérida, Yucatán',
  phoneDisplay: '+52 (999) 123-4567',
  phoneHref: 'tel:+529991234567',
  whatsappHref: 'https://wa.me/529991234567',
  email: 'contacto@plenumsoftvet.mx',
  emailHref: 'mailto:contacto@plenumsoftvet.mx',
  scheduleDays: 'Lunes a sábado',
  scheduleHours: '9:00 – 17:00',
  scheduleShort: 'Lun–Sáb · 9:00–17:00',
  emergencyTitle: 'Guardia de urgencias',
  emergencyNote: 'Previa llamada telefónica 24 hrs',
  copyrightYear: 2026,
} as const;

export const PUBLIC_SERVICE_CATEGORIES: readonly PublicServiceCategory[] = [
  'Todos',
  'Medicina',
  'Preventivo',
  'Estética',
  'Dental',
];

export const PUBLIC_SERVICES: readonly PublicServiceItem[] = [
  {
    id: 'pub-consulta',
    code: '01',
    bookingServiceId: 'srv-1',
    name: 'Consulta general',
    category: 'Medicina',
    durationLabel: '30 min',
    priceMxn: 350,
    description:
      'Revisión integral de signos vitales, peso, ojos, oídos y palpación abdominal preventiva.',
    icon: 'stethoscope',
  },
  {
    id: 'pub-vacunacion',
    code: '02',
    bookingServiceId: 'srv-3',
    name: 'Vacunación',
    category: 'Preventivo',
    durationLabel: '25 min',
    priceMxn: 250,
    description:
      'Esquemas séricos para cachorros y adultos: Rabia, Múltiple, Giardia y Leucemia Felina.',
    icon: 'vaccines',
  },
  {
    id: 'pub-estetica',
    code: '03',
    bookingServiceId: 'srv-1',
    name: 'Estética y baño',
    category: 'Estética',
    durationLabel: '60 min',
    priceMxn: 300,
    description:
      'Corte de raza, deslanado, baño medicado hipoalergénico, limpieza ótica y corte de uñas.',
    icon: 'soap',
  },
  {
    id: 'pub-profilaxis',
    code: '04',
    bookingServiceId: 'srv-5',
    name: 'Profilaxis dental',
    category: 'Dental',
    durationLabel: '45 min',
    priceMxn: 900,
    description:
      'Limpieza ultrasónica de sarro, pulido de esmalte y prevención de enfermedad periodontal.',
    icon: 'dentistry',
  },
];

export const PUBLIC_BENEFITS: readonly PublicBenefitItem[] = [
  {
    code: '01',
    title: 'Historial clínico digital',
    description:
      'Acceso en línea 24/7 a vacunas, recetas médicas, desparasitaciones y notas clínicas detalladas desde cualquier dispositivo móvil o computadora.',
    detailLabel: 'Datos protegidos y seguros',
    icon: 'folder_shared',
    featured: true,
  },
  {
    code: '02',
    title: 'Recordatorios automatizados',
    description:
      'Alertas oportunas por WhatsApp y correo electrónico para refuerzos de vacunas, tratamientos periódicos contra parásitos y citas de control.',
    detailLabel: 'Canal directo por WhatsApp',
    icon: 'notifications_active',
  },
  {
    code: '03',
    title: 'Reserva rápida en línea',
    description:
      'Agenda tu turno en menos de 2 minutos seleccionando día, hora y médico de preferencia con confirmación instantánea sin llamadas telefónicas.',
    detailLabel: 'Disponibilidad en tiempo real',
    icon: 'bolt',
  },
];

export const CLINICAL_PROOF_METRICS: readonly ClinicalProofMetric[] = [
  {
    value: '24/7',
    label: 'Acceso al expediente',
    context: 'Cartilla de vacunas, alergias y notas médicas disponibles en línea.',
  },
  {
    value: '< 2 min',
    label: 'Reserva en línea',
    context: 'Selección directa de mascota, servicio, médico y horario disponible.',
  },
  {
    value: 'CFDI 4.0',
    label: 'Comprobantes digitales',
    context: 'Descarga de recibos en PDF y timbrado fiscal desde tu portal o app.',
  },
];

export const MOBILE_APP_FEATURES: readonly MobileAppFeature[] = [
  {
    title: 'Cartilla digital siempre a la mano',
    description: 'Consulta vacunas, lotes, alergias y número de microchip en cualquier momento.',
    icon: 'badge',
  },
  {
    title: 'Agenda y reagenda al instante',
    description: 'Elige veterinario, fecha y horario con confirmación inmediata desde tu celular.',
    icon: 'calendar_month',
  },
  {
    title: 'Recordatorios preventivos oportunos',
    description: 'Recibe avisos antes de cada refuerzo de vacuna, desparasitación o revisión.',
    icon: 'notifications',
  },
  {
    title: 'Pagos y comprobantes en un lugar',
    description: 'Liquida saldos pendientes y descarga tus recibos PDF o XML CFDI 4.0.',
    icon: 'receipt_long',
  },
];

export const MOBILE_INSTALL_GUIDES: readonly MobileInstallGuide[] = [
  {
    platform: 'ios',
    label: 'iOS (iPhone)',
    requirement: 'iOS 15 o superior',
    storeName: 'App Store',
    subtitle:
      'Agrega la app a tu pantalla de inicio mientras completamos la publicación en App Store, o comparte el enlace directo con tu teléfono.',
    steps: [
      'Abre este enlace en Safari desde tu iPhone o iPad.',
      'Toca el botón Compartir en la barra inferior del navegador.',
      'Selecciona "Agregar a pantalla de inicio" y confirma con "Agregar".',
      'Inicia sesión con tu cuenta del portal para sincronizar tus mascotas y citas.',
    ],
  },
  {
    platform: 'android',
    label: 'Android',
    requirement: 'Android 10 o superior',
    storeName: 'Google Play',
    subtitle:
      'Instala el acceso oficial en tu pantalla principal desde Chrome sin ocupar espacio extra mientras habilitamos la descarga en Google Play.',
    steps: [
      'Abre este enlace en Google Chrome desde tu teléfono Android.',
      'Toca el menú de tres puntos en la esquina superior derecha.',
      'Elige "Instalar aplicación" o "Agregar a la pantalla principal".',
      'Accede con tu correo o cuenta de Google para gestionar tus expedientes.',
    ],
  },
  {
    platform: 'web',
    label: 'Acceso directo',
    requirement: 'Cualquier navegador móvil',
    storeName: 'Web móvil',
    subtitle:
      'Usa el mismo portal clínico sin descargas: es responsivo, seguro y mantiene tus citas, vacunas y comprobantes sincronizados al instante.',
    steps: [
      'Copia el enlace o envíalo a tu propio chat de WhatsApp.',
      'Inicia sesión con tus credenciales de tutor o crea una cuenta nueva.',
      'Activa el modo claro u oscuro según tu preferencia en el dispositivo.',
    ],
  },
];

export const PUBLIC_FAQS: readonly FaqItem[] = [
  {
    id: 'faq-booking',
    question: '¿Cómo puedo agendar una cita en línea?',
    answer:
      'Haz clic en "Reservar cita", inicia sesión o crea tu cuenta en menos de un minuto, selecciona tu mascota, el servicio requerido, el médico veterinario y el horario disponible. Recibirás la confirmación inmediata con tu folio.',
  },
  {
    id: 'faq-emergencies',
    question: '¿Atienden urgencias fuera del horario regular?',
    answer:
      'Sí. Nuestro horario regular es de lunes a sábado de 9:00 a 17:00 h. Para urgencias fuera de ese horario contamos con guardia las 24 horas previa llamada telefónica al +52 (999) 123-4567 para preparar el ingreso de tu mascota.',
  },
  {
    id: 'faq-payments',
    question: '¿Qué métodos de pago aceptan y emiten factura CFDI?',
    answer:
      'Puedes liquidar en línea con tarjeta de crédito o débito desde el portal del cliente o en recepción al finalizar tu consulta. Todos los comprobantes pueden descargarse en PDF y timbrarse en formato CFDI 4.0 con tus datos fiscales.',
  },
  {
    id: 'faq-app',
    question: '¿La aplicación móvil tiene algún costo adicional?',
    answer:
      'No. El acceso al portal y a la experiencia móvil para tutores es gratuito. Solo necesitas tu cuenta de cliente para consultar el historial clínico, recibir recordatorios de vacunación y reservar o reagendar citas.',
  },
];

export const PUBLIC_TERMS_SECTIONS: readonly LegalSection[] = [
  {
    title: '1. Alcance del servicio digital',
    body: 'El portal web y la aplicación móvil de Clínica Veterinaria Plenumsoft permiten a los tutores consultar el historial clínico registrado, agendar o cancelar citas, revisar saldos y descargar comprobantes. La plataforma no sustituye una valoración médica presencial en caso de emergencia.',
  },
  {
    title: '2. Reservaciones y puntualidad',
    body: 'Las citas quedan confirmadas al recibir su folio digital. Te recomendamos llegar 10 minutos antes de tu horario. Si necesitas cancelar o reprogramar, puedes hacerlo directamente desde el apartado Mis citas para liberar el espacio a otro paciente.',
  },
  {
    title: '3. Tarifas y facturación',
    body: 'Los precios mostrados en el sitio están expresados en pesos mexicanos (MXN) y pueden variar según el peso del paciente, insumos adicionales o estudios diagnósticos autorizados por el tutor durante la consulta.',
  },
  {
    title: '4. Uso responsable de la cuenta',
    body: 'El tutor es responsable de mantener actualizados sus datos de contacto y la confidencialidad de sus credenciales de acceso. El tratamiento de datos personales se rige por nuestro Aviso de Privacidad vigente.',
  },
];
