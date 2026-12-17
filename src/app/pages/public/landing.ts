import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {PrivacyModal} from '../../components/privacy-modal';
import {MobileAppSection} from './components/mobile-app-section';
import {PublicFooter} from './components/public-footer';
import {TermsModal} from './components/terms-modal';
import {
  CLINICAL_PROOF_METRICS,
  CLINIC_PUBLIC_INFO,
  HERO_IMAGE_URL,
  PUBLIC_BENEFITS,
  PUBLIC_FAQS,
  PUBLIC_SERVICES,
  PUBLIC_SERVICE_CATEGORIES,
  type PublicServiceCategory,
} from './public-content';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, MatIconModule, MobileAppSection, PublicFooter, PrivacyModal, TermsModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div
      class="bg-background text-on-surface antialiased min-h-screen flex flex-col selection:bg-secondary-fixed selection:text-on-secondary-fixed transition-colors duration-150"
    >
      <a
        href="#main-content"
        class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#003366] focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Saltar al contenido principal
      </a>

      <!-- Sticky 3-zone top navigation bar -->
      <header
        class="sticky top-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/60"
      >
        <div
          class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-20 flex items-center justify-between gap-6 lg:gap-8"
        >
          <!-- Zone 1: Brand wordmark (single line) -->
          <a
            routerLink="/"
            class="inline-flex items-center gap-2.5 min-w-0 shrink-0 rounded-lg group"
          >
            <span
              class="w-9 h-9 rounded-lg bg-[#003366] dark:bg-primary-container text-white dark:text-on-primary flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
            >
              <mat-icon class="text-[22px]" aria-hidden="true">pets</mat-icon>
            </span>
            <span
              class="text-sm sm:text-base font-semibold text-primary tracking-tight whitespace-nowrap truncate max-w-[200px] sm:max-w-none"
            >
              {{ clinic.brandName }}
            </span>
          </a>

          <!-- Zone 2: Concise single-line navigation links -->
          <nav
            aria-label="Navegación principal"
            class="hidden lg:flex items-center gap-6 text-sm font-medium text-on-surface-variant"
          >
            <a
              href="#servicios"
              class="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Servicios
            </a>
            <a
              href="#beneficios"
              class="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Beneficios
            </a>
            <a
              href="#app-movil"
              class="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              App móvil
            </a>
            <a
              href="#preguntas"
              class="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Preguntas
            </a>
            <a
              [routerLink]="store.isAuthenticated() ? '/inicio' : '/auth/login'"
              class="hover:text-primary hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {{ store.isAuthenticated() ? 'Mi portal' : 'Iniciar sesión' }}
            </a>
          </nav>

          <!-- Zone 3: Single primary action (plus mobile menu button) -->
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              (click)="onBookAppointment()"
              class="hidden sm:inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-lg bg-[#003366] hover:bg-[#002244] dark:bg-primary-container dark:hover:bg-primary text-white dark:text-on-primary text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[18px]" aria-hidden="true">calendar_add_on</mat-icon>
              <span>Reservar cita</span>
            </button>

            <button
              type="button"
              class="lg:hidden w-11 h-11 rounded-lg border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-controls="public-mobile-nav"
              [attr.aria-label]="mobileMenuOpen() ? 'Cerrar menú' : 'Abrir menú de navegación'"
              (click)="mobileMenuOpen.set(!mobileMenuOpen())"
            >
              <mat-icon aria-hidden="true">{{ mobileMenuOpen() ? 'close' : 'menu' }}</mat-icon>
            </button>
          </div>
        </div>

        <!-- Mobile navigation panel -->
        @if (mobileMenuOpen()) {
          <nav
            id="public-mobile-nav"
            aria-label="Navegación móvil"
            class="lg:hidden border-t border-outline-variant/60 bg-surface-container-lowest px-4 py-4 space-y-1"
          >
            <a
              href="#servicios"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container-low"
            >
              Servicios
            </a>
            <a
              href="#beneficios"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container-low"
            >
              Beneficios
            </a>
            <a
              href="#app-movil"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container-low"
            >
              App móvil
            </a>
            <a
              href="#preguntas"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container-low"
            >
              Preguntas frecuentes
            </a>
            <a
              [routerLink]="store.isAuthenticated() ? '/inicio' : '/auth/login'"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium text-on-surface hover:bg-surface-container-low"
            >
              {{ store.isAuthenticated() ? 'Mi portal' : 'Iniciar sesión' }}
            </a>
            <div class="pt-3 mt-2 border-t border-outline-variant/40 flex flex-col gap-2">
              <button
                type="button"
                (click)="onBookAppointment()"
                class="w-full min-h-[44px] px-4 rounded-lg bg-[#003366] hover:bg-[#002244] dark:bg-primary-container text-white dark:text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <mat-icon class="text-[18px]" aria-hidden="true">calendar_add_on</mat-icon>
                <span>Reservar cita en línea</span>
              </button>
              <button
                type="button"
                (click)="store.toggleTheme()"
                [attr.aria-pressed]="store.isDarkMode()"
                class="w-full min-h-[44px] px-4 rounded-lg border border-outline-variant text-on-surface-variant text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <mat-icon class="text-[18px]" aria-hidden="true">
                  {{ store.isDarkMode() ? 'light_mode' : 'dark_mode' }}
                </mat-icon>
                <span>{{ store.isDarkMode() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro' }}</span>
              </button>
            </div>
          </nav>
        }
      </header>

      <main id="main-content" class="flex-1">
        <!-- Hero section -->
        <section
          aria-labelledby="hero-heading"
          class="py-12 sm:py-16 lg:py-24 border-b border-outline-variant/50 bg-background"
        >
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <!-- Copy column -->
              <div class="lg:col-span-6 xl:col-span-7 flex flex-col justify-center space-y-6">
                <p class="text-sm font-semibold text-secondary">
                  {{ clinic.city }} · Atención médica veterinaria
                </p>

                <h1
                  id="hero-heading"
                  class="text-[clamp(2.25rem,4vw,3.5rem)] leading-[1.1] font-bold text-primary tracking-tight text-balance"
                >
                  Cuidamos a tu mascota como si fuera nuestra
                </h1>

                <p class="text-base sm:text-lg text-on-surface-variant leading-relaxed max-w-xl">
                  Consulta general, vacunación, estética y profilaxis dental en Mérida, Yucatán. Un
                  equipo certificado y tecnología clínica para su bienestar integral.
                </p>

                <!-- CTA actions -->
                <div class="flex flex-wrap items-center gap-3.5 pt-1">
                  <button
                    type="button"
                    (click)="onBookAppointment()"
                    class="min-h-[48px] px-6 py-3 rounded-lg bg-[#003366] hover:bg-[#002244] dark:bg-primary-container dark:hover:bg-primary text-white dark:text-on-primary text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <mat-icon class="text-[20px]" aria-hidden="true">event</mat-icon>
                    <span>Reservar cita en línea</span>
                  </button>
                  <a
                    href="#servicios"
                    class="min-h-[48px] px-6 py-3 rounded-lg border border-outline-variant hover:border-primary text-primary bg-surface-container-lowest hover:bg-surface-container-low text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <mat-icon class="text-[20px]" aria-hidden="true">medical_services</mat-icon>
                    <span>Ver servicios</span>
                  </a>
                </div>

                <!-- Trust strip -->
                <dl
                  class="pt-6 border-t border-outline-variant/50 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6"
                >
                  <div class="flex items-start gap-2.5">
                    <mat-icon class="text-[20px] text-secondary shrink-0 mt-0.5" aria-hidden="true">
                      schedule
                    </mat-icon>
                    <div>
                      <dt class="text-xs font-semibold text-primary">Citas puntuales</dt>
                      <dd class="text-xs text-on-surface-variant mt-0.5">Sin tiempos de espera</dd>
                    </div>
                  </div>
                  <div class="flex items-start gap-2.5">
                    <mat-icon class="text-[20px] text-secondary shrink-0 mt-0.5" aria-hidden="true">
                      health_and_safety
                    </mat-icon>
                    <div>
                      <dt class="text-xs font-semibold text-primary">Protocolos seguros</dt>
                      <dd class="text-xs text-on-surface-variant mt-0.5">
                        Esterilización hospitalaria
                      </dd>
                    </div>
                  </div>
                  <div class="flex items-start gap-2.5">
                    <mat-icon class="text-[20px] text-secondary shrink-0 mt-0.5" aria-hidden="true">
                      location_on
                    </mat-icon>
                    <div>
                      <dt class="text-xs font-semibold text-primary">{{ clinic.city }}</dt>
                      <dd class="text-xs text-on-surface-variant mt-0.5">
                        Fácil acceso y estacionamiento
                      </dd>
                    </div>
                  </div>
                </dl>
              </div>

              <!-- Media column -->
              <div class="lg:col-span-6 xl:col-span-5 flex flex-col">
                <figure
                  class="flex-1 flex flex-col rounded-xl overflow-hidden border border-outline-variant/70 bg-surface-container-lowest card-elevation"
                >
                  <div class="relative flex-1 min-h-[260px] sm:min-h-[340px] lg:min-h-0 bg-surface-container">
                    @if (!heroImageFailed()) {
                      <img
                        [src]="heroImageUrl"
                        alt="Perro golden retriever y gato blanco descansando tranquilos sobre una mesa de exploración en la clínica veterinaria mientras una médica veterinaria revisa expedientes"
                        class="w-full h-full object-cover object-center lg:absolute lg:inset-0"
                        width="1376"
                        height="768"
                        fetchpriority="high"
                        decoding="async"
                        referrerpolicy="no-referrer"
                        (error)="heroImageFailed.set(true)"
                      />
                    } @else {
                      <div
                        class="w-full h-full min-h-[260px] flex flex-col items-center justify-center gap-3 p-8 text-center bg-surface-container-low"
                      >
                        <mat-icon class="text-[48px] text-secondary" aria-hidden="true">
                          local_hospital
                        </mat-icon>
                        <p class="text-sm font-semibold text-primary">{{ clinic.brandName }}</p>
                      </div>
                    }
                  </div>
                  <figcaption
                    class="px-5 py-4 border-t border-outline-variant/50 flex items-center justify-between gap-4 bg-surface-container-lowest"
                  >
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-on-surface truncate">
                        Atención preventiva y urgencias
                      </p>
                      <p class="text-xs text-on-surface-variant truncate">
                        Médicos veterinarios titulados
                      </p>
                    </div>
                    <span class="text-xs font-semibold text-secondary whitespace-nowrap shrink-0 tabular-nums">
                      {{ clinic.scheduleShort }}
                    </span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </div>
        </section>

        <!-- Services section -->
        <section
          id="servicios"
          aria-labelledby="services-heading"
          class="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
        >
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10 lg:mb-12">
            <div class="max-w-2xl space-y-2">
              <h2
                id="services-heading"
                class="text-2xl sm:text-3xl font-bold text-primary tracking-tight"
              >
                Nuestros servicios principales
              </h2>
              <p class="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                Tarifas transparentes, atención de primer nivel y diagnósticos precisos para
                cuidar la salud de tus animales de compañía.
              </p>
            </div>

            <!-- Interactive category filter -->
            <div
              role="group"
              aria-label="Filtrar servicios por categoría"
              class="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-surface-container-low border border-outline-variant/50 self-start lg:self-auto"
            >
              @for (category of serviceCategories; track category) {
                <button
                  type="button"
                  [attr.aria-pressed]="selectedCategory() === category"
                  (click)="selectedCategory.set(category)"
                  class="min-h-[36px] px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  [class.bg-surface-container-lowest]="selectedCategory() === category"
                  [class.text-primary]="selectedCategory() === category"
                  [class.shadow-xs]="selectedCategory() === category"
                  [class.text-on-surface-variant]="selectedCategory() !== category"
                >
                  {{ category }}
                </button>
              }
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            @for (service of filteredServices(); track service.id) {
              <article
                class="bg-surface-container-lowest border border-outline-variant/70 rounded-xl p-6 flex flex-col justify-between hover:border-secondary transition-colors duration-150"
              >
                <div class="space-y-4">
                  <div class="flex items-center justify-between gap-3">
                    <span
                      class="w-11 h-11 rounded-lg bg-surface-container text-primary flex items-center justify-center shrink-0"
                    >
                      <mat-icon class="text-[24px]" aria-hidden="true">{{ service.icon }}</mat-icon>
                    </span>
                    <span class="text-xs font-mono text-on-surface-variant tabular-nums">
                      {{ service.code }}
                    </span>
                  </div>

                  <div>
                    <p class="text-xs text-on-surface-variant mb-1">
                      {{ service.category }} · {{ service.durationLabel }}
                    </p>
                    <h3 class="text-base font-semibold text-primary">{{ service.name }}</h3>
                    <p class="text-sm text-on-surface-variant mt-1.5 leading-relaxed">
                      {{ service.description }}
                    </p>
                  </div>
                </div>

                <div
                  class="pt-5 mt-6 border-t border-outline-variant/40 flex items-center justify-between gap-3"
                >
                  <p class="text-xl font-bold text-primary tabular-nums">
                    \${{ service.priceMxn }}
                    <span class="text-xs font-semibold text-on-surface-variant">MXN</span>
                  </p>
                  <button
                    type="button"
                    (click)="onBookAppointment(service.bookingServiceId)"
                    class="min-h-[40px] px-3 rounded-lg text-secondary hover:text-primary hover:bg-surface-container-low text-sm font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap group"
                  >
                    <span>Agendar</span>
                    <mat-icon
                      class="text-[18px] transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    >
                      chevron_right
                    </mat-icon>
                  </button>
                </div>
              </article>
            }
          </div>
        </section>

        <!-- Benefits & proof section -->
        <section
          id="beneficios"
          aria-labelledby="benefits-heading"
          class="py-16 lg:py-24 bg-surface-container-low border-y border-outline-variant/50"
        >
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <div class="max-w-2xl space-y-2">
              <p class="text-sm font-semibold text-secondary">Innovación y compromiso</p>
              <h2
                id="benefits-heading"
                class="text-2xl sm:text-3xl font-bold text-primary tracking-tight"
              >
                ¿Por qué elegirnos?
              </h2>
              <p class="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                Diseñamos una experiencia digital y presencial ágil para que el seguimiento médico
                de tu mascota sea claro, oportuno y sin contratiempos.
              </p>
            </div>

            <!-- Asymmetric bento layout -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              @for (benefit of benefits; track benefit.code) {
                @if (benefit.featured) {
                  <article
                    class="lg:col-span-5 lg:row-span-2 bg-[#003366] dark:bg-[#0b1f3a] text-white rounded-xl p-8 flex flex-col justify-between gap-8 border border-[#002855] dark:border-outline-variant/60"
                  >
                    <div class="space-y-5">
                      <div class="flex items-center justify-between gap-3">
                        <span
                          class="w-12 h-12 rounded-lg bg-white/15 text-white flex items-center justify-center shrink-0"
                        >
                          <mat-icon class="text-[26px]" aria-hidden="true">{{ benefit.icon }}</mat-icon>
                        </span>
                        <span class="text-xs font-mono text-white/75 tabular-nums">
                          {{ benefit.code }}
                        </span>
                      </div>
                      <h3 class="text-xl font-semibold tracking-tight">{{ benefit.title }}</h3>
                      <p class="text-sm sm:text-base text-white/85 leading-relaxed">
                        {{ benefit.description }}
                      </p>
                    </div>
                    <p
                      class="pt-4 border-t border-white/15 text-xs font-semibold text-white/90 inline-flex items-center gap-2"
                    >
                      <mat-icon class="text-[16px]" aria-hidden="true">lock</mat-icon>
                      <span>{{ benefit.detailLabel }}</span>
                    </p>
                  </article>
                } @else {
                  <article
                    class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-7 border border-outline-variant/70 flex flex-col sm:flex-row sm:items-start gap-5 justify-between"
                  >
                    <span
                      class="w-12 h-12 rounded-lg bg-surface-container text-primary flex items-center justify-center shrink-0"
                    >
                      <mat-icon class="text-[26px]" aria-hidden="true">{{ benefit.icon }}</mat-icon>
                    </span>
                    <div class="flex-1 space-y-2">
                      <div class="flex items-center justify-between gap-3">
                        <h3 class="text-lg font-semibold text-primary">{{ benefit.title }}</h3>
                        <span class="text-xs font-mono text-on-surface-variant tabular-nums">
                          {{ benefit.code }}
                        </span>
                      </div>
                      <p class="text-sm text-on-surface-variant leading-relaxed">
                        {{ benefit.description }}
                      </p>
                      <p class="pt-3 text-xs font-semibold text-secondary">
                        {{ benefit.detailLabel }}
                      </p>
                    </div>
                  </article>
                }
              }
            </div>

            <!-- Adjacent capability proof metrics -->
            <dl
              class="grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-outline-variant/50"
            >
              @for (metric of proofMetrics; track metric.label) {
                <div class="space-y-1">
                  <dt class="text-sm font-semibold text-on-surface">{{ metric.label }}</dt>
                  <dd class="text-2xl sm:text-3xl font-bold text-primary tabular-nums tracking-tight">
                    {{ metric.value }}
                  </dd>
                  <dd class="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    {{ metric.context }}
                  </dd>
                </div>
              }
            </dl>
          </div>
        </section>

        <!-- Downloadable mobile app section -->
        <app-mobile-app-section (bookRequested)="onBookAppointment($event)" />

        <!-- FAQ section -->
        <section
          id="preguntas"
          aria-labelledby="faq-heading"
          class="py-16 lg:py-20 bg-surface-container-low border-t border-outline-variant/50"
        >
          <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div class="mb-10 space-y-2">
              <h2
                id="faq-heading"
                class="text-2xl sm:text-3xl font-bold text-primary tracking-tight"
              >
                Preguntas frecuentes
              </h2>
              <p class="text-sm sm:text-base text-on-surface-variant">
                Respuestas claras sobre citas, urgencias, pagos y el uso de la plataforma móvil.
              </p>
            </div>

            <div class="divide-y divide-outline-variant/60 border-y border-outline-variant/60">
              @for (item of faqs; track item.id) {
                @let isOpen = openFaqId() === item.id;
                <div>
                  <h3>
                    <button
                      type="button"
                      [attr.aria-expanded]="isOpen"
                      [attr.aria-controls]="'panel-' + item.id"
                      [id]="'trigger-' + item.id"
                      (click)="toggleFaq(item.id)"
                      class="w-full py-5 text-left flex items-center justify-between gap-4 text-base font-semibold text-on-surface hover:text-primary transition-colors cursor-pointer"
                    >
                      <span>{{ item.question }}</span>
                      <mat-icon
                        class="text-[22px] text-secondary shrink-0 transition-transform duration-150"
                        [class.rotate-180]="isOpen"
                        aria-hidden="true"
                      >
                        expand_more
                      </mat-icon>
                    </button>
                  </h3>
                  @if (isOpen) {
                    <div
                      [id]="'panel-' + item.id"
                      role="region"
                      [attr.aria-labelledby]="'trigger-' + item.id"
                      class="pb-5 pr-8 text-sm sm:text-base text-on-surface-variant leading-relaxed"
                    >
                      {{ item.answer }}
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </section>

        <!-- Quick contact CTA strip -->
        <section id="contacto" aria-labelledby="contact-cta-heading" class="py-12 lg:py-16 bg-background">
          <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div
              class="rounded-xl bg-[#003366] dark:bg-[#0b1f3a] text-white p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 border border-[#002855] dark:border-outline-variant/60"
            >
              <div class="space-y-1.5 text-center md:text-left max-w-2xl">
                <h2 id="contact-cta-heading" class="text-xl sm:text-2xl font-semibold tracking-tight">
                  ¿Tienes alguna duda sobre la salud de tu mascota?
                </h2>
                <p class="text-sm sm:text-base text-white/85">
                  Nuestro equipo veterinario está disponible para asesorarte de manera personalizada.
                </p>
              </div>
              <div class="flex flex-wrap items-center justify-center gap-3 shrink-0">
                <a
                  [href]="clinic.whatsappHref"
                  rel="noopener noreferrer"
                  target="_blank"
                  class="min-h-[46px] px-5 py-2.5 rounded-lg bg-white hover:bg-slate-100 text-[#003366] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <mat-icon class="text-[20px]" aria-hidden="true">chat</mat-icon>
                  <span>Escríbenos por WhatsApp</span>
                </a>
                <a
                  [href]="clinic.phoneHref"
                  class="min-h-[46px] px-4 py-2.5 rounded-lg border border-white/35 hover:bg-white/10 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <mat-icon class="text-[20px]" aria-hidden="true">call</mat-icon>
                  <span>Llamar ahora</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <app-public-footer
        [isAuthenticated]="store.isAuthenticated()"
        [isDarkMode]="store.isDarkMode()"
        (openPrivacy)="store.openPrivacyModal()"
        (openTerms)="termsModalOpen.set(true)"
        (toggleTheme)="store.toggleTheme()"
      />

      <app-privacy-modal />
      <app-terms-modal [open]="termsModalOpen()" (closed)="termsModalOpen.set(false)" />
    </div>
  `,
})
export class LandingPage {
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  protected readonly clinic = CLINIC_PUBLIC_INFO;
  protected readonly heroImageUrl = HERO_IMAGE_URL;
  protected readonly serviceCategories = PUBLIC_SERVICE_CATEGORIES;
  protected readonly services = PUBLIC_SERVICES;
  protected readonly benefits = PUBLIC_BENEFITS;
  protected readonly proofMetrics = CLINICAL_PROOF_METRICS;
  protected readonly faqs = PUBLIC_FAQS;

  protected readonly selectedCategory = signal<PublicServiceCategory>('Todos');
  protected readonly mobileMenuOpen = signal(false);
  protected readonly termsModalOpen = signal(false);
  protected readonly heroImageFailed = signal(false);
  protected readonly openFaqId = signal<string | null>(PUBLIC_FAQS[0]?.id ?? null);

  protected readonly filteredServices = computed(() => {
    const category = this.selectedCategory();
    if (category === 'Todos') return this.services;
    return this.services.filter((s) => s.category === category);
  });

  protected onBookAppointment(serviceId?: string): void {
    this.mobileMenuOpen.set(false);
    if (this.store.isAuthenticated()) {
      void this.router.navigate(['/reservar-cita'], {
        queryParams: serviceId ? {service: serviceId} : undefined,
      });
      return;
    }
    void this.router.navigate(['/auth/login'], {
      queryParams: serviceId
        ? {redirect: '/reservar-cita', service: serviceId}
        : {redirect: '/reservar-cita'},
    });
  }

  protected toggleFaq(id: string): void {
    this.openFaqId.update((current) => (current === id ? null : id));
  }

  protected onEscape(): void {
    if (this.mobileMenuOpen()) {
      this.mobileMenuOpen.set(false);
    }
  }
}
