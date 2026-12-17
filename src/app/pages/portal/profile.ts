import {ChangeDetectionStrategy, Component, effect, inject, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {
  mexicanRfcValidator,
  personNameValidator,
  postalCodeMxValidator,
  sanitizeDigitsInput,
  sanitizeEmailInput,
  sanitizeLettersInput,
  sanitizeNoSpacesInput,
  sanitizeRfcInput,
  strictEmailValidator,
  strongPasswordValidator,
} from '../../utils/validators';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- Page Header -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-on-surface">Mi perfil</h1>
        <p class="text-sm text-on-surface-variant mt-1">
          Administra tus datos personales, seguridad de acceso y consentimiento de privacidad.
        </p>
      </div>

      <div class="space-y-8">
        <!-- Section 1: Datos del responsable -->
        <section
          aria-labelledby="section-responsable"
          class="bg-surface-container-lowest rounded-xl p-6 card-elevation"
        >
          <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h2 id="section-responsable" class="text-xl font-semibold text-on-surface">
                Datos del responsable
              </h2>
              <p class="text-sm text-on-surface-variant mt-1">
                Información de contacto utilizada para recordatorios de citas y facturación.
              </p>
            </div>
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-low text-xs font-semibold text-on-surface-variant"
            >
              <mat-icon class="text-[16px]">verified_user</mat-icon>
              <span>Titular verificado</span>
            </span>
          </div>

          <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="space-y-6" novalidate>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="nombreCompleto">
                  Nombre completo <span class="text-danger">*</span>
                </label>
                <input
                  id="nombreCompleto"
                  type="text"
                  maxlength="80"
                  formControlName="fullName"
                  (input)="onNameInput($event)"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isProfileFieldInvalid('fullName')"
                  [class.border-outline]="!isProfileFieldInvalid('fullName')"
                />
                @if (isProfileFieldInvalid('fullName')) {
                  <p class="text-xs text-danger mt-1">
                    Ingresa solo letras y espacios (3 a 80 caracteres).
                  </p>
                }
              </div>

              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="telefono">
                  Teléfono (10 dígitos) <span class="text-danger">*</span>
                </label>
                <input
                  id="telefono"
                  type="tel"
                  inputmode="numeric"
                  maxlength="10"
                  formControlName="phone"
                  (input)="sanitizePhone($event)"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isProfileFieldInvalid('phone')"
                  [class.border-outline]="!isProfileFieldInvalid('phone')"
                />
                @if (isProfileFieldInvalid('phone')) {
                  <p class="text-xs text-danger mt-1">
                    El teléfono debe contener exactamente 10 dígitos numéricos.
                  </p>
                }
              </div>

              <div>
                <label
                  class="block text-sm font-semibold text-on-surface mb-2"
                  for="correoElectronico"
                >
                  Correo electrónico <span class="text-danger">*</span>
                </label>
                <input
                  id="correoElectronico"
                  type="email"
                  maxlength="120"
                  formControlName="email"
                  (input)="onEmailInput($event)"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isProfileFieldInvalid('email')"
                  [class.border-outline]="!isProfileFieldInvalid('email')"
                />
                @if (isProfileFieldInvalid('email')) {
                  <p class="text-xs text-danger mt-1">
                    El correo electrónico debe incluir &#64; y un dominio válido (sin espacios).
                  </p>
                }
              </div>

              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="direccion">
                  Dirección <span class="text-danger">*</span>
                </label>
                <input
                  id="direccion"
                  type="text"
                  maxlength="160"
                  formControlName="address"
                  (input)="onAddressInput($event)"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isProfileFieldInvalid('address')"
                  [class.border-outline]="!isProfileFieldInvalid('address')"
                />
                @if (isProfileFieldInvalid('address')) {
                  <p class="text-xs text-danger mt-1">
                    Ingresa una dirección válida (entre 10 y 160 caracteres).
                  </p>
                }
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-2">
              @if (profileFeedback()) {
                <p
                  role="status"
                  class="text-xs font-medium"
                  [class.text-success]="!profileError()"
                  [class.text-danger]="profileError()"
                >
                  {{ profileFeedback() }}
                </p>
              }
              <div class="ml-auto">
                <button
                  type="submit"
                  [disabled]="profileSaving()"
                  class="h-10 px-6 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all duration-150 cursor-pointer disabled:opacity-60"
                >
                  {{ profileSaving() ? 'Guardando...' : 'Guardar cambios' }}
                </button>
              </div>
            </div>
          </form>
        </section>

        <!-- Section 1B: Datos Fiscales SAT (CFDI 4.0) -->
        <section
          aria-labelledby="section-fiscal"
          class="bg-surface-container-lowest rounded-xl p-6 card-elevation"
        >
          <div class="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div>
              <h2 id="section-fiscal" class="text-xl font-semibold text-on-surface">
                Datos fiscales SAT · CFDI 4.0
              </h2>
              <p class="text-sm text-on-surface-variant mt-1">
                Configura tu RFC, régimen y código postal para timbrar facturas electrónicas (XML/PDF).
              </p>
            </div>
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary-fixed text-on-secondary-fixed-variant text-xs font-semibold"
            >
              <mat-icon class="text-[16px]">receipt_long</mat-icon>
              <span>Facturación MX</span>
            </span>
          </div>

          <form [formGroup]="fiscalForm" (ngSubmit)="saveFiscalProfile()" class="space-y-6" novalidate>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="fiscalRfc">
                  RFC Receptor <span class="text-danger">*</span>
                </label>
                <input
                  id="fiscalRfc"
                  type="text"
                  maxlength="13"
                  formControlName="rfc"
                  (input)="onRfcInput($event)"
                  placeholder="XAXX010101000"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm font-mono uppercase text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isFiscalFieldInvalid('rfc')"
                  [class.border-outline]="!isFiscalFieldInvalid('rfc')"
                />
                @if (isFiscalFieldInvalid('rfc')) {
                  <p class="text-xs text-danger mt-1">
                    RFC inválido ante el SAT (12 o 13 caracteres).
                  </p>
                }
              </div>

              <div class="md:col-span-2">
                <label class="block text-sm font-semibold text-on-surface mb-2" for="fiscalRazon">
                  Nombre o Razón Social (sin régimen societario) <span class="text-danger">*</span>
                </label>
                <input
                  id="fiscalRazon"
                  type="text"
                  maxlength="120"
                  formControlName="razonSocial"
                  (input)="onRazonSocialInput($event)"
                  placeholder="MARIANA GONZALEZ ORTEGA"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm uppercase text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isFiscalFieldInvalid('razonSocial')"
                  [class.border-outline]="!isFiscalFieldInvalid('razonSocial')"
                />
                @if (isFiscalFieldInvalid('razonSocial')) {
                  <p class="text-xs text-danger mt-1">
                    Ingresa la razón social fiscal (3 a 120 caracteres).
                  </p>
                }
              </div>

              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="fiscalCp">
                  Código Postal fiscal <span class="text-danger">*</span>
                </label>
                <input
                  id="fiscalCp"
                  type="text"
                  inputmode="numeric"
                  maxlength="5"
                  formControlName="codigoPostal"
                  (input)="sanitizeFiscalCp($event)"
                  placeholder="06700"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm font-mono text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isFiscalFieldInvalid('codigoPostal')"
                  [class.border-outline]="!isFiscalFieldInvalid('codigoPostal')"
                />
                @if (isFiscalFieldInvalid('codigoPostal')) {
                  <p class="text-xs text-danger mt-1">Código postal de 5 dígitos.</p>
                }
              </div>

              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="fiscalRegimen">
                  Régimen Fiscal <span class="text-danger">*</span>
                </label>
                <select
                  id="fiscalRegimen"
                  formControlName="regimenFiscal"
                  class="w-full h-10 px-3 rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="616">616 · Sin obligaciones fiscales</option>
                  <option value="605">605 · Sueldos y Salarios</option>
                  <option value="612">612 · Personas Físicas Act. Empresarial</option>
                  <option value="626">626 · Régimen Simplificado de Confianza</option>
                  <option value="601">601 · General de Ley Personas Morales</option>
                  <option value="606">606 · Arrendamiento</option>
                  <option value="621">621 · Incorporación Fiscal</option>
                  <option value="625">625 · Plataformas Tecnológicas</option>
                </select>
              </div>

              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="fiscalUso">
                  Uso de CFDI <span class="text-danger">*</span>
                </label>
                <select
                  id="fiscalUso"
                  formControlName="usoCfdi"
                  class="w-full h-10 px-3 rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="G03">G03 · Gastos en general</option>
                  <option value="D01">D01 · Honorarios médicos y gastos hospitalarios</option>
                  <option value="S01">S01 · Sin efectos fiscales</option>
                  <option value="CP01">CP01 · Pagos</option>
                </select>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-2">
              @if (fiscalFeedback()) {
                <p
                  role="status"
                  class="text-xs font-medium"
                  [class.text-success]="!fiscalError()"
                  [class.text-danger]="fiscalError()"
                >
                  {{ fiscalFeedback() }}
                </p>
              }
              <div class="ml-auto">
                <button
                  type="submit"
                  [disabled]="fiscalSaving()"
                  class="h-10 px-6 rounded-lg bg-secondary text-on-secondary text-sm font-semibold hover:bg-primary transition-all duration-150 cursor-pointer disabled:opacity-60"
                >
                  {{ fiscalSaving() ? 'Guardando datos fiscales...' : 'Guardar datos fiscales' }}
                </button>
              </div>
            </div>
          </form>
        </section>

        <!-- Section 2 & 3: Seguridad + Privacidad -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Seguridad -->
          <section
            aria-labelledby="section-seguridad"
            class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 card-elevation"
          >
            <div class="mb-6">
              <h2 id="section-seguridad" class="text-xl font-semibold text-on-surface">
                Seguridad
              </h2>
              <p class="text-sm text-on-surface-variant mt-1">
                Actualiza tu contraseña periódicamente para proteger el acceso a tu cuenta.
              </p>
            </div>

            <form [formGroup]="passwordForm" (ngSubmit)="updatePassword()" class="space-y-4" novalidate>
              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="currentPassword">
                  Contraseña actual <span class="text-danger">*</span>
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  maxlength="64"
                  formControlName="currentPassword"
                  (input)="onPasswordInput($event, 'currentPassword')"
                  placeholder="Ingresa tu contraseña actual"
                  class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                  [class.border-danger]="isPasswordFieldInvalid('currentPassword')"
                  [class.border-outline]="!isPasswordFieldInvalid('currentPassword')"
                />
                @if (isPasswordFieldInvalid('currentPassword')) {
                  <p class="text-xs text-danger mt-1">Ingresa tu contraseña actual sin espacios.</p>
                }
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-semibold text-on-surface mb-2" for="newPassword">
                    Nueva contraseña <span class="text-danger">*</span>
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    maxlength="64"
                    formControlName="newPassword"
                    (input)="onPasswordInput($event, 'newPassword')"
                    placeholder="Mín. 8 chars (A-Z, a-z, 0-9)"
                    class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                    [class.border-danger]="isPasswordFieldInvalid('newPassword')"
                    [class.border-outline]="!isPasswordFieldInvalid('newPassword')"
                  />
                  @if (isPasswordFieldInvalid('newPassword')) {
                    <p class="text-xs text-danger mt-1">
                      Mínimo 8 caracteres sin espacios con mayúscula, minúscula y número.
                    </p>
                  }
                </div>
                <div>
                  <label class="block text-sm font-semibold text-on-surface mb-2" for="confirmPassword">
                    Confirmar nueva contraseña <span class="text-danger">*</span>
                  </label>
                  <input
                    id="confirmPassword"
                    type="password"
                    maxlength="64"
                    formControlName="confirmPassword"
                    (input)="onPasswordInput($event, 'confirmPassword')"
                    placeholder="Repite la nueva contraseña"
                    class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                    [class.border-danger]="isPasswordFieldInvalid('confirmPassword') || passwordsMismatch()"
                    [class.border-outline]="!isPasswordFieldInvalid('confirmPassword') && !passwordsMismatch()"
                  />
                  @if (passwordsMismatch()) {
                    <p class="text-xs text-danger mt-1">Las contraseñas nuevas no coinciden.</p>
                  }
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-4 pt-2">
                @if (passwordFeedback()) {
                  <p
                    role="status"
                    class="text-xs font-medium"
                    [class.text-success]="!passwordError()"
                    [class.text-danger]="passwordError()"
                  >
                    {{ passwordFeedback() }}
                  </p>
                }
                <div class="ml-auto">
                  <button
                    type="submit"
                    [disabled]="passwordSubmitting()"
                    class="h-10 px-5 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container transition-all duration-150 cursor-pointer disabled:opacity-60"
                  >
                    {{ passwordSubmitting() ? 'Actualizando...' : 'Actualizar contraseña' }}
                  </button>
                </div>
              </div>
            </form>
          </section>

          <!-- Privacidad -->
          <section
            aria-labelledby="section-privacidad"
            class="lg:col-span-5 bg-surface-container-lowest rounded-xl p-6 card-elevation flex flex-col justify-between"
          >
            <div>
              <h2 id="section-privacidad" class="text-xl font-semibold text-on-surface">
                Privacidad
              </h2>
              <p class="text-sm text-on-surface-variant mt-1">
                Registro de consentimiento sobre el tratamiento de tus datos personales.
              </p>

              <dl class="mt-6 space-y-4">
                <div class="p-4 rounded-lg bg-surface-container-low">
                  <dt class="text-xs font-semibold text-on-surface-variant">
                    Versión del aviso aceptada
                  </dt>
                  <dd class="text-base font-semibold text-on-surface mt-1">
                    {{ store.currentUser().privacyAcceptedVersion }}
                  </dd>
                </div>
                <div class="p-4 rounded-lg bg-surface-container-low">
                  <dt class="text-xs font-semibold text-on-surface-variant">
                    Fecha y hora del consentimiento
                  </dt>
                  <dd class="text-sm text-on-surface mt-1">
                    {{ store.currentUser().privacyAcceptedAt }}
                  </dd>
                </div>
              </dl>
            </div>

            <div class="mt-6 pt-4 border-t border-outline-variant flex items-center justify-between">
              <button
                type="button"
                (click)="store.openPrivacyModal()"
                class="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-primary transition-all duration-150 cursor-pointer"
              >
                <span>Ver aviso de privacidad completo</span>
                <mat-icon class="text-[18px]">open_in_new</mat-icon>
              </button>
            </div>
          </section>
        </div>

        <!-- Section 4: Notificaciones y Auditoría Clínica / Fiscal -->
        <section
          aria-labelledby="section-auditoria"
          class="bg-surface-container-lowest rounded-xl p-6 card-elevation space-y-6"
        >
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 id="section-auditoria" class="text-xl font-semibold text-on-surface">
                Notificaciones y bitácora de auditoría
              </h2>
              <p class="text-sm text-on-surface-variant mt-1">
                Seguimiento de envíos transaccionales (AWS SES/SNS) y registro inmutable de eventos clínicos y fiscales.
              </p>
            </div>
            <button
              type="button"
              [disabled]="sendingReminders()"
              (click)="runReminders()"
              class="h-10 px-4 rounded-lg border border-outline text-primary hover:bg-surface-container text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <mat-icon class="text-[18px]">notifications_active</mat-icon>
              <span>{{ sendingReminders() ? 'Enviando...' : 'Enviar recordatorios de vacunas' }}</span>
            </button>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- Notification Logs -->
            <div class="space-y-3">
              <h3 class="text-sm font-semibold text-on-surface flex items-center gap-2">
                <mat-icon class="text-[18px] text-secondary">forward_to_inbox</mat-icon>
                <span>Notificaciones recientes ({{ store.notifications().length }})</span>
              </h3>
              <div class="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                @for (notif of store.notifications().slice(0, 8); track notif.id) {
                  <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant/60 space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-semibold text-on-surface truncate">
                        {{ notif.subject }}
                      </span>
                      <span class="px-2 py-0.5 rounded bg-secondary-fixed text-on-secondary-fixed-variant text-[10px] font-semibold uppercase shrink-0">
                        {{ notif.channel }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface-variant">{{ notif.previewText }}</p>
                    <p class="text-[11px] text-on-surface-variant/80 font-mono">
                      {{ notif.recipient }} · {{ formatIsoTimestamp(notif.createdAt) }}
                    </p>
                  </div>
                } @empty {
                  <p class="text-xs text-on-surface-variant py-4">
                    Sin notificaciones enviadas en esta sede todavía.
                  </p>
                }
              </div>
            </div>

            <!-- Audit Logs -->
            <div class="space-y-3">
              <h3 class="text-sm font-semibold text-on-surface flex items-center gap-2">
                <mat-icon class="text-[18px] text-secondary">policy</mat-icon>
                <span>Auditoría clínica y fiscal ({{ store.auditLogs().length }})</span>
              </h3>
              <div class="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                @for (entry of store.auditLogs().slice(0, 10); track entry.id) {
                  <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant/60 space-y-1">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-semibold text-primary font-mono">
                        {{ entry.action }}
                      </span>
                      <span class="px-2 py-0.5 rounded badge-status-neutral text-[10px] font-semibold uppercase shrink-0">
                        {{ entry.category }}
                      </span>
                    </div>
                    <p class="text-xs text-on-surface">{{ entry.summary }}</p>
                    <p class="text-[11px] text-on-surface-variant/80 font-mono">
                      Ref: {{ entry.resourceId }} · {{ formatIsoTimestamp(entry.createdAt) }}
                    </p>
                  </div>
                } @empty {
                  <p class="text-xs text-on-surface-variant py-4">
                    Sin eventos registrados en esta sede todavía.
                  </p>
                }
              </div>
            </div>
          </div>
        </section>

        <!-- Session Action Bar -->
        <div
          class="flex flex-wrap items-center justify-between gap-4 bg-surface-container-lowest rounded-xl p-6 card-elevation"
        >
          <div>
            <p class="text-base font-semibold text-on-surface">Sesión activa</p>
            <p class="text-sm text-on-surface-variant mt-0.5">
              Cierra tu sesión si estás utilizando un equipo compartido.
            </p>
          </div>
          <button
            type="button"
            (click)="logout()"
            class="h-10 px-5 rounded-lg bg-danger text-on-error text-sm font-semibold hover:opacity-90 transition-all duration-150 inline-flex items-center gap-2 cursor-pointer"
          >
            <mat-icon class="text-[18px]">logout</mat-icon>
            <span>Cerrar sesión</span>
          </button>
        </div>
      </div>
    </div>
  `,
})
export class ProfilePage {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  protected readonly profileFeedback = signal<string | null>(null);
  protected readonly profileError = signal(false);
  protected readonly profileSubmitted = signal(false);
  protected readonly profileSaving = signal(false);
  protected readonly fiscalFeedback = signal<string | null>(null);
  protected readonly fiscalError = signal(false);
  protected readonly fiscalSubmitted = signal(false);
  protected readonly fiscalSaving = signal(false);
  protected readonly sendingReminders = signal(false);
  protected readonly passwordFeedback = signal<string | null>(null);
  protected readonly passwordError = signal(false);
  protected readonly passwordSubmitted = signal(false);
  protected readonly passwordSubmitting = signal(false);

  protected readonly profileForm = this.fb.nonNullable.group({
    fullName: [
      this.store.currentUser().fullName,
      [Validators.required, personNameValidator(3, 80)],
    ],
    phone: [
      this.store.currentUser().phone,
      [Validators.required, Validators.pattern(/^\d{10}$/)],
    ],
    email: [this.store.currentUser().email, [Validators.required, strictEmailValidator()]],
    address: [
      this.store.currentUser().address,
      [Validators.required, Validators.minLength(10), Validators.maxLength(160)],
    ],
  });

  protected readonly fiscalForm = this.fb.nonNullable.group({
    rfc: [
      this.store.currentUser().fiscalProfile?.rfc ?? 'XAXX010101000',
      [Validators.required, mexicanRfcValidator()],
    ],
    razonSocial: [
      this.store.currentUser().fiscalProfile?.razonSocial ?? 'PUBLICO EN GENERAL',
      [Validators.required, Validators.minLength(3), Validators.maxLength(120)],
    ],
    codigoPostal: [
      this.store.currentUser().fiscalProfile?.codigoPostal ?? '06700',
      [Validators.required, postalCodeMxValidator()],
    ],
    regimenFiscal: [
      this.store.currentUser().fiscalProfile?.regimenFiscal ?? '616',
      [Validators.required],
    ],
    usoCfdi: [this.store.currentUser().fiscalProfile?.usoCfdi ?? 'G03', [Validators.required]],
  });

  protected readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', [Validators.required]],
    newPassword: ['', [Validators.required, strongPasswordValidator()]],
    confirmPassword: ['', [Validators.required]],
  });

  constructor() {
    effect(() => {
      const user = this.store.currentUser();
      if (!this.profileForm.dirty) {
        this.profileForm.patchValue(
          {
            fullName: user.fullName,
            phone: user.phone,
            email: user.email,
            address: user.address,
          },
          {emitEvent: false},
        );
      }
      if (!this.fiscalForm.dirty && user.fiscalProfile) {
        this.fiscalForm.patchValue(
          {
            rfc: user.fiscalProfile.rfc,
            razonSocial: user.fiscalProfile.razonSocial,
            codigoPostal: user.fiscalProfile.codigoPostal,
            regimenFiscal: user.fiscalProfile.regimenFiscal,
            usoCfdi: user.fiscalProfile.usoCfdi,
          },
          {emitEvent: false},
        );
      }
    });
  }

  protected isProfileFieldInvalid(field: 'fullName' | 'phone' | 'email' | 'address'): boolean {
    const control = this.profileForm.controls[field];
    return control.invalid && (control.touched || this.profileSubmitted());
  }

  protected isFiscalFieldInvalid(
    field: 'rfc' | 'razonSocial' | 'codigoPostal' | 'regimenFiscal' | 'usoCfdi',
  ): boolean {
    const control = this.fiscalForm.controls[field];
    return control.invalid && (control.touched || this.fiscalSubmitted());
  }

  protected isPasswordFieldInvalid(
    field: 'currentPassword' | 'newPassword' | 'confirmPassword',
  ): boolean {
    const control = this.passwordForm.controls[field];
    return control.invalid && (control.touched || this.passwordSubmitted());
  }

  protected passwordsMismatch(): boolean {
    const {newPassword, confirmPassword} = this.passwordForm.getRawValue();
    return Boolean(confirmPassword) && newPassword !== confirmPassword;
  }

  protected onNameInput(event: Event): void {
    sanitizeLettersInput(event, this.profileForm.controls.fullName, 80);
  }

  protected sanitizePhone(event: Event): void {
    sanitizeDigitsInput(event, this.profileForm.controls.phone, 10);
  }

  protected onEmailInput(event: Event): void {
    sanitizeEmailInput(event, this.profileForm.controls.email);
  }

  protected onAddressInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/[<>{}$;]/g, '').slice(0, 160);
    if (input.value !== cleaned) input.value = cleaned;
    this.profileForm.controls.address.setValue(cleaned, {emitEvent: true});
  }

  protected onRfcInput(event: Event): void {
    sanitizeRfcInput(event, this.fiscalForm.controls.rfc);
  }

  protected onRazonSocialInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value
      .toUpperCase()
      .replace(/[<>{}$;]/g, '')
      .slice(0, 120);
    if (input.value !== cleaned) input.value = cleaned;
    this.fiscalForm.controls.razonSocial.setValue(cleaned, {emitEvent: true});
  }

  protected sanitizeFiscalCp(event: Event): void {
    sanitizeDigitsInput(event, this.fiscalForm.controls.codigoPostal, 5);
  }

  protected onPasswordInput(
    event: Event,
    field: 'currentPassword' | 'newPassword' | 'confirmPassword',
  ): void {
    sanitizeNoSpacesInput(event, this.passwordForm.controls[field], 64);
  }

  protected formatIsoTimestamp(iso: string): string {
    if (!iso) return '';
    return iso.replace('T', ' ').slice(0, 16);
  }

  protected async runReminders(): Promise<void> {
    if (this.sendingReminders()) return;
    this.sendingReminders.set(true);
    await this.store.triggerVaccineReminders();
    this.sendingReminders.set(false);
  }

  protected async saveProfile(): Promise<void> {
    this.profileSubmitted.set(true);
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.profileError.set(true);
      this.profileFeedback.set(
        'Verifica los campos marcados: correo con @, teléfono de 10 dígitos y nombre sin números.',
      );
      return;
    }
    this.profileSaving.set(true);
    this.profileError.set(false);
    const res = await this.store.updateProfileAsync({
      ...this.profileForm.getRawValue(),
      fiscalProfile: this.fiscalForm.valid
        ? {
            ...this.fiscalForm.getRawValue(),
            correoFiscal: this.profileForm.controls.email.value,
          }
        : undefined,
    });
    this.profileSaving.set(false);
    if (res.ok) {
      this.profileForm.markAsPristine();
      this.profileFeedback.set('Cambios guardados en la nube.');
      setTimeout(() => this.profileFeedback.set(null), 3000);
    } else {
      this.profileError.set(true);
      this.profileFeedback.set(res.error || 'Error al guardar perfil.');
    }
  }

  protected async saveFiscalProfile(): Promise<void> {
    this.fiscalSubmitted.set(true);
    if (this.fiscalForm.invalid) {
      this.fiscalForm.markAllAsTouched();
      this.fiscalError.set(true);
      this.fiscalFeedback.set(
        'Revisa el RFC (formato SAT), Razón Social y Código Postal de 5 dígitos.',
      );
      return;
    }
    if (this.profileForm.invalid) {
      this.fiscalError.set(true);
      this.fiscalFeedback.set('Completa primero los Datos del responsable válidos arriba.');
      return;
    }
    this.fiscalSaving.set(true);
    this.fiscalError.set(false);
    const res = await this.store.updateProfileAsync({
      ...this.profileForm.getRawValue(),
      fiscalProfile: {
        ...this.fiscalForm.getRawValue(),
        correoFiscal: this.profileForm.controls.email.value,
      },
    });
    this.fiscalSaving.set(false);
    if (res.ok) {
      this.fiscalForm.markAsPristine();
      this.fiscalFeedback.set('Datos fiscales SAT guardados para emisión CFDI 4.0.');
      setTimeout(() => this.fiscalFeedback.set(null), 3500);
    } else {
      this.fiscalError.set(true);
      this.fiscalFeedback.set(res.error || 'No se pudieron guardar los datos fiscales.');
    }
  }

  protected updatePassword(): void {
    this.passwordSubmitted.set(true);
    this.passwordFeedback.set(null);
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      this.passwordError.set(true);
      this.passwordFeedback.set(
        'Completa los campos: la nueva contraseña requiere mayúscula, minúscula, número y 8+ caracteres.',
      );
      return;
    }

    const {currentPassword, newPassword, confirmPassword} = this.passwordForm.getRawValue();
    if (newPassword !== confirmPassword) {
      this.passwordError.set(true);
      this.passwordFeedback.set('Las contraseñas nuevas no coinciden.');
      return;
    }

    this.passwordSubmitting.set(true);
    this.http
      .post<{ok?: boolean; error?: string}>(
        '/api/auth/change-password',
        {
          email: this.store.currentUser().email,
          currentPassword,
          newPassword,
        },
        {withCredentials: true},
      )
      .subscribe({
        next: () => {
          this.passwordSubmitting.set(false);
          this.passwordError.set(false);
          this.passwordSubmitted.set(false);
          this.passwordFeedback.set('Contraseña actualizada correctamente.');
          this.passwordForm.reset();
          this.store.showToast('Contraseña actualizada.');
        },
        error: (err) => {
          this.passwordSubmitting.set(false);
          this.passwordError.set(true);
          this.passwordFeedback.set(
            err?.error?.error || 'No se pudo actualizar la contraseña.',
          );
        },
      });
  }

  protected logout(): void {
    this.http.post('/api/auth/logout', {}, {withCredentials: true}).subscribe({
      next: () => {
        this.store.logout();
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.store.logout();
        this.router.navigate(['/auth/login']);
      },
    });
  }
}
