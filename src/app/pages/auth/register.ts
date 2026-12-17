import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  inject,
  signal,
} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {PrivacyModal} from '../../components/privacy-modal';
import {
  personNameValidator,
  sanitizeDigitsInput,
  sanitizeEmailInput,
  sanitizeLettersInput,
  sanitizeNoSpacesInput,
  strictEmailValidator,
  strongPasswordValidator,
} from '../../utils/validators';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, PrivacyModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="relative bg-background text-on-background text-sm min-h-screen flex flex-col justify-between antialiased transition-colors duration-150"
    >
      <div class="w-full max-w-[560px] mx-auto px-4 sm:px-0 pt-4 flex items-center justify-between gap-3">
        <a
          routerLink="/"
          class="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <mat-icon class="text-[18px]" aria-hidden="true">arrow_back</mat-icon>
          <span>Volver al inicio</span>
        </a>
        <button
          type="button"
          (click)="store.toggleTheme()"
          [attr.aria-pressed]="store.isDarkMode()"
          [attr.aria-label]="store.isDarkMode() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          class="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <mat-icon class="text-[18px]">
            {{ store.isDarkMode() ? 'light_mode' : 'dark_mode' }}
          </mat-icon>
          <span>{{ store.isDarkMode() ? 'Modo claro' : 'Modo oscuro' }}</span>
        </button>
      </div>

      <main class="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-6">
        <div class="w-full max-w-[560px]">
          <!-- Identidad de marca -->
          <div class="flex flex-col items-center text-center mb-6">
            <div
              class="w-12 h-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center mb-2 card-elevation"
            >
              <mat-icon class="text-[24px]">pets</mat-icon>
            </div>
            <span class="text-xl font-semibold text-primary-container tracking-tight">
              Clínica Veterinaria
            </span>
            <span class="text-xs text-on-surface-variant mt-1">Portal del cliente</span>
          </div>

          <!-- Tarjeta principal de registro -->
          <section
            class="bg-surface-container-lowest rounded-xl p-6 card-elevation border border-outline-variant/60"
          >
            <header class="mb-5">
              <h1 class="text-2xl font-semibold text-on-surface">Crear cuenta</h1>
              <p class="text-sm text-on-surface-variant mt-1">
                Completa tus datos para registrar tu cuenta de tutor y gestionar el cuidado de tus
                mascotas.
              </p>
            </header>

            <button
              type="button"
              [disabled]="googleLoading()"
              (click)="registerWithGoogle()"
              class="h-10 w-full rounded-lg border border-outline bg-surface-container-lowest text-on-surface text-sm font-semibold flex items-center justify-center gap-2.5 hover:bg-surface-container-low transition-all duration-150 disabled:opacity-60 cursor-pointer"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{{ googleLoading() ? 'Conectando con Google...' : 'Registrarse con Google' }}</span>
            </button>

            @if (googleSetupUrl(); as callbackUrl) {
              <div
                role="status"
                class="mt-3 rounded-lg p-3 bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant space-y-1.5"
              >
                <p class="font-semibold text-primary">Configuración requerida para Google</p>
                <p>
                  Configura <code class="font-mono text-on-surface">GOOGLE_CLIENT_ID</code> y
                  <code class="font-mono text-on-surface">GOOGLE_CLIENT_SECRET</code> en
                  <strong>Settings &gt; Secrets</strong> con esta URL de retorno:
                </p>
                <p class="font-mono text-[11px] bg-surface-container px-2 py-1 rounded break-all select-all text-on-surface">
                  {{ callbackUrl }}
                </p>
              </div>
            }

            <div class="relative flex items-center my-5">
              <div class="flex-grow border-t border-outline-variant/70"></div>
              <span class="px-3 text-xs font-medium text-on-surface-variant">o completa tu registro</span>
              <div class="flex-grow border-t border-outline-variant/70"></div>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4" novalidate>
              <div>
                <label class="block text-sm font-semibold text-on-surface mb-1.5" for="full-name">
                  Nombre completo <span class="text-danger">*</span>
                </label>
                <input
                  id="full-name"
                  type="text"
                  maxlength="80"
                  formControlName="fullName"
                  (input)="onNameInput($event)"
                  autocomplete="name"
                  placeholder="Ej. María Fernanda López García"
                  class="w-full h-10 px-3 rounded-lg bg-surface-container-lowest border text-on-surface text-sm placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 focus:outline-none transition-colors duration-150"
                  [class.border-danger]="isInvalid('fullName')"
                  [class.border-outline]="!isInvalid('fullName')"
                />
                @if (isInvalid('fullName')) {
                  <p class="text-xs text-danger mt-1">
                    Solo letras y espacios (mínimo 3 caracteres).
                  </p>
                }
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-semibold text-on-surface mb-1.5" for="email">
                    Correo electrónico <span class="text-danger">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    formControlName="email"
                    (input)="onEmailInput($event)"
                    autocomplete="email"
                    placeholder="nombre@correo.com"
                    class="w-full h-10 px-3 rounded-lg bg-surface-container-lowest border text-on-surface text-sm placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 focus:outline-none transition-colors duration-150"
                    [class.border-danger]="isInvalid('email')"
                    [class.border-outline]="!isInvalid('email')"
                  />
                  @if (isInvalid('email')) {
                    <p class="text-xs text-danger mt-1">
                      Debe incluir &#64; y dominio válido (ej. correo&#64;dominio.com).
                    </p>
                  }
                </div>
                <div>
                  <label class="block text-sm font-semibold text-on-surface mb-1.5" for="phone">
                    Teléfono (10 dígitos) <span class="text-danger">*</span>
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    inputmode="numeric"
                    maxlength="10"
                    formControlName="phone"
                    (input)="onPhoneInput($event)"
                    autocomplete="tel"
                    placeholder="5512345678"
                    class="w-full h-10 px-3 rounded-lg bg-surface-container-lowest border text-on-surface text-sm font-mono placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 focus:outline-none transition-colors duration-150"
                    [class.border-danger]="isInvalid('phone')"
                    [class.border-outline]="!isInvalid('phone')"
                  />
                  @if (isInvalid('phone')) {
                    <p class="text-xs text-danger mt-1">
                      Ingresa exactamente 10 dígitos numéricos.
                    </p>
                  }
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-semibold text-on-surface mb-1.5" for="password">
                    Contraseña <span class="text-danger">*</span>
                  </label>
                  <div class="relative">
                    <input
                      id="password"
                      [type]="showPass() ? 'text' : 'password'"
                      formControlName="password"
                      (input)="onPasswordInput($event)"
                      autocomplete="new-password"
                      placeholder="Mín. 8, mayúscula y número"
                      class="w-full h-10 pl-3 pr-10 rounded-lg bg-surface-container-lowest border text-on-surface text-sm placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 focus:outline-none transition-colors duration-150"
                      [class.border-danger]="isInvalid('password')"
                      [class.border-outline]="!isInvalid('password')"
                    />
                    <button
                      type="button"
                      aria-label="Mostrar u ocultar contraseña"
                      (click)="showPass.set(!showPass())"
                      class="absolute inset-y-0 right-0 px-3 flex items-center text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <mat-icon class="text-[20px]">
                        {{ showPass() ? 'visibility_off' : 'visibility' }}
                      </mat-icon>
                    </button>
                  </div>
                  @if (isInvalid('password')) {
                    <p class="text-xs text-danger mt-1">
                      8+ caracteres con mayúscula, minúscula y número (sin espacios).
                    </p>
                  }
                </div>
                <div>
                  <label
                    class="block text-sm font-semibold text-on-surface mb-1.5"
                    for="confirm-password"
                  >
                    Confirmar contraseña <span class="text-danger">*</span>
                  </label>
                  <div class="relative">
                    <input
                      id="confirm-password"
                      [type]="showConfirm() ? 'text' : 'password'"
                      formControlName="confirmPassword"
                      (input)="onConfirmInput($event)"
                      autocomplete="new-password"
                      placeholder="Repite tu contraseña"
                      class="w-full h-10 pl-3 pr-10 rounded-lg bg-surface-container-lowest border text-on-surface text-sm placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 focus:outline-none transition-colors duration-150"
                      [class.border-danger]="isInvalid('confirmPassword') || passwordsMismatch()"
                      [class.border-outline]="!isInvalid('confirmPassword') && !passwordsMismatch()"
                    />
                    <button
                      type="button"
                      aria-label="Mostrar u ocultar confirmación de contraseña"
                      (click)="showConfirm.set(!showConfirm())"
                      class="absolute inset-y-0 right-0 px-3 flex items-center text-on-surface-variant hover:text-on-surface cursor-pointer"
                    >
                      <mat-icon class="text-[20px]">
                        {{ showConfirm() ? 'visibility_off' : 'visibility' }}
                      </mat-icon>
                    </button>
                  </div>
                  @if (passwordsMismatch()) {
                    <p class="text-xs text-danger mt-1">Las contraseñas no coinciden.</p>
                  }
                </div>
              </div>

              <!-- Aviso de privacidad inline -->
              <div class="pt-1">
                <div class="bg-surface-container-low border border-outline-variant rounded-lg p-4">
                  <div class="flex items-center gap-2 mb-2">
                    <mat-icon class="text-[18px] text-primary-container">shield_person</mat-icon>
                    <h2 class="text-sm font-semibold text-on-surface">Aviso de privacidad</h2>
                  </div>
                  <p class="text-xs text-on-surface-variant leading-relaxed">
                    Clínica Veterinaria, con domicilio en Av. Clínica Veterinaria 240, es responsable
                    del tratamiento de tus datos personales. La información proporcionada (nombre
                    completo, correo electrónico y teléfono) se utilizará exclusivamente para
                    gestionar tu cuenta de tutor, programar y confirmar citas médicas para tus
                    mascotas, emitir comprobantes de pago y mantener comunicación clínica oportuna.
                    No compartimos tus datos con terceros sin tu consentimiento expreso, salvo
                    obligación legal. Puedes ejercer tus derechos ARCO desde tu perfil o
                    escribiendo a privacidad&#64;clinicalvet.com.
                  </p>
                </div>
              </div>

              <!-- Casilla obligatoria -->
              <div class="flex items-start gap-2.5 pt-1">
                <input
                  id="accept-privacy"
                  type="checkbox"
                  formControlName="acceptPrivacy"
                  class="mt-0.5 h-4 w-4 rounded border-outline text-primary-container focus:ring-2 focus:ring-primary-container/30 cursor-pointer"
                />
                <label class="text-sm text-on-surface cursor-pointer select-none" for="accept-privacy">
                  Acepto el aviso de privacidad
                  <button
                    type="button"
                    (click)="store.openPrivacyModal()"
                    class="text-secondary text-sm font-semibold hover:underline ml-1 cursor-pointer"
                  >
                    (ver aviso completo)
                  </button>
                </label>
              </div>

              @if (feedbackMsg()) {
                <div
                  role="alert"
                  class="rounded-lg px-3 py-2 text-xs font-medium"
                  [class.bg-error-container]="feedbackError()"
                  [class.text-on-error-container]="feedbackError()"
                  [class.bg-secondary-fixed]="!feedbackError()"
                  [class.text-on-secondary-fixed]="!feedbackError()"
                >
                  {{ feedbackMsg() }}
                </div>
              }

              <div class="pt-1">
                <button
                  type="submit"
                  [disabled]="submitting()"
                  class="w-full h-10 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:opacity-95 transition-all duration-150 flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <span>{{ submitting() ? 'Creando cuenta...' : 'Crear cuenta' }}</span>
                </button>
              </div>
            </form>

            <div class="mt-6 pt-4 border-t border-outline-variant/60 text-center">
              <p class="text-sm text-on-surface-variant">
                ¿Ya tienes cuenta?
                <a
                  routerLink="/auth/login"
                  class="text-sm font-semibold text-secondary hover:underline ml-1"
                >
                  Inicia sesión
                </a>
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer class="py-4 text-center">
        <p class="text-xs text-on-surface-variant">
          © 2026 Clínica Veterinaria · Atención médica veterinaria de alta precisión
        </p>
      </footer>

      <app-privacy-modal />
    </div>
  `,
})
export class RegisterPage {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  protected readonly showPass = signal(false);
  protected readonly showConfirm = signal(false);
  protected readonly submitted = signal(false);
  protected readonly submitting = signal(false);
  protected readonly googleLoading = signal(false);
  protected readonly googleSetupUrl = signal<string | null>(null);
  protected readonly feedbackMsg = signal<string | null>(null);
  protected readonly feedbackError = signal(false);

  private popupRef: Window | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, personNameValidator(3, 80)]],
    email: ['', [Validators.required, strictEmailValidator()]],
    phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
    password: ['', [Validators.required, strongPasswordValidator()]],
    confirmPassword: ['', [Validators.required]],
    acceptPrivacy: [false, [Validators.requiredTrue]],
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const onMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (!this.popupRef || event.source !== this.popupRef) return;
        const data = event.data as {type?: string; error?: string} | null;
        if (data?.type === 'OAUTH_AUTH_SUCCESS') {
          this.stopPolling();
          this.popupRef = null;
          this.googleLoading.set(false);
          this.completeGoogleSignIn();
        } else if (data?.type === 'OAUTH_AUTH_ERROR') {
          this.stopPolling();
          this.popupRef = null;
          this.googleLoading.set(false);
          this.feedbackError.set(true);
          this.feedbackMsg.set(data.error || 'No se pudo completar el registro con Google.');
        }
      };

      window.addEventListener('message', onMessage);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('message', onMessage);
        this.stopPolling();
      });
    }
  }

  protected isInvalid(
    field: 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword',
  ): boolean {
    const c = this.form.controls[field];
    return c.invalid && (c.touched || this.submitted());
  }

  protected passwordsMismatch(): boolean {
    const p = this.form.controls.password.value;
    const c = this.form.controls.confirmPassword.value;
    return Boolean(c) && p !== c;
  }

  protected onNameInput(event: Event): void {
    sanitizeLettersInput(event, this.form.controls.fullName, 80);
  }

  protected onEmailInput(event: Event): void {
    sanitizeEmailInput(event, this.form.controls.email);
  }

  protected onPhoneInput(event: Event): void {
    sanitizeDigitsInput(event, this.form.controls.phone, 10);
  }

  protected onPasswordInput(event: Event): void {
    sanitizeNoSpacesInput(event, this.form.controls.password, 64);
  }

  protected onConfirmInput(event: Event): void {
    sanitizeNoSpacesInput(event, this.form.controls.confirmPassword, 64);
  }

  protected registerWithGoogle(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.feedbackMsg.set(null);
    this.googleSetupUrl.set(null);
    this.googleLoading.set(true);

    this.http
      .get<{configured: boolean; url?: string; callbackUrl?: string}>(
        '/api/auth/google/url',
        {withCredentials: true},
      )
      .subscribe({
        next: (res) => {
          if (!res.configured || !res.url) {
            this.googleLoading.set(false);
            this.googleSetupUrl.set(res.callbackUrl || `${window.location.origin}/auth/callback`);
            return;
          }
          const popup = window.open(res.url, 'google_oauth_popup', 'width=540,height=660');
          if (!popup) {
            this.googleLoading.set(false);
            this.feedbackError.set(true);
            this.feedbackMsg.set('Permite las ventanas emergentes para continuar con Google.');
            return;
          }
          this.popupRef = popup;
          this.stopPolling();
          this.pollTimer = setInterval(() => {
            if (!popup.closed) return;
            this.stopPolling();
            this.popupRef = null;
            this.googleLoading.set(false);
            this.completeGoogleSignIn();
          }, 500);
        },
        error: (err: HttpErrorResponse) => {
          this.googleLoading.set(false);
          const payload = err.error as {callbackUrl?: string; error?: string} | null;
          if (payload?.callbackUrl) {
            this.googleSetupUrl.set(payload.callbackUrl);
          } else {
            this.feedbackError.set(true);
            this.feedbackMsg.set(payload?.error || 'No fue posible conectar con Google.');
          }
        },
      });
  }

  private completeGoogleSignIn(): void {
    this.http
      .get<{
        connected: boolean;
        user: {
          id: string;
          fullName: string;
          email: string;
          phone: string;
          address: string;
          avatarUrl: string;
        } | null;
      }>('/api/auth/status', {withCredentials: true})
      .subscribe({
        next: (status) => {
          if (status.connected && status.user) {
            this.store.syncAuthenticatedUser(status.user);
            this.store.showToast(`Cuenta vinculada con Google: ${status.user.fullName}`);
            this.router.navigate(['/inicio']);
          }
        },
      });
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.feedbackMsg.set(null);
    this.form.markAllAsTouched();
    const val = this.form.getRawValue();

    if (this.form.controls.fullName.invalid || this.form.controls.email.invalid) {
      this.feedbackError.set(true);
      this.feedbackMsg.set('Completa tu nombre (solo letras) y un correo válido con @.');
      return;
    }
    if (this.form.controls.phone.invalid) {
      this.feedbackError.set(true);
      this.feedbackMsg.set('El número de teléfono debe contener exactamente 10 dígitos.');
      return;
    }
    if (this.form.controls.password.invalid) {
      this.feedbackError.set(true);
      this.feedbackMsg.set(
        'La contraseña requiere 8+ caracteres con mayúscula, minúscula y número.',
      );
      return;
    }
    if (val.password !== val.confirmPassword) {
      this.feedbackError.set(true);
      this.feedbackMsg.set('Las contraseñas no coinciden. Verifica ambos campos.');
      return;
    }
    if (!val.acceptPrivacy) {
      this.feedbackError.set(true);
      this.feedbackMsg.set('Debes aceptar el aviso de privacidad para continuar.');
      return;
    }

    this.submitting.set(true);
    this.http
      .post<{
        user: {
          id: string;
          fullName: string;
          email: string;
          phone: string;
          address: string;
          avatarUrl: string;
        };
      }>(
        '/api/auth/register',
        {fullName: val.fullName, email: val.email, phone: val.phone, password: val.password},
        {withCredentials: true},
      )
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.feedbackError.set(false);
          this.feedbackMsg.set('Cuenta registrada correctamente. Redirigiendo al portal...');
          this.store.register({
            fullName: res.user.fullName,
            email: res.user.email,
            phone: res.user.phone,
          });
          this.store.syncAuthenticatedUser(res.user);
          this.router.navigate(['/inicio']);
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          this.feedbackError.set(true);
          const apiErr = (err.error as {error?: string} | null)?.error;
          this.feedbackMsg.set(apiErr || 'No se pudo completar el registro.');
        },
      });
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
