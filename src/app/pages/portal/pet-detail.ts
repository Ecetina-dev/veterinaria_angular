import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';

type PetTab = 'historial' | 'vacunas' | 'desparasitaciones' | 'proximas';

@Component({
  selector: 'app-pet-detail',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div>
      <!-- Top Breadcrumb -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6 no-print">
        <div class="flex items-center gap-3">
          <a
            routerLink="/mascotas"
            class="inline-flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors text-sm font-semibold"
          >
            <mat-icon class="text-[20px]">arrow_back</mat-icon>
            <span>Mis mascotas</span>
          </a>
          <span class="text-outline-variant">/</span>
          <span class="text-lg font-semibold text-primary tracking-tight">Ficha de la mascota</span>
        </div>
      </div>

      @if (pet(); as currentPet) {
        <!-- Print-Only Clinical Letterhead -->
        <div class="print-only mb-6 pb-4 border-b-2 border-primary">
          <div class="flex items-center justify-between">
            <div>
              <h1 class="text-xl font-bold text-primary">
                Clínica Veterinaria · Expediente Clínico Oficial
              </h1>
              <p class="text-xs text-on-surface-variant mt-0.5">
                Tutor responsable: {{ store.currentUser().fullName }} · Tel:
                {{ store.currentUser().phone }}
              </p>
            </div>
            <span class="text-xs font-semibold text-on-surface-variant">
              Microchip: {{ currentPet.microchip || 'No registrado' }}
            </span>
          </div>
        </div>

        <div class="space-y-8">
          <!-- Cabecera de ficha -->
          <section class="bg-surface-container-lowest rounded-xl p-6 card-elevation">
            <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div class="flex items-center gap-5">
                <div class="relative shrink-0">
                  <div
                    class="w-20 h-20 rounded-xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center text-3xl font-bold"
                  >
                    {{ currentPet.nombre.charAt(0).toUpperCase() }}
                  </div>
                  <span
                    class="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-xs font-semibold shadow-sm"
                  >
                    {{ currentPet.nombre.charAt(0).toUpperCase() }}
                  </span>
                </div>

                <div class="space-y-2">
                  <div class="flex items-center gap-3 flex-wrap">
                    <h1 class="text-3xl font-bold text-primary tracking-tight">
                      {{ currentPet.nombre }}
                    </h1>
                    <span
                      class="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold"
                      [class.bg-secondary-fixed]="currentPet.activo"
                      [class.text-on-secondary-fixed]="currentPet.activo"
                      [class.bg-error-container]="!currentPet.activo"
                      [class.text-on-error-container]="!currentPet.activo"
                    >
                      {{ currentPet.activo ? 'Paciente activo' : 'Dado de baja' }}
                    </span>
                  </div>

                  <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-on-surface-variant">
                    <span class="inline-flex items-center gap-1.5">
                      <mat-icon class="text-[18px] text-secondary">pets</mat-icon>
                      <span>{{ currentPet.especie }} · {{ currentPet.raza }}</span>
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <mat-icon class="text-[18px] text-secondary">cake</mat-icon>
                      <span>{{ currentPet.edadTexto }}</span>
                    </span>
                    <span class="inline-flex items-center gap-1.5 tabular-nums">
                      <mat-icon class="text-[18px] text-secondary">monitor_weight</mat-icon>
                      <span>{{ currentPet.pesoKg }} kg</span>
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <mat-icon class="text-[18px] text-secondary">
                        {{ currentPet.sexo === 'Hembra' ? 'female' : 'male' }}
                      </mat-icon>
                      <span>{{ currentPet.sexo }}</span>
                    </span>
                  </div>
                </div>
              </div>

              <!-- Action Buttons -->
              <div class="flex flex-wrap items-center gap-3 no-print">
                <button
                  type="button"
                  (click)="store.downloadPetPdfSummary(currentPet)"
                  class="h-10 px-4 rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-all duration-150 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer"
                >
                  <mat-icon class="text-[18px]">picture_as_pdf</mat-icon>
                  <span>Descargar expediente en PDF</span>
                </button>
                <button
                  type="button"
                  aria-label="Imprimir expediente"
                  title="Imprimir expediente"
                  (click)="printDossier()"
                  class="h-10 px-3.5 rounded-lg border border-outline text-primary hover:bg-surface-container transition-all duration-150 inline-flex items-center gap-1.5 text-sm font-semibold cursor-pointer"
                >
                  <mat-icon class="text-[18px]">print</mat-icon>
                  <span>Imprimir</span>
                </button>
                <a
                  [routerLink]="['/mascotas', currentPet.slug, 'editar']"
                  class="h-10 px-4 rounded-lg border border-outline text-primary hover:bg-surface-container transition-all duration-150 inline-flex items-center gap-2 text-sm font-semibold"
                >
                  <mat-icon class="text-[18px]">edit</mat-icon>
                  <span>Editar</span>
                </a>
                @if (currentPet.activo) {
                  <button
                    type="button"
                    (click)="confirmArchiveOpen.set(true)"
                    class="h-10 px-4 rounded-lg bg-danger text-on-error hover:opacity-90 transition-all duration-150 inline-flex items-center gap-2 text-sm font-semibold cursor-pointer"
                  >
                    <mat-icon class="text-[18px]">person_remove</mat-icon>
                    <span>Dar de baja</span>
                  </button>
                }
              </div>
            </div>
          </section>

          <!-- Tabs Navigation -->
          <section class="space-y-6">
            <div class="border-b border-outline-variant overflow-x-auto">
              <nav aria-label="Secciones del expediente" class="flex gap-8" role="tablist">
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="activeTab() === 'historial'"
                  (click)="activeTab.set('historial')"
                  class="pb-3 border-b-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer"
                  [class.border-primary-container]="activeTab() === 'historial'"
                  [class.text-primary]="activeTab() === 'historial'"
                  [class.border-transparent]="activeTab() !== 'historial'"
                  [class.text-on-surface-variant]="activeTab() !== 'historial'"
                >
                  Historial clínico
                </button>
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="activeTab() === 'vacunas'"
                  (click)="activeTab.set('vacunas')"
                  class="pb-3 border-b-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer"
                  [class.border-primary-container]="activeTab() === 'vacunas'"
                  [class.text-primary]="activeTab() === 'vacunas'"
                  [class.border-transparent]="activeTab() !== 'vacunas'"
                  [class.text-on-surface-variant]="activeTab() !== 'vacunas'"
                >
                  Vacunas
                </button>
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="activeTab() === 'desparasitaciones'"
                  (click)="activeTab.set('desparasitaciones')"
                  class="pb-3 border-b-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer"
                  [class.border-primary-container]="activeTab() === 'desparasitaciones'"
                  [class.text-primary]="activeTab() === 'desparasitaciones'"
                  [class.border-transparent]="activeTab() !== 'desparasitaciones'"
                  [class.text-on-surface-variant]="activeTab() !== 'desparasitaciones'"
                >
                  Desparasitaciones
                </button>
                <button
                  type="button"
                  role="tab"
                  [attr.aria-selected]="activeTab() === 'proximas'"
                  (click)="activeTab.set('proximas')"
                  class="pb-3 border-b-2 text-sm font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer"
                  [class.border-primary-container]="activeTab() === 'proximas'"
                  [class.text-primary]="activeTab() === 'proximas'"
                  [class.border-transparent]="activeTab() !== 'proximas'"
                  [class.text-on-surface-variant]="activeTab() !== 'proximas'"
                >
                  Próximas dosis
                </button>
              </nav>
            </div>

            <!-- Panel: Historial clínico -->
            @if (activeTab() === 'historial') {
              <div>
                <div class="flex items-center justify-between mb-6">
                  <h2 class="text-xl font-semibold text-primary">Línea de tiempo de consultas</h2>
                  <span class="text-xs text-on-surface-variant">
                    {{ currentPet.consultas.length }}
                    {{ currentPet.consultas.length === 1 ? 'consulta registrada' : 'consultas registradas' }}
                  </span>
                </div>

                @if (currentPet.consultas.length > 0) {
                  <div
                    class="relative pl-8 space-y-6 before:content-[''] before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-outline-variant"
                  >
                    @for (consulta of currentPet.consultas; track consulta.id; let idx = $index) {
                      <article class="relative bg-surface-container-lowest rounded-xl p-6 card-elevation">
                        <span
                          class="absolute -left-8 top-6 w-6 h-6 rounded-full flex items-center justify-center ring-4 ring-background"
                          [class.bg-primary-container]="idx === 0"
                          [class.text-on-primary]="idx === 0"
                          [class.bg-secondary-container]="idx === 1"
                          [class.text-on-secondary-container]="idx === 1"
                          [class.bg-surface-container-high]="idx > 1"
                          [class.text-on-surface-variant]="idx > 1"
                        >
                          <mat-icon class="text-[14px]">stethoscope</mat-icon>
                        </span>

                        <div
                          class="flex flex-col md:flex-row md:items-center md:justify-between gap-2 pb-4 border-b border-outline-variant/60"
                        >
                          <div>
                            <p class="text-base font-semibold text-primary">
                              {{ consulta.fechaHora }}
                            </p>
                            <p class="text-sm text-on-surface-variant mt-0.5">
                              Atendida por
                              <span class="text-on-surface font-medium">{{ consulta.veterinario }}</span>
                            </p>
                          </div>
                          <span
                            class="inline-flex items-center self-start px-2.5 py-1 rounded bg-primary-fixed text-on-primary-fixed text-xs font-semibold"
                          >
                            {{ consulta.tipoConsulta }}
                          </span>
                        </div>

                        <!-- Signos vitales -->
                        <div
                          class="grid grid-cols-1 gap-4 my-4 p-4 rounded-lg bg-surface-container-low"
                          [class.sm:grid-cols-3]="consulta.frecuenciaCardiaca !== null"
                          [class.sm:grid-cols-2]="consulta.frecuenciaCardiaca === null"
                        >
                          <div class="flex items-center gap-3">
                            <mat-icon class="text-secondary text-[20px]">device_thermostat</mat-icon>
                            <div>
                              <p class="text-xs text-on-surface-variant">Temperatura</p>
                              <p class="text-sm font-semibold text-on-surface tabular-nums">
                                {{ consulta.temperatura }}
                              </p>
                            </div>
                          </div>
                          @if (consulta.frecuenciaCardiaca) {
                            <div class="flex items-center gap-3">
                              <mat-icon class="text-secondary text-[20px]">favorite</mat-icon>
                              <div>
                                <p class="text-xs text-on-surface-variant">Frecuencia cardíaca</p>
                                <p class="text-sm font-semibold text-on-surface tabular-nums">
                                  {{ consulta.frecuenciaCardiaca }}
                                </p>
                              </div>
                            </div>
                          }
                          <div class="flex items-center gap-3">
                            <mat-icon class="text-secondary text-[20px]">monitor_weight</mat-icon>
                            <div>
                              <p class="text-xs text-on-surface-variant">Peso registrado</p>
                              <p class="text-sm font-semibold text-on-surface tabular-nums">
                                {{ consulta.pesoKg }}
                              </p>
                            </div>
                          </div>
                        </div>

                        <!-- Clinical Details -->
                        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                          <div>
                            <h3 class="text-xs font-semibold text-on-surface-variant uppercase tracking-wide mb-1">
                              Padecimientos
                            </h3>
                            <p class="text-sm text-on-surface">{{ consulta.padecimientos }}</p>
                          </div>
                          <div>
                            <h3 class="text-xs font-semibold text-on-surface-variant uppercase tracking-wide mb-1">
                              Diagnóstico
                            </h3>
                            <p class="text-sm text-on-surface">{{ consulta.diagnostico }}</p>
                          </div>
                          <div>
                            <h3 class="text-xs font-semibold text-on-surface-variant uppercase tracking-wide mb-1">
                              Tratamiento
                            </h3>
                            <p class="text-sm text-on-surface">{{ consulta.tratamiento }}</p>
                          </div>
                        </div>
                      </article>
                    }
                  </div>
                } @else {
                  <div class="bg-surface-container-lowest rounded-xl p-8 card-elevation text-center">
                    <p class="text-sm text-on-surface-variant">
                      {{ currentPet.nombre }} aún no tiene consultas médicas registradas.
                    </p>
                  </div>
                }
              </div>
            }

            <!-- Panel: Vacunas -->
            @if (activeTab() === 'vacunas') {
              <div class="bg-surface-container-lowest rounded-xl p-6 card-elevation space-y-4">
                <div class="flex items-center justify-between">
                  <h2 class="text-xl font-semibold text-primary">Registro de vacunas</h2>
                  <span class="text-xs text-on-surface-variant">
                    {{ currentPet.vacunas.length }} registros
                  </span>
                </div>
                @if (currentPet.vacunas.length > 0) {
                  <div class="divide-y divide-outline-variant/60">
                    @for (vac of currentPet.vacunas; track vac.id) {
                      <div class="py-4 flex flex-wrap items-center justify-between gap-4">
                        <div class="flex items-start gap-3">
                          <div
                            class="w-10 h-10 rounded-lg bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shrink-0"
                          >
                            <mat-icon>vaccines</mat-icon>
                          </div>
                          <div>
                            <p class="text-sm font-semibold text-on-surface">{{ vac.nombre }}</p>
                            <p class="text-xs text-on-surface-variant mt-0.5">
                              Aplicada: {{ vac.fechaAplicacion }} · Lote: {{ vac.lote }} ·
                              {{ vac.veterinario }}
                            </p>
                          </div>
                        </div>
                        <div class="flex items-center gap-3">
                          <span class="text-xs text-on-surface-variant">
                            Próxima: <strong class="text-on-surface">{{ vac.proximaDosis }}</strong>
                          </span>
                          <span
                            class="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold"
                            [class]="
                              vac.estado === 'Al día'
                                ? 'badge-status-confirmed'
                                : 'badge-status-pending'
                            "
                          >
                            <mat-icon class="text-[14px] icon-filled">
                              {{ vac.estado === 'Al día' ? 'check_circle' : 'schedule' }}
                            </mat-icon>
                            <span>{{ vac.estado }}</span>
                          </span>
                        </div>
                      </div>
                    }
                  </div>
                } @else {
                  <p class="text-sm text-on-surface-variant">No hay vacunas registradas aún.</p>
                }
              </div>
            }

            <!-- Panel: Desparasitaciones -->
            @if (activeTab() === 'desparasitaciones') {
              <div class="bg-surface-container-lowest rounded-xl p-6 card-elevation space-y-4">
                <div class="flex items-center justify-between">
                  <h2 class="text-xl font-semibold text-primary">Historial de desparasitaciones</h2>
                  <span class="text-xs text-on-surface-variant">
                    Control interno y externo
                  </span>
                </div>
                @if (currentPet.desparasitaciones.length > 0) {
                  <div class="divide-y divide-outline-variant/60">
                    @for (des of currentPet.desparasitaciones; track des.id) {
                      <div class="py-4 flex flex-wrap items-center justify-between gap-4">
                        <div class="flex items-start gap-3">
                          <div
                            class="w-10 h-10 rounded-lg bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0"
                          >
                            <mat-icon>medication</mat-icon>
                          </div>
                          <div>
                            <p class="text-sm font-semibold text-on-surface">
                              {{ des.producto }} · {{ des.tipo }}
                            </p>
                            <p class="text-xs text-on-surface-variant mt-0.5">
                              Dosis: {{ des.dosis }} · Aplicada: {{ des.fechaAplicacion }} ·
                              {{ des.veterinario }}
                            </p>
                          </div>
                        </div>
                        <span class="text-xs text-on-surface-variant">
                          Próxima: <strong class="text-on-surface">{{ des.proximaDosis }}</strong>
                        </span>
                      </div>
                    }
                  </div>
                } @else {
                  <p class="text-sm text-on-surface-variant">
                    No hay desparasitaciones registradas aún.
                  </p>
                }
              </div>
            }

            <!-- Panel: Próximas dosis -->
            @if (activeTab() === 'proximas') {
              <div class="bg-surface-container-lowest rounded-xl p-6 card-elevation space-y-5">
                <div class="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 class="text-xl font-semibold text-primary">Próximas dosis programadas</h2>
                    <p class="text-sm text-on-surface-variant mt-0.5">
                      Calendario preventivo para mantener al día la inmunización de
                      {{ currentPet.nombre }}.
                    </p>
                  </div>
                  <a
                    routerLink="/reservar-cita"
                    [queryParams]="{pet: currentPet.id}"
                    class="no-print inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
                  >
                    <mat-icon class="text-[18px]">calendar_add_on</mat-icon>
                    <span>Agendar aplicación</span>
                  </a>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  @for (vac of currentPet.vacunas; track vac.id) {
                    <div class="p-4 rounded-lg border border-outline-variant/60 bg-surface">
                      <p class="text-xs font-semibold text-secondary">Vacuna</p>
                      <p class="text-sm font-semibold text-on-surface mt-0.5">{{ vac.nombre }}</p>
                      <p class="text-xs text-on-surface-variant mt-1">
                        Próxima aplicación: <strong>{{ vac.proximaDosis }}</strong>
                      </p>
                    </div>
                  }
                  @for (des of currentPet.desparasitaciones; track des.id) {
                    <div class="p-4 rounded-lg border border-outline-variant/60 bg-surface">
                      <p class="text-xs font-semibold text-secondary">Desparasitación</p>
                      <p class="text-sm font-semibold text-on-surface mt-0.5">{{ des.producto }}</p>
                      <p class="text-xs text-on-surface-variant mt-1">
                        Próxima aplicación: <strong>{{ des.proximaDosis }}</strong>
                      </p>
                    </div>
                  }
                </div>
              </div>
            }
          </section>
        </div>

        <!-- Confirm Archive Modal -->
        @if (confirmArchiveOpen()) {
          <div
            class="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="petArchiveTitle"
          >
            <button
              type="button"
              tabindex="-1"
              aria-label="Cerrar modal"
              class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
              (click)="confirmArchiveOpen.set(false)"
            ></button>
            <div
              class="relative z-10 bg-surface-container-lowest rounded-xl w-full max-w-md p-6 shadow-xl border border-outline-variant space-y-4"
            >
              <div class="flex items-center gap-2 text-danger">
                <mat-icon>warning</mat-icon>
                <h2 id="petArchiveTitle" class="text-lg font-semibold">
                  Dar de baja a {{ currentPet.nombre }}
                </h2>
              </div>
              <p class="text-sm text-on-surface-variant">
                Esta acción archivará el perfil de {{ currentPet.nombre }} en tu portal. El
                historial clínico se conservará únicamente para fines legales de la clínica, pero no
                podrás agendar nuevas citas para este paciente.
              </p>
              <div class="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  (click)="confirmArchiveOpen.set(false)"
                  class="h-10 px-4 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  (click)="archivePet(currentPet.slug)"
                  class="h-10 px-5 rounded-lg bg-danger text-on-error text-sm font-semibold hover:opacity-90 cursor-pointer"
                >
                  Confirmar baja
                </button>
              </div>
            </div>
          </div>
        }
      } @else {
        <div class="bg-surface-container-lowest rounded-xl p-10 text-center card-elevation space-y-4">
          <h1 class="text-xl font-semibold text-on-surface">Mascota no encontrada</h1>
          <p class="text-sm text-on-surface-variant">
            No encontramos el expediente solicitado en tu cuenta.
          </p>
          <a
            routerLink="/mascotas"
            class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold"
          >
            Volver a Mis mascotas
          </a>
        </div>
      }
    </div>
  `,
})
export class PetDetailPage {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  private readonly petParam = signal<string>(this.route.snapshot.paramMap.get('id') ?? '');
  protected readonly activeTab = signal<PetTab>('historial');
  protected readonly confirmArchiveOpen = signal(false);

  protected readonly pet = computed(() => this.store.getPetByIdOrSlug(this.petParam()));

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.petParam.set(params.get('id') ?? '');
    });
  }

  protected printDossier(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }
  }

  protected onEscape(): void {
    if (this.confirmArchiveOpen()) {
      this.confirmArchiveOpen.set(false);
    }
  }

  protected archivePet(slug: string): void {
    this.store.archivePet(slug);
    this.confirmArchiveOpen.set(false);
    this.router.navigate(['/mascotas']);
  }
}
