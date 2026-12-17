import {Injectable, PLATFORM_ID, computed, inject, signal} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {HttpClient} from '@angular/common/http';
import {firstValueFrom} from 'rxjs';
import {
  Appointment,
  AuditLogEntry,
  BookingDraft,
  ClientUser,
  ClinicTenant,
  FiscalProfile,
  NotificationLogEntry,
  Pet,
  PetReminder,
  Receipt,
  VetService,
  Veterinarian,
} from '../models/clinic.models';

const THEME_STORAGE_KEY = 'clinica_vet_theme';
const DEFAULT_AVATAR = '/src/assets/images/tutor_avatar_1797463760816.jpg';

const INITIAL_TENANTS: ClinicTenant[] = [
  {
    id: 'sede-polanco',
    name: 'Clínica Veterinaria · Sede Central Polanco',
    shortName: 'Sede Central Polanco',
    address: 'Av. Presidente Masaryk 412, Col. Polanco, Miguel Hidalgo, Ciudad de México',
    postalCode: '11560',
    phone: '+52 55 5280 4190',
    email: 'citas@clinicalvet.mx',
    emisorRfc: 'CVP200115M42',
    emisorName: 'CLINICA VETERINARIA PRECISION SA DE CV',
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
    emisorRfc: 'CVP200115M42',
    emisorName: 'CLINICA VETERINARIA PRECISION SA DE CV',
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
    emisorRfc: 'CVP200115M42',
    emisorName: 'CLINICA VETERINARIA PRECISION SA DE CV',
    regimenFiscal: '601',
  },
];

const DEFAULT_FISCAL: FiscalProfile = {
  rfc: 'XAXX010101000',
  razonSocial: 'PUBLICO EN GENERAL',
  codigoPostal: '06700',
  regimenFiscal: '616',
  usoCfdi: 'S01',
  correoFiscal: 'mariana.gonzalez@correo.com',
};

const INITIAL_USER: ClientUser = {
  id: 'usr-mariana',
  tenantId: 'sede-polanco',
  fullName: 'Mariana González Ortega',
  email: 'mariana.gonzalez@correo.com',
  phone: '5541289034',
  address: 'Av. Álvaro Obregón 185, Col. Roma Norte, Cuauhtémoc',
  initials: 'MG',
  avatarUrl: DEFAULT_AVATAR,
  fiscalProfile: DEFAULT_FISCAL,
  privacyAcceptedVersion: 'Versión 2.2 · Vigente',
  privacyAcceptedAt: '14 de marzo de 2025, 10:42 h',
};

const INITIAL_SERVICES: VetService[] = [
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

const INITIAL_VETERINARIANS: Veterinarian[] = [
  {
    id: 'vet-1',
    nombreCompleto: 'Dra. Valentina Morales',
    especialidad: 'Medicina Interna y Felinos',
  },
  {
    id: 'vet-2',
    nombreCompleto: 'Dr. Alejandro Ruiz',
    especialidad: 'Odontología y Cirugía Veterinaria',
  },
  {
    id: 'vet-3',
    nombreCompleto: 'Dra. Sofía Mendoza',
    especialidad: 'Medicina General Veterinaria',
  },
  {
    id: 'vet-4',
    nombreCompleto: 'Dr. Mateo Ríos',
    especialidad: 'Cardiología y Diagnóstico Clínico',
  },
];

export const ALL_TIME_SLOTS = [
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

interface WorkspaceResponse {
  tenantId: string;
  tenants: ClinicTenant[];
  services: VetService[];
  veterinarians: Veterinarian[];
  user: Omit<ClientUser, 'initials'>;
  pets: Pet[];
  appointments: Appointment[];
  receipts: Receipt[];
  notifications: NotificationLogEntry[];
  auditLogs: AuditLogEntry[];
}

@Injectable({providedIn: 'root'})
export class ClinicStore {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly isAuthenticated = signal<boolean>(false);
  readonly sessionChecked = signal<boolean>(false);
  readonly currentUser = signal<ClientUser>(INITIAL_USER);
  readonly tenants = signal<ClinicTenant[]>(INITIAL_TENANTS);
  readonly activeTenantId = signal<string>('sede-polanco');
  readonly pets = signal<Pet[]>([]);
  readonly services = signal<VetService[]>(INITIAL_SERVICES);
  readonly veterinarians = signal<Veterinarian[]>(INITIAL_VETERINARIANS);
  readonly appointments = signal<Appointment[]>([]);
  readonly receipts = signal<Receipt[]>([]);
  readonly notifications = signal<NotificationLogEntry[]>([]);
  readonly auditLogs = signal<AuditLogEntry[]>([]);
  readonly pendingResetEmail = signal<string | null>(null);
  readonly serverBusySlots = signal<Record<string, string[]>>({});

  readonly bookingDraft = signal<BookingDraft>({
    petId: null,
    serviceId: null,
    veterinarioId: 'vet-1',
    fechaIso: '2026-10-15',
    horaSlot: '09:00 - 09:30',
  });

  readonly toastMessage = signal<string | null>(null);
  readonly toastTone = signal<'success' | 'info' | 'warning'>('success');
  readonly privacyModalOpen = signal<boolean>(false);
  readonly dismissedClinicAlert = signal<boolean>(false);
  readonly pendingResetToken = signal<string | null>(null);
  readonly stripeCheckoutAppointments = signal<Appointment[] | null>(null);
  readonly theme = signal<'light' | 'dark'>('light');
  readonly isDarkMode = computed(() => this.theme() === 'dark');

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private hydrationPromise: Promise<boolean> | null = null;

  readonly activeTenant = computed(
    () =>
      this.tenants().find((t) => t.id === this.activeTenantId()) ?? this.tenants()[0],
  );

  readonly activePets = computed(() => this.pets().filter((p) => p.activo));

  readonly upcomingAppointments = computed(() =>
    this.appointments().filter((a) => a.estado === 'Confirmada' || a.estado === 'Pendiente'),
  );

  readonly historyAppointments = computed(() =>
    this.appointments().filter((a) => a.estado === 'Atendida' || a.estado === 'Cancelada'),
  );

  readonly nextAppointment = computed(() => {
    const upcoming = this.upcomingAppointments();
    return upcoming.length > 0 ? upcoming[0] : null;
  });

  readonly clinicCancelledBanner = computed(() =>
    this.dismissedClinicAlert()
      ? undefined
      : this.appointments().find((a) => a.estado === 'Cancelada' && a.canceladaPorClinica),
  );

  readonly pendingBalanceAppointments = computed(() =>
    this.appointments().filter((a) => a.estado !== 'Cancelada' && a.saldoPendiente > 0),
  );

  readonly totalPendingBalance = computed(() =>
    this.pendingBalanceAppointments().reduce((sum, a) => sum + a.saldoPendiente, 0),
  );

  readonly reminders = computed<PetReminder[]>(() => {
    const petsList = this.activePets();
    const list: PetReminder[] = [];
    for (const pet of petsList) {
      for (const vac of pet.vacunas) {
        if (vac.estado === 'Próxima') {
          list.push({
            id: `rem-${pet.id}-${vac.nombre}`,
            petId: pet.id,
            petSlug: pet.slug,
            petName: pet.nombre,
            tipo: 'Refuerzo',
            titulo: vac.nombre,
            fechaProgramada: vac.proximaDosis,
            diasRestantes: 3,
            icon: 'vaccines',
          });
        }
      }
      for (const des of pet.desparasitaciones.slice(0, 1)) {
        if (pet.id === 'pet-2') {
          list.push({
            id: `rem-${pet.id}-des`,
            petId: pet.id,
            petSlug: pet.slug,
            petName: pet.nombre,
            tipo: 'Desparasitación',
            titulo: `${des.producto} (${des.tipo})`,
            fechaProgramada: des.proximaDosis,
            diasRestantes: 14,
            icon: 'medication',
          });
        }
      }
    }
    return list;
  });

  constructor() {
    this.initTheme();
    if (this.isBrowser) {
      void this.ensureSessionHydrated();
    }
  }

  private initTheme(): void {
    if (!this.isBrowser) return;
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      const prefersDark =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const resolved: 'light' | 'dark' =
        saved === 'dark' || saved === 'light' ? saved : prefersDark ? 'dark' : 'light';
      this.applyTheme(resolved, false);
    } catch {
      this.applyTheme('light', false);
    }
  }

  setTheme(mode: 'light' | 'dark'): void {
    this.applyTheme(mode, true);
  }

  toggleTheme(): void {
    this.applyTheme(this.theme() === 'dark' ? 'light' : 'dark', true);
  }

  private applyTheme(mode: 'light' | 'dark', persistPref: boolean): void {
    this.theme.set(mode);
    if (!this.isBrowser) return;
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    root.classList.toggle('light', mode !== 'dark');
    root.style.colorScheme = mode;
    if (persistPref) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
      } catch {
        // Ignore storage errors
      }
    }
  }

  async ensureSessionHydrated(): Promise<boolean> {
    if (!this.isBrowser) return this.isAuthenticated();
    if (this.sessionChecked()) return this.isAuthenticated();
    if (this.hydrationPromise) return this.hydrationPromise;

    this.hydrationPromise = (async () => {
      try {
        const status = await firstValueFrom(
          this.http.get<{connected: boolean; user: Omit<ClientUser, 'initials'> | null}>(
            '/api/auth/status',
            {withCredentials: true},
          ),
        );
        if (status.connected && status.user) {
          this.syncAuthenticatedUser(status.user);
          await this.syncWorkspace();
          this.sessionChecked.set(true);
          return true;
        }
        this.isAuthenticated.set(false);
        this.sessionChecked.set(true);
        return false;
      } catch {
        this.sessionChecked.set(true);
        return this.isAuthenticated();
      } finally {
        this.hydrationPromise = null;
      }
    })();

    return this.hydrationPromise;
  }

  async syncWorkspace(tenantId?: string): Promise<void> {
    if (!this.isBrowser) return;
    try {
      const targetTenant = tenantId ?? this.activeTenantId();
      const ws = await firstValueFrom(
        this.http.get<WorkspaceResponse>(`/api/clinic/workspace`, {
          params: {tenantId: targetTenant},
          withCredentials: true,
        }),
      );
      this.activeTenantId.set(ws.tenantId);
      if (ws.tenants?.length) this.tenants.set(ws.tenants);
      if (ws.services?.length) this.services.set(ws.services);
      if (ws.veterinarians?.length) this.veterinarians.set(ws.veterinarians);
      this.syncAuthenticatedUser(ws.user);
      this.pets.set(ws.pets);
      this.appointments.set(ws.appointments);
      this.receipts.set(ws.receipts);
      this.notifications.set(ws.notifications ?? []);
      this.auditLogs.set(ws.auditLogs ?? []);
    } catch {
      // Ignore if unauthenticated
    }
  }

  async switchTenant(tenantId: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.put<{ok: boolean; tenantId: string}>(
          '/api/clinic/tenant',
          {tenantId},
          {withCredentials: true},
        ),
      );
      this.activeTenantId.set(tenantId);
      await this.syncWorkspace(tenantId);
      const label = this.activeTenant()?.shortName ?? tenantId;
      this.showToast(`Sede activa cambiada a ${label}.`);
    } catch {
      this.showToast('No se pudo cambiar la sede activa.', 'warning');
    }
  }

  showToast(message: string, tone: 'success' | 'info' | 'warning' = 'success'): void {
    this.toastMessage.set(message);
    this.toastTone.set(tone);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    if (this.isBrowser) {
      this.toastTimer = setTimeout(() => {
        this.toastMessage.set(null);
      }, 3400);
    }
  }

  openPrivacyModal(): void {
    this.privacyModalOpen.set(true);
  }

  closePrivacyModal(): void {
    this.privacyModalOpen.set(false);
  }

  // Auth Actions
  syncAuthenticatedUser(serverUser: {
    id: string;
    tenantId?: string;
    fullName: string;
    email: string;
    phone?: string;
    address?: string;
    avatarUrl?: string;
    fiscalProfile?: FiscalProfile;
    privacyAcceptedVersion?: string;
    privacyAcceptedAt?: string;
  }): void {
    const initials = this.computeInitials(serverUser.fullName);
    if (serverUser.tenantId) this.activeTenantId.set(serverUser.tenantId);
    this.currentUser.update((u) => ({
      ...u,
      id: serverUser.id,
      tenantId: serverUser.tenantId ?? u.tenantId,
      fullName: serverUser.fullName.trim(),
      email: serverUser.email.trim().toLowerCase(),
      phone: serverUser.phone?.trim() || u.phone,
      address: serverUser.address?.trim() || u.address,
      avatarUrl: serverUser.avatarUrl || u.avatarUrl,
      fiscalProfile: serverUser.fiscalProfile ?? u.fiscalProfile,
      privacyAcceptedVersion: serverUser.privacyAcceptedVersion ?? u.privacyAcceptedVersion,
      privacyAcceptedAt: serverUser.privacyAcceptedAt ?? u.privacyAcceptedAt,
      initials,
    }));
    this.isAuthenticated.set(true);
    this.sessionChecked.set(true);
  }

  loginDemo(): void {
    this.currentUser.set(INITIAL_USER);
    this.isAuthenticated.set(true);
    this.sessionChecked.set(true);
    void this.syncWorkspace();
    this.showToast(`Sesión iniciada como ${INITIAL_USER.fullName}`);
  }

  register(data: {fullName: string; email: string; phone: string}): void {
    const formattedDate = this.formatSpanishDateTime(new Date());
    const initials = this.computeInitials(data.fullName);
    this.currentUser.set({
      ...this.currentUser(),
      fullName: data.fullName.trim(),
      email: data.email.trim().toLowerCase(),
      phone: data.phone.trim(),
      initials,
      privacyAcceptedVersion: 'Versión 2.2 · Vigente',
      privacyAcceptedAt: formattedDate,
    });
    this.isAuthenticated.set(true);
    this.sessionChecked.set(true);
    void this.syncWorkspace();
    this.showToast('Cuenta registrada con éxito. Bienvenido al portal.');
  }

  requestPasswordReset(email: string, token?: string): void {
    this.pendingResetEmail.set(email.trim().toLowerCase());
    this.pendingResetToken.set(token ?? null);
  }

  resetPassword(): void {
    this.pendingResetEmail.set(null);
    this.pendingResetToken.set(null);
    this.showToast('Contraseña restablecida correctamente.');
  }

  logout(): void {
    this.isAuthenticated.set(false);
    this.pets.set([]);
    this.appointments.set([]);
    this.receipts.set([]);
    this.notifications.set([]);
    this.auditLogs.set([]);
  }

  // Profile & Fiscal SAT Actions
  async updateProfileAsync(data: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    fiscalProfile?: FiscalProfile;
  }): Promise<{ok: boolean; error?: string}> {
    try {
      const res = await firstValueFrom(
        this.http.put<{user: Omit<ClientUser, 'initials'>}>(
          '/api/profile',
          {
            fullName: data.fullName.trim(),
            phone: data.phone.trim(),
            address: data.address.trim(),
            fiscalProfile: data.fiscalProfile,
          },
          {withCredentials: true},
        ),
      );
      this.syncAuthenticatedUser(res.user);
      await this.syncWorkspace();
      this.showToast('Datos personales y fiscales guardados en servidor.');
      return {ok: true};
    } catch (err: unknown) {
      const msg =
        (err as {error?: {error?: string}} | null)?.error?.error ||
        'No se pudieron guardar los cambios en el servidor.';
      return {ok: false, error: msg};
    }
  }

  updateProfile(data: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    fiscalProfile?: FiscalProfile;
  }): void {
    void this.updateProfileAsync(data);
  }

  // Pet CRUD (persisted in AWS DynamoDB / server WAL)
  getPetByIdOrSlug(idOrSlug: string): Pet | undefined {
    return this.pets().find((p) => p.id === idOrSlug || p.slug === idOrSlug);
  }

  async savePetAsync(
    data: {
      nombre: string;
      especie: string;
      raza: string;
      fechaNacimiento: string;
      pesoKg: number | null;
      sexo: 'Macho' | 'Hembra';
      color: string;
      microchip: string;
      esterilizado: 'Sí' | 'No' | 'No registrado';
      alergias: string;
      senasParticulares: string;
    },
    editingId?: string | null,
  ): Promise<Pet | null> {
    try {
      const res = await firstValueFrom(
        this.http.post<{pet: Pet}>(
          '/api/pets',
          {
            ...data,
            id: editingId ?? undefined,
          },
          {withCredentials: true, headers: {'X-Clinic-Tenant': this.activeTenantId()}},
        ),
      );
      await this.syncWorkspace();
      this.showToast(
        editingId
          ? `Ficha de ${res.pet.nombre} actualizada.`
          : `${res.pet.nombre} se agregó a tus mascotas.`,
      );
      return res.pet;
    } catch (err: unknown) {
      const msg =
        (err as {error?: {error?: string}} | null)?.error?.error ||
        'No se pudo guardar la mascota.';
      this.showToast(msg, 'warning');
      return null;
    }
  }

  savePet(
    data: {
      nombre: string;
      especie: string;
      raza: string;
      fechaNacimiento: string;
      pesoKg: number | null;
      sexo: 'Macho' | 'Hembra';
      color: string;
      microchip: string;
      esterilizado: 'Sí' | 'No' | 'No registrado';
      alergias: string;
      senasParticulares: string;
    },
    editingId?: string | null,
  ): Pet {
    void this.savePetAsync(data, editingId);
    const slug = data.nombre.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    return {
      id: editingId || `pet-${Date.now()}`,
      slug,
      nombre: data.nombre.trim(),
      especie: data.especie.trim(),
      raza: data.raza.trim() || 'Mestizo',
      sexo: data.sexo,
      edadTexto: this.computeAgeText(data.fechaNacimiento),
      fechaNacimiento: data.fechaNacimiento,
      pesoKg: data.pesoKg ?? 0,
      color: data.color.trim() || 'No especificado',
      microchip: data.microchip.trim(),
      esterilizado: data.esterilizado,
      alergias: data.alergias.trim(),
      senasParticulares: data.senasParticulares.trim(),
      activo: true,
      consultas: [],
      vacunas: [],
      desparasitaciones: [],
    };
  }

  archivePet(idOrSlug: string): void {
    const found = this.getPetByIdOrSlug(idOrSlug);
    const targetId = found?.id ?? idOrSlug;
    this.pets.update((list) =>
      list.map((p) => (p.id === targetId || p.slug === idOrSlug ? {...p, activo: false} : p)),
    );
    if (this.isBrowser) {
      this.http
        .post(`/api/pets/${encodeURIComponent(targetId)}/archive`, {}, {withCredentials: true})
        .subscribe({
          next: () => {
            void this.syncWorkspace();
            this.showToast(`${found?.nombre || 'La mascota'} ha sido dada de baja.`, 'warning');
          },
          error: () => {
            void this.syncWorkspace();
          },
        });
    }
  }

  // Booking Wizard Actions
  updateBookingDraft(patch: Partial<BookingDraft>): void {
    this.bookingDraft.update((draft) => ({...draft, ...patch}));
  }

  async refreshBusySlots(veterinarioId: string, fechaIso: string): Promise<void> {
    if (!this.isBrowser || !veterinarioId || !fechaIso) return;
    try {
      const res = await firstValueFrom(
        this.http.get<{busySlots: string[]}>('/api/appointments/busy-slots', {
          params: {
            vetId: veterinarioId,
            fechaIso,
            tenantId: this.activeTenantId(),
          },
          withCredentials: true,
        }),
      );
      const key = `${this.activeTenantId()}|${veterinarioId}|${fechaIso}`;
      this.serverBusySlots.update((map) => ({...map, [key]: res.busySlots}));
    } catch {
      // Ignore network hiccup
    }
  }

  isSlotOccupied(veterinarioId: string, fechaIso: string, slot: string): boolean {
    const fixedOccupied = new Set(['08:30 - 09:00', '10:00 - 10:30', '11:30 - 12:00', '15:00 - 15:30']);
    if (fixedOccupied.has(slot)) return true;
    const key = `${this.activeTenantId()}|${veterinarioId}|${fechaIso}`;
    const remoteBusy = this.serverBusySlots()[key];
    if (remoteBusy?.includes(slot)) return true;
    return this.appointments().some(
      (a) =>
        a.estado !== 'Cancelada' &&
        a.veterinarioId === veterinarioId &&
        a.fechaIso === fechaIso &&
        a.horaSlot === slot,
    );
  }

  findFirstAvailableSlot(veterinarioId: string, fechaIso: string): string {
    return (
      ALL_TIME_SLOTS.find((slot) => !this.isSlotOccupied(veterinarioId, fechaIso, slot)) ?? ''
    );
  }

  async confirmBookingAsync(): Promise<{appointment?: Appointment; error?: string}> {
    const draft = this.bookingDraft();
    if (!draft.petId || !draft.serviceId || !draft.veterinarioId) {
      return {error: 'Completa todos los pasos de reserva.'};
    }

    try {
      const res = await firstValueFrom(
        this.http.post<{appointment: Appointment}>(
          '/api/appointments',
          {
            petId: draft.petId,
            serviceId: draft.serviceId,
            veterinarioId: draft.veterinarioId,
            fechaIso: draft.fechaIso,
            horaSlot: draft.horaSlot,
          },
          {withCredentials: true, headers: {'X-Clinic-Tenant': this.activeTenantId()}},
        ),
      );
      await this.syncWorkspace();
      await this.refreshBusySlots(draft.veterinarioId, draft.fechaIso);
      this.showToast(`Cita ${res.appointment.folio} confirmada y guardada.`);
      return {appointment: res.appointment};
    } catch (err: unknown) {
      const msg =
        (err as {error?: {error?: string}} | null)?.error?.error ||
        'No se pudo confirmar la cita. Verifica la disponibilidad.';
      await this.refreshBusySlots(draft.veterinarioId, draft.fechaIso);
      this.showToast(msg, 'warning');
      return {error: msg};
    }
  }

  confirmBooking(): Appointment | null {
    void this.confirmBookingAsync();
    return null;
  }

  // Appointment Management
  getAppointmentByIdOrFolio(idOrFolio: string): Appointment | undefined {
    return this.appointments().find((a) => a.id === idOrFolio || a.folio === idOrFolio);
  }

  cancelAppointment(idOrFolio: string, motivo: string): void {
    const appt = this.getAppointmentByIdOrFolio(idOrFolio);
    const targetId = appt?.id ?? idOrFolio;
    this.appointments.update((list) =>
      list.map((a) =>
        a.id === targetId || a.folio === idOrFolio
          ? {
              ...a,
              estado: 'Cancelada' as const,
              canceladaPorClinica: false,
              motivoCancelacion: motivo.trim() || 'Cancelación solicitada por el tutor.',
              saldoPendiente: 0,
            }
          : a,
      ),
    );
    if (this.isBrowser) {
      this.http
        .post(
          `/api/appointments/${encodeURIComponent(targetId)}/cancel`,
          {motivo},
          {withCredentials: true},
        )
        .subscribe({
          next: () => {
            void this.syncWorkspace();
            this.showToast('La cita fue cancelada y el horario liberado.', 'warning');
          },
          error: () => {
            void this.syncWorkspace();
          },
        });
    }
  }

  // Payments, Binary PDFs & SAT CFDI 4.0
  getReceiptByFolio(folio: string): Receipt | undefined {
    return this.receipts().find((r) => r.folio === folio);
  }

  openStripeCheckout(appointmentIdOrFolio?: string): void {
    const targets = appointmentIdOrFolio
      ? this.appointments().filter(
          (a) =>
            (a.id === appointmentIdOrFolio || a.folio === appointmentIdOrFolio) &&
            a.saldoPendiente > 0 &&
            a.estado !== 'Cancelada',
        )
      : this.pendingBalanceAppointments();
    if (targets.length === 0) {
      this.showToast('No hay saldos pendientes por liquidar.', 'info');
      return;
    }
    this.stripeCheckoutAppointments.set(targets);
  }

  closeStripeCheckout(): void {
    this.stripeCheckoutAppointments.set(null);
  }

  applyServerSettledReceipt(receipt: Receipt, settledAppointmentIds: string[]): Receipt {
    const idSet = new Set(settledAppointmentIds);
    this.appointments.update((list) =>
      list.map((a) =>
        idSet.has(a.id)
          ? {
              ...a,
              pagadoACuenta: a.costoTotal,
              saldoPendiente: 0,
              estado: a.estado === 'Pendiente' ? ('Confirmada' as const) : a.estado,
            }
          : a,
      ),
    );
    this.receipts.update((list) => {
      const filtered = list.filter((r) => r.folio !== receipt.folio);
      return [receipt, ...filtered];
    });
    this.stripeCheckoutAppointments.set(null);
    void this.syncWorkspace();
    this.showToast(`Pago verificado. Comprobante ${receipt.folio} emitido.`);
    return receipt;
  }

  payPendingBalance(
    appointmentIdOrFolio?: string,
    paymentMeta?: {
      metodoPago: string;
      autorizacion: string;
      appointmentIds?: string[];
      receipt?: Receipt;
    },
  ): Receipt | null {
    if (paymentMeta?.receipt) {
      return this.applyServerSettledReceipt(
        paymentMeta.receipt,
        paymentMeta.appointmentIds ?? [],
      );
    }
    void this.syncWorkspace();
    return null;
  }

  async stampReceiptCfdi(folio: string): Promise<{ok: boolean; uuidSat?: string; error?: string}> {
    try {
      const res = await firstValueFrom(
        this.http.post<{
          ok: boolean;
          uuidSat?: string;
          fechaTimbrado?: string;
          rfcReceptor?: string;
          error?: string;
        }>(
          `/api/cfdi/${encodeURIComponent(folio)}/stamp`,
          {},
          {withCredentials: true, headers: {'X-Clinic-Tenant': this.activeTenantId()}},
        ),
      );
      await this.syncWorkspace();
      this.showToast(`Factura CFDI 4.0 timbrada (${res.uuidSat?.slice(0, 8)}...).`);
      return {ok: true, uuidSat: res.uuidSat};
    } catch (err: unknown) {
      const msg =
        (err as {error?: {error?: string}} | null)?.error?.error ||
        'No se pudo timbrar el CFDI 4.0.';
      this.showToast(msg, 'warning');
      return {ok: false, error: msg};
    }
  }

  downloadCfdiXml(folio: string): void {
    if (!this.isBrowser) return;
    void this.triggerBinaryDownload(
      `/api/cfdi/${encodeURIComponent(folio)}/xml`,
      `CFDI_${folio}.xml`,
      `XML CFDI 4.0 ${folio} descargado.`,
    );
  }

  async triggerVaccineReminders(): Promise<number> {
    try {
      const res = await firstValueFrom(
        this.http.post<{dispatched: number}>(
          '/api/notifications/run-reminders',
          {},
          {withCredentials: true, headers: {'X-Clinic-Tenant': this.activeTenantId()}},
        ),
      );
      await this.syncWorkspace();
      this.showToast(
        res.dispatched > 0
          ? `Se enviaron ${res.dispatched} recordatorio(s) preventivos.`
          : 'Todas las vacunas están al día.',
      );
      return res.dispatched;
    } catch {
      this.showToast('No se pudieron ejecutar los recordatorios.', 'warning');
      return 0;
    }
  }

  downloadCalendarIcs(appointment: Appointment): void {
    if (!this.isBrowser) return;
    const dateClean = appointment.fechaIso.replace(/-/g, '');
    const startPart = (appointment.horaSlot.split(' - ')[0] ?? '10:30').replace(':', '');
    const endPart = (appointment.horaSlot.split(' - ')[1] ?? '11:00').replace(':', '');
    const tenant = this.activeTenant();
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Clinica Veterinaria//Portal del Cliente//ES',
      'BEGIN:VEVENT',
      `UID:${appointment.folio}@clinicaveterinaria.mx`,
      `DTSTART:${dateClean}T${startPart}00`,
      `DTEND:${dateClean}T${endPart}00`,
      `SUMMARY:${appointment.serviceName} - ${appointment.petName}`,
      `DESCRIPTION:Veterinario: ${appointment.veterinarioNombre}. Folio: ${appointment.folio}. Llegar 10 minutos antes.`,
      `LOCATION:${tenant?.address || 'Ciudad de México'}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], {type: 'text/calendar;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${appointment.folio}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast(`Evento ${appointment.folio}.ics descargado para tu calendario.`);
  }

  downloadPetPdfSummary(pet: Pet): void {
    if (!this.isBrowser) return;
    void this.triggerBinaryDownload(
      `/api/pets/${encodeURIComponent(pet.id)}/expediente.pdf`,
      `Expediente_${pet.nombre}.pdf`,
      `Expediente PDF binario de ${pet.nombre} descargado.`,
    );
  }

  downloadReceiptDocument(receipt: Receipt): void {
    if (!this.isBrowser) return;
    void this.triggerBinaryDownload(
      `/api/receipts/${encodeURIComponent(receipt.folio)}/pdf`,
      `Comprobante_${receipt.folio}.pdf`,
      `PDF binario ${receipt.folio} descargado.`,
    );
  }

  private async triggerBinaryDownload(
    url: string,
    filename: string,
    successToast: string,
  ): Promise<void> {
    try {
      const resp = await fetch(url, {
        credentials: 'include',
        headers: {'X-Clinic-Tenant': this.activeTenantId()},
      });
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status}`);
      }
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(objUrl);
      this.showToast(successToast);
    } catch {
      this.showToast('No se pudo generar el archivo desde el servidor.', 'warning');
    }
  }

  formatCurrency(amount: number): string {
    return (
      '$' +
      amount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }) +
      ' MXN'
    );
  }

  formatSpanishFullDate(isoDate: string): string {
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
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

  formatBirthDateDisplay(isoDate: string): string {
    if (!isoDate) return 'No registrado';
    const parts = isoDate.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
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
    const day = String(parts[2]).padStart(2, '0');
    return `${day} de ${months[parts[1] - 1]} de ${parts[0]}`;
  }

  private computeAgeText(isoDate: string): string {
    if (!isoDate) return 'Edad no registrada';
    const birth = new Date(isoDate);
    if (isNaN(birth.getTime())) return 'Edad no registrada';
    const ref = new Date('2026-10-02');
    let years = ref.getFullYear() - birth.getFullYear();
    const m = ref.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && ref.getDate() < birth.getDate())) {
      years--;
    }
    if (years <= 0) {
      const months = Math.max(1, (ref.getFullYear() - birth.getFullYear()) * 12 + m);
      return `${months} ${months === 1 ? 'mes' : 'meses'}`;
    }
    return `${years} ${years === 1 ? 'año' : 'años'}`;
  }

  private computeInitials(name: string): string {
    const tokens = name.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return 'CL';
    if (tokens.length === 1) return tokens[0].slice(0, 2).toUpperCase();
    return (tokens[0][0] + tokens[1][0]).toUpperCase();
  }

  private formatSpanishDateTime(date: Date): string {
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
    return `${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}, ${hh}:${min} h`;
  }
}
