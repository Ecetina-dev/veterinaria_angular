import {isPlatformBrowser} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {
  CLINIC_PUBLIC_INFO,
  MOBILE_APP_FEATURES,
  MOBILE_INSTALL_GUIDES,
  type MobileInstallPlatform,
} from '../public-content';

type PreviewTab = 'home' | 'appointments' | 'vaccines';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

@Component({
  selector: 'app-mobile-app-section',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(window:beforeinstallprompt)': 'onBeforeInstallPrompt($event)',
  },
  template: `
    <section
      id="app-movil"
      aria-labelledby="mobile-app-heading"
      class="py-16 lg:py-24 bg-background"
    >
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <!-- Copy & download actions -->
          <div class="lg:col-span-6 space-y-6">
            <div class="space-y-3">
              <p class="text-sm font-semibold text-secondary">
                App móvil oficial · iOS y Android
              </p>
              <h2
                id="mobile-app-heading"
                class="text-2xl sm:text-3xl lg:text-4xl font-bold text-primary tracking-tight leading-tight text-balance"
              >
                Lleva el expediente de tu mascota siempre contigo
              </h2>
              <p class="text-base text-on-surface-variant leading-relaxed max-w-xl">
                Consulta su cartilla de vacunación, recibe recordatorios antes de cada dosis,
                agenda citas en segundos y descarga tus comprobantes CFDI desde tu teléfono.
              </p>
            </div>

            <!-- Feature list separated by hairline dividers -->
            <ul class="divide-y divide-outline-variant/50 border-y border-outline-variant/50">
              @for (feature of features; track feature.title) {
                <li class="py-3.5 flex items-start gap-3.5">
                  <mat-icon class="text-[22px] text-secondary shrink-0 mt-0.5" aria-hidden="true">
                    {{ feature.icon }}
                  </mat-icon>
                  <div>
                    <h3 class="text-sm font-semibold text-on-surface">{{ feature.title }}</h3>
                    <p class="text-sm text-on-surface-variant mt-0.5 leading-relaxed">
                      {{ feature.description }}
                    </p>
                  </div>
                </li>
              }
            </ul>

            <!-- Download buttons -->
            <div class="space-y-3 pt-1">
              <div class="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  (click)="openInstallModal('ios')"
                  class="min-h-[52px] px-5 py-2.5 rounded-lg bg-[#001e40] hover:bg-[#003366] dark:bg-surface-container-highest dark:hover:bg-surface-container-high text-white dark:text-on-surface border border-transparent dark:border-outline-variant inline-flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <svg class="w-5 h-5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z"
                    />
                  </svg>
                  <span class="flex flex-col items-start leading-tight text-left whitespace-nowrap">
                    <span class="text-[11px] opacity-85 font-normal">Descargar para iPhone</span>
                    <span class="text-sm font-semibold">App Store</span>
                  </span>
                </button>

                <button
                  type="button"
                  (click)="openInstallModal('android')"
                  class="min-h-[52px] px-5 py-2.5 rounded-lg bg-[#001e40] hover:bg-[#003366] dark:bg-surface-container-highest dark:hover:bg-surface-container-high text-white dark:text-on-surface border border-transparent dark:border-outline-variant inline-flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <svg class="w-5 h-5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M3.609 1.814 13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92Zm10.89 10.893 2.302 2.302-10.937 6.333 8.635-8.635Zm3.199-3.198 2.807 1.626a1 1 0 0 1 0 1.73l-2.808 1.626L15.206 12l2.492-2.491ZM5.864 2.658 16.8 8.99l-2.302 2.302-8.634-8.634Z"
                    />
                  </svg>
                  <span class="flex flex-col items-start leading-tight text-left whitespace-nowrap">
                    <span class="text-[11px] opacity-85 font-normal">Descargar para Android</span>
                    <span class="text-sm font-semibold">Google Play</span>
                  </span>
                </button>

                <button
                  type="button"
                  (click)="openInstallModal('web')"
                  class="min-h-[52px] px-4 py-2.5 rounded-lg border border-outline-variant hover:border-secondary bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <mat-icon class="text-[20px] text-secondary" aria-hidden="true">
                    install_mobile
                  </mat-icon>
                  <span>Instalar en este equipo</span>
                </button>
              </div>

              <p class="text-xs text-on-surface-variant">
                Compatible con iOS 15+, Android 10+ y navegadores móviles · Gratis para tutores registrados
              </p>
            </div>
          </div>

          <!-- Interactive phone preview -->
          <div class="lg:col-span-6 flex flex-col items-center lg:items-end">
            <div
              class="w-full max-w-[340px] rounded-[28px] bg-[#0f172a] p-2.5 shadow-lg border border-slate-700/80"
              aria-label="Vista previa interactiva de la aplicación móvil"
            >
              <div class="rounded-[20px] bg-surface overflow-hidden flex flex-col min-h-[540px]">
                <!-- Top app bar inside phone -->
                <div class="bg-[#003366] text-white px-5 pt-4 pb-5">
                  <div class="w-16 h-1 rounded-full bg-white/25 mx-auto mb-4" aria-hidden="true"></div>
                  <div class="flex items-center justify-between gap-3">
                    <div>
                      <p class="text-xs text-white/75">Hola, Mariana</p>
                      <p class="text-base font-semibold tracking-tight">{{ clinic.shortName }}</p>
                    </div>
                    <span
                      class="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center text-xs font-semibold"
                      aria-hidden="true"
                    >
                      MG
                    </span>
                  </div>
                </div>

                <!-- Screen body -->
                <div class="flex-1 p-4 space-y-4 text-left bg-surface-container-low">
                  @if (previewTab() === 'home') {
                    <div class="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/60 space-y-3">
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5">
                          <span
                            class="w-9 h-9 rounded-lg bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center shrink-0"
                          >
                            <mat-icon class="text-[20px]" aria-hidden="true">pets</mat-icon>
                          </span>
                          <div>
                            <p class="text-sm font-semibold text-on-surface">Luna</p>
                            <p class="text-xs text-on-surface-variant">Golden Retriever · 3 años</p>
                          </div>
                        </div>
                        <span class="text-xs font-semibold text-on-surface tabular-nums">28.4 kg</span>
                      </div>
                      <div class="pt-2.5 border-t border-outline-variant/40 flex items-center justify-between text-xs">
                        <span class="text-on-surface-variant">Vacunación</span>
                        <span class="font-semibold text-success">Al día</span>
                      </div>
                    </div>

                    <div class="bg-surface-container-lowest rounded-xl p-4 border border-outline-variant/60 space-y-3">
                      <div class="flex items-center justify-between gap-2">
                        <p class="text-xs font-semibold text-secondary">Próxima cita</p>
                        <span class="px-2 py-0.5 rounded text-[11px] font-semibold badge-status-confirmed">
                          Confirmada
                        </span>
                      </div>
                      <div>
                        <p class="text-sm font-semibold text-on-surface">Consulta general</p>
                        <p class="text-xs text-on-surface-variant mt-0.5 tabular-nums">
                          15 oct · 09:00 – 09:30 h
                        </p>
                        <p class="text-xs text-on-surface-variant">Dra. Valentina Morales</p>
                      </div>
                      <button
                        type="button"
                        (click)="bookRequested.emit('srv-1')"
                        class="w-full min-h-[38px] rounded-lg bg-[#003366] hover:bg-[#002244] dark:bg-primary-container text-white dark:text-on-primary text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Reservar nueva cita
                      </button>
                    </div>

                    <div class="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/60 flex items-center gap-3">
                      <mat-icon class="text-[20px] text-warning shrink-0" aria-hidden="true">
                        notifications_active
                      </mat-icon>
                      <div class="min-w-0">
                        <p class="text-xs font-semibold text-on-surface truncate">
                          Refuerzo antirrábica próximo
                        </p>
                        <p class="text-[11px] text-on-surface-variant tabular-nums">
                          Sugerido: 18 oct 2026
                        </p>
                      </div>
                    </div>
                  } @else if (previewTab() === 'appointments') {
                    <p class="text-xs font-semibold text-on-surface-variant px-1">
                      Historial de citas recientes
                    </p>
                    <div class="space-y-2.5">
                      <div class="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/60 space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-semibold text-on-surface">Consulta general</span>
                          <span class="px-2 py-0.5 rounded text-[11px] font-semibold badge-status-confirmed">
                            Confirmada
                          </span>
                        </div>
                        <p class="text-[11px] text-on-surface-variant tabular-nums">
                          Luna · 15 oct · 09:00 h
                        </p>
                        <p class="text-xs font-semibold text-primary tabular-nums">$350 MXN</p>
                      </div>
                      <div class="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/60 space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-semibold text-on-surface">Profilaxis dental</span>
                          <span class="px-2 py-0.5 rounded text-[11px] font-semibold badge-status-pending">
                            Pendiente
                          </span>
                        </div>
                        <p class="text-[11px] text-on-surface-variant tabular-nums">
                          Luna · 22 oct · 10:30 h
                        </p>
                        <p class="text-xs font-semibold text-primary tabular-nums">$900 MXN</p>
                      </div>
                      <div class="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/60 space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-semibold text-on-surface">Vacunación múltiple</span>
                          <span class="px-2 py-0.5 rounded text-[11px] font-semibold badge-status-attended">
                            Atendida
                          </span>
                        </div>
                        <p class="text-[11px] text-on-surface-variant tabular-nums">
                          Luna · 14 mar · 11:00 h
                        </p>
                        <p class="text-xs font-semibold text-primary tabular-nums">$250 MXN</p>
                      </div>
                    </div>
                  } @else {
                    <p class="text-xs font-semibold text-on-surface-variant px-1">
                      Cartilla de vacunación · Luna
                    </p>
                    <div class="space-y-2.5">
                      <div class="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/60 flex items-center justify-between gap-3">
                        <div>
                          <p class="text-xs font-semibold text-on-surface">Séxtuple canina</p>
                          <p class="text-[11px] text-on-surface-variant tabular-nums">
                            Aplicada: 14 mar 2026 · Lote SX-408
                          </p>
                        </div>
                        <span class="px-2 py-0.5 rounded text-[11px] font-semibold badge-status-confirmed shrink-0">
                          Al día
                        </span>
                      </div>
                      <div class="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/60 flex items-center justify-between gap-3">
                        <div>
                          <p class="text-xs font-semibold text-on-surface">Antirrábica anual</p>
                          <p class="text-[11px] text-on-surface-variant tabular-nums">
                            Próxima: 18 oct 2026
                          </p>
                        </div>
                        <span class="px-2 py-0.5 rounded text-[11px] font-semibold badge-status-pending shrink-0">
                          Próxima
                        </span>
                      </div>
                      <div class="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/60 flex items-center justify-between gap-3">
                        <div>
                          <p class="text-xs font-semibold text-on-surface">Desparasitación integral</p>
                          <p class="text-[11px] text-on-surface-variant tabular-nums">
                            Aplicada: 02 ago 2026 · Oral
                          </p>
                        </div>
                        <span class="px-2 py-0.5 rounded text-[11px] font-semibold badge-status-confirmed shrink-0">
                          Vigente
                        </span>
                      </div>
                    </div>
                  }
                </div>

                <!-- Interactive bottom tab bar -->
                <div
                  role="tablist"
                  aria-label="Pantallas de ejemplo de la app móvil"
                  class="grid grid-cols-3 border-t border-outline-variant/60 bg-surface-container-lowest p-1.5"
                >
                  <button
                    type="button"
                    role="tab"
                    [attr.aria-selected]="previewTab() === 'home'"
                    (click)="previewTab.set('home')"
                    class="min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
                    [class.text-secondary]="previewTab() === 'home'"
                    [class.bg-surface-container-low]="previewTab() === 'home'"
                    [class.text-on-surface-variant]="previewTab() !== 'home'"
                  >
                    <mat-icon class="text-[18px]" aria-hidden="true">home</mat-icon>
                    <span>Inicio</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    [attr.aria-selected]="previewTab() === 'appointments'"
                    (click)="previewTab.set('appointments')"
                    class="min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
                    [class.text-secondary]="previewTab() === 'appointments'"
                    [class.bg-surface-container-low]="previewTab() === 'appointments'"
                    [class.text-on-surface-variant]="previewTab() !== 'appointments'"
                  >
                    <mat-icon class="text-[18px]" aria-hidden="true">event_note</mat-icon>
                    <span>Citas</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    [attr.aria-selected]="previewTab() === 'vaccines'"
                    (click)="previewTab.set('vaccines')"
                    class="min-h-[44px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
                    [class.text-secondary]="previewTab() === 'vaccines'"
                    [class.bg-surface-container-low]="previewTab() === 'vaccines'"
                    [class.text-on-surface-variant]="previewTab() !== 'vaccines'"
                  >
                    <mat-icon class="text-[18px]" aria-hidden="true">vaccines</mat-icon>
                    <span>Vacunas</span>
                  </button>
                </div>
              </div>
            </div>
            <p class="text-xs text-on-surface-variant mt-3 text-center w-full max-w-[340px]">
              Explora las pestañas Inicio, Citas y Vacunas para ver la experiencia móvil.
            </p>
          </div>
        </div>
      </div>

      <!-- Accessible download / install dialog -->
      @if (activeGuide(); as guide) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-install-title"
        >
          <button
            type="button"
            tabindex="-1"
            aria-label="Cerrar instrucciones de descarga"
            class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
            (click)="closeInstallModal()"
          ></button>

          <div
            class="relative z-10 w-full max-w-lg rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xl flex flex-col max-h-[90vh]"
          >
            <div class="flex items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant">
              <div class="min-w-0">
                <h3 id="mobile-install-title" class="text-base font-semibold text-on-surface">
                  Descargar app móvil
                </h3>
                <p class="text-xs text-on-surface-variant">
                  {{ clinic.shortName }} · {{ guide.requirement }}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar ventana"
                class="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer shrink-0"
                (click)="closeInstallModal()"
              >
                <mat-icon aria-hidden="true">close</mat-icon>
              </button>
            </div>

            <div class="px-6 py-5 overflow-y-auto space-y-5">
              <!-- Platform tabs -->
              <div
                role="tablist"
                aria-label="Seleccionar plataforma"
                class="grid grid-cols-3 gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant/50"
              >
                @for (item of installGuides; track item.platform) {
                  <button
                    type="button"
                    role="tab"
                    [attr.aria-selected]="activeInstallPlatform() === item.platform"
                    (click)="activeInstallPlatform.set(item.platform)"
                    class="min-h-[38px] px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    [class.bg-surface-container-lowest]="activeInstallPlatform() === item.platform"
                    [class.text-primary]="activeInstallPlatform() === item.platform"
                    [class.shadow-xs]="activeInstallPlatform() === item.platform"
                    [class.text-on-surface-variant]="activeInstallPlatform() !== item.platform"
                  >
                    {{ item.label }}
                  </button>
                }
              </div>

              <p class="text-sm text-on-surface-variant leading-relaxed">
                {{ guide.subtitle }}
              </p>

              <ol class="space-y-3 text-sm text-on-surface">
                @for (step of guide.steps; track step; let idx = $index) {
                  <li class="flex items-start gap-3">
                    <span
                      class="w-6 h-6 rounded-full bg-secondary-fixed text-on-secondary-fixed text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                    >
                      {{ idx + 1 }}
                    </span>
                    <span class="leading-relaxed">{{ step }}</span>
                  </li>
                }
              </ol>

              @if (deferredPrompt()) {
                <button
                  type="button"
                  (click)="triggerNativeInstall()"
                  class="w-full min-h-[44px] rounded-lg bg-[#003366] hover:bg-[#002244] dark:bg-primary-container text-white dark:text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <mat-icon class="text-[20px]" aria-hidden="true">download</mat-icon>
                  <span>Instalar ahora en este dispositivo</span>
                </button>
              }

              <div class="pt-4 border-t border-outline-variant/50 space-y-2.5">
                <p class="text-xs font-semibold text-on-surface">
                  ¿Estás en computadora? Abre el enlace en tu teléfono
                </p>
                <div class="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    (click)="copyAppLink()"
                    class="flex-1 min-h-[42px] px-4 rounded-lg border border-outline-variant hover:bg-surface-container-low text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <mat-icon class="text-[18px] text-secondary" aria-hidden="true">
                      {{ copiedLink() ? 'check' : 'content_copy' }}
                    </mat-icon>
                    <span>{{ copiedLink() ? 'Enlace copiado' : 'Copiar enlace' }}</span>
                  </button>
                  <a
                    [href]="whatsappShareHref()"
                    rel="noopener noreferrer"
                    target="_blank"
                    class="flex-1 min-h-[42px] px-4 rounded-lg bg-[#003366] hover:bg-[#002244] dark:bg-primary-container text-white dark:text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <mat-icon class="text-[18px]" aria-hidden="true">chat</mat-icon>
                    <span>Enviar por WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </section>
  `,
})
export class MobileAppSection {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly bookRequested = output<string | undefined>();

  protected readonly clinic = CLINIC_PUBLIC_INFO;
  protected readonly features = MOBILE_APP_FEATURES;
  protected readonly installGuides = MOBILE_INSTALL_GUIDES;

  protected readonly previewTab = signal<PreviewTab>('home');
  protected readonly activeInstallPlatform = signal<MobileInstallPlatform | null>(null);
  protected readonly copiedLink = signal(false);
  protected readonly deferredPrompt = signal<BeforeInstallPromptEvent | null>(null);

  protected readonly activeGuide = computed(() => {
    const selected = this.activeInstallPlatform();
    if (!selected) return null;
    return this.installGuides.find((g) => g.platform === selected) ?? null;
  });

  protected readonly whatsappShareHref = computed(() => {
    const url = this.getAppShareUrl();
    const message = `Descarga y abre el portal móvil de ${this.clinic.brandName}: ${url}`;
    return `https://wa.me/?text=${encodeURIComponent(message)}`;
  });

  private copyTimer: ReturnType<typeof setTimeout> | null = null;

  protected openInstallModal(platform: MobileInstallPlatform): void {
    this.copiedLink.set(false);
    this.activeInstallPlatform.set(platform);
  }

  protected closeInstallModal(): void {
    this.activeInstallPlatform.set(null);
  }

  protected onEscape(): void {
    if (this.activeInstallPlatform()) {
      this.closeInstallModal();
    }
  }

  protected onBeforeInstallPrompt(event: Event): void {
    event.preventDefault();
    this.deferredPrompt.set(event as BeforeInstallPromptEvent);
  }

  protected async triggerNativeInstall(): Promise<void> {
    const promptEvent = this.deferredPrompt();
    if (!promptEvent) return;
    await promptEvent.prompt();
    const result = await promptEvent.userChoice;
    if (result.outcome === 'accepted') {
      this.deferredPrompt.set(null);
      this.closeInstallModal();
    }
  }

  protected async copyAppLink(): Promise<void> {
    if (!this.isBrowser) return;
    const url = this.getAppShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      this.copiedLink.set(true);
      if (this.copyTimer) clearTimeout(this.copyTimer);
      this.copyTimer = setTimeout(() => this.copiedLink.set(false), 2600);
    } catch {
      this.copiedLink.set(false);
    }
  }

  private getAppShareUrl(): string {
    if (!this.isBrowser) return 'https://plenumsoftvet.mx';
    return `${window.location.origin}/auth/login`;
  }
}
