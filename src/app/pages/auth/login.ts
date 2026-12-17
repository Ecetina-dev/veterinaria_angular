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
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {PrivacyModal} from '../../components/privacy-modal';
import {
  sanitizeEmailInput,
  sanitizeNoSpacesInput,
  strictEmailValidator,
} from '../../utils/validators';

interface AuthUserResponse {
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    address: string;
    avatarUrl: string;
  };
}

const ALLOWED_REDIRECT_PATHS = new Set([
  '/inicio',
  '/reservar-cita',
  '/mascotas',
  '/mis-citas',
  '/pagos',
  '/perfil',
]);

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, PrivacyModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="relative bg-surface text-on-surface min-h-screen flex flex-col justify-center items-center px-4 sm:px-8 py-12 antialiased transition-colors duration-150"
    >
      <div class="absolute top-4 left-4 right-4 sm:top-6 sm:left-8 sm:right-8 flex items-center justify-between gap-3">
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

      <main class="w-full max-w-[460px] flex flex-col gap-6 mt-4 sm:mt-0">
        <!-- Identidad de la clínica -->
        <header class="flex flex-col items-center text-center gap-2">
          <div
            class="w-12 h-12 rounded-xl bg-primary-container flex items-center justify-center text-on-primary shadow-sm"
          >
            <mat-icon class="text-[26px] icon-filled">local_hospital</mat-icon>
          </div>
          <div class="flex flex-col items-center gap-1">
            <h1 class="text-2xl font-semibold text-primary tracking-tight">Clínica Veterinaria</h1>
            <p class="text-sm text-on-surface-variant">Portal del cliente</p>
          </div>
          <div
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-error-container text-on-error-container mt-1"
          >
            <mat-icon class="text-[16px] icon-filled">emergency</mat-icon>
            <span class="text-xs font-semibold">Guardia de urgencias 24 h</span>
          </div>
        </header>

        <!-- Tarjeta blanca de inicio de sesión -->
        <section
          class="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/60 shadow-sm"
        >
          <div class="mb-5">
            <h2 class="text-xl font-semibold text-on-surface">Iniciar sesión</h2>
            <p class="text-sm text-on-surface-variant mt-1">
              Ingresa tus credenciales para acceder al historial y citas de tus mascotas.
            </p>
          </div>

          <!-- Google Sign-In -->
          <button
            type="button"
            [disabled]="googleLoading()"
            (click)="signInWithGoogle()"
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
            <span>{{ googleLoading() ? 'Conectando con Google...' : 'Continuar con Google' }}</span>
          </button>

          @if (googleSetupInfo(); as setup) {
            <div
              role="status"
              class="mt-3 rounded-lg p-3 bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant space-y-1.5"
            >
              <p class="font-semibold text-primary">Configuración requerida para Google Sign-In</p>
              <p>
                Agrega <code class="font-mono text-on-surface">GOOGLE_CLIENT_ID</code> y
                <code class="font-mono text-on-surface">GOOGLE_CLIENT_SECRET</code> en
                <strong>Settings &gt; Secrets</strong> y autoriza esta URL de retorno:
              </p>
              <p class="font-mono text-[11px] bg-surface-container px-2 py-1 rounded break-all select-all text-on-surface">
                {{ setup.callbackUrl }}
              </p>
            </div>
          }

          <div class="relative flex items-center my-5">
            <div class="flex-grow border-t border-outline-variant/70"></div>
            <span class="px-3 text-xs font-medium text-on-surface-variant">o con tu correo</span>
            <div class="flex-grow border-t border-outline-variant/70"></div>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="flex flex-col gap-4" novalidate>
            <div class="flex flex-col gap-1">
              <label class="text-sm font-semibold text-on-surface" for="email">
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                formControlName="email"
                (input)="onEmailInput($event)"
                autocomplete="email"
                placeholder="nombre@correo.com"
                class="h-10 w-full rounded-lg border bg-surface-container-lowest px-3 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/25 focus:outline-none transition-all duration-150"
                [class.border-danger]="isFieldInvalid('email')"
                [class.border-outline]="!isFieldInvalid('email')"
              />
              @if (isFieldInvalid('email')) {
                <p class="text-xs text-danger">
                  El correo debe incluir &#64; y un dominio válido (ej. nombre&#64;correo.com).
                </p>
              }
            </div>

            <div class="flex flex-col gap-1">
              <div class="flex items-center justify-between">
                <label class="text-sm font-semibold text-on-surface" for="password">
                  Contraseña
                </label>
                <a
                  routerLink="/auth/forgot-password"
                  class="text-xs font-semibold text-secondary hover:text-primary-container hover:underline rounded"
                >
                  Olvidé mi contraseña
                </a>
              </div>
              <div class="relative">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  (input)="onPasswordInput($event)"
                  autocomplete="current-password"
                  placeholder="Ingresa tu contraseña"
                  class="h-10 w-full rounded-lg border bg-surface-container-lowest pl-3 pr-10 text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/25 focus:outline-none transition-all duration-150"
                  [class.border-danger]="isFieldInvalid('password')"
                  [class.border-outline]="!isFieldInvalid('password')"
                />
                <button
                  type="button"
                  aria-label="Mostrar u ocultar contraseña"
                  (click)="showPassword.set(!showPassword())"
                  class="absolute right-0 inset-y-0 w-10 flex items-center justify-center text-on-surface-variant hover:text-on-surface rounded-r-lg cursor-pointer"
                >
                  <mat-icon class="text-[20px]">
                    {{ showPassword() ? 'visibility_off' : 'visibility' }}
                  </mat-icon>
                </button>
              </div>
              @if (isFieldInvalid('password')) {
                <p class="text-xs text-danger">
                  Ingresa tu contraseña (mínimo 4 caracteres sin espacios).
                </p>
              }
            </div>

            @if (errorMsg()) {
              <div
                role="alert"
                class="rounded-lg px-3 py-2 bg-error-container text-on-error-container text-xs font-medium"
              >
                {{ errorMsg() }}
              </div>
            }

            <button
              type="submit"
              [disabled]="submitting()"
              class="mt-1 h-10 w-full rounded-lg bg-primary-container text-on-primary text-sm font-semibold flex items-center justify-center gap-2 hover:bg-primary transition-all duration-150 disabled:opacity-60 cursor-pointer"
            >
              <span>{{ submitting() ? 'Verificando...' : 'Iniciar sesión' }}</span>
              <mat-icon class="text-[18px]">arrow_forward</mat-icon>
            </button>

            <button
              type="button"
              (click)="enterDemo()"
              class="h-10 w-full rounded-lg border border-outline-variant bg-surface-container-low text-on-surface text-sm font-semibold flex items-center justify-center gap-2 hover:bg-surface-container transition-all duration-150 cursor-pointer"
            >
              <mat-icon class="text-[18px] text-secondary">pets</mat-icon>
              <span>Entrar con cuenta demo (Mariana González)</span>
            </button>
          </form>

          <div class="mt-6 pt-4 border-t border-outline-variant/60 text-center">
            <p class="text-sm text-on-surface-variant">
              ¿Aún no tienes cuenta?
              <a
                routerLink="/auth/register"
                class="text-sm font-semibold text-secondary hover:text-primary-container hover:underline ml-1"
              >
                Crear cuenta
              </a>
            </p>
            <p class="text-xs text-on-surface-variant mt-4">
              Al iniciar sesión aceptas nuestro
              <button
                type="button"
                (click)="store.openPrivacyModal()"
                class="text-xs font-semibold text-secondary hover:text-primary-container hover:underline ml-1 cursor-pointer"
              >
                Aviso de privacidad
              </button>
            </p>
          </div>
        </section>

        <!-- Información de contacto de la clínica -->
        <footer
          class="bg-surface-container-low rounded-xl p-4 border border-outline-variant/50 flex flex-col gap-2"
        >
          <div class="flex items-start gap-2 text-on-surface-variant">
            <mat-icon class="text-[18px] text-primary-container shrink-0 mt-0.5">location_on</mat-icon>
            <span class="text-xs">
              Av. de los Insurgentes Sur 1420, Col. del Valle, Ciudad de México
            </span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <a
              href="tel:+525541208890"
              class="flex items-center gap-2 text-on-surface-variant hover:text-primary-container transition-colors"
            >
              <mat-icon class="text-[18px] text-primary-container shrink-0">call</mat-icon>
              <span class="text-xs">+52 55 4120 8890</span>
            </a>
            <a
              href="https://wa.me/525588901234"
              rel="noopener noreferrer"
              target="_blank"
              class="flex items-center gap-2 text-on-surface-variant hover:text-primary-container transition-colors"
            >
              <mat-icon class="text-[18px] text-primary-container shrink-0">chat</mat-icon>
              <span class="text-xs">WhatsApp: +52 55 8890 1234</span>
            </a>
          </div>
          <div class="flex items-center gap-2 text-on-surface-variant">
            <mat-icon class="text-[18px] text-primary-container shrink-0">mail</mat-icon>
            <a
              href="mailto:contacto@clinicalvetprecision.com"
              class="text-xs hover:text-primary-container hover:underline transition-colors"
            >
              contacto&#64;clinicalvetprecision.com
            </a>
          </div>
        </footer>
      </main>

      <app-privacy-modal />
    </div>
  `,
})
export class LoginPage {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  protected readonly showPassword = signal(false);
  protected readonly submitted = signal(false);
  protected readonly submitting = signal(false);
  protected readonly googleLoading = signal(false);
  protected readonly errorMsg = signal<string | null>(null);
  protected readonly googleSetupInfo = signal<{callbackUrl: string} | null>(null);

  private popupRef: Window | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, strictEmailValidator()]],
    password: ['', [Validators.required, Validators.minLength(4), Validators.maxLength(64)]],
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
          this.errorMsg.set(data.error || 'No se pudo completar el inicio de sesión con Google.');
        }
      };

      window.addEventListener('message', onMessage);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('message', onMessage);
        this.stopPolling();
      });
    }
  }

  protected isFieldInvalid(field: 'email' | 'password'): boolean {
    const c = this.form.controls[field];
    return c.invalid && (c.touched || this.submitted());
  }

  protected onEmailInput(event: Event): void {
    sanitizeEmailInput(event, this.form.controls.email);
  }

  protected onPasswordInput(event: Event): void {
    sanitizeNoSpacesInput(event, this.form.controls.password, 64);
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.errorMsg.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMsg.set('Ingresa un correo electrónico válido con @ y tu contraseña.');
      return;
    }

    const {email, password} = this.form.getRawValue();
    this.submitting.set(true);
    this.http
      .post<AuthUserResponse>('/api/auth/login', {email, password}, {withCredentials: true})
      .subscribe({
        next: async (res) => {
          this.submitting.set(false);
          this.store.syncAuthenticatedUser(res.user);
          await this.store.syncWorkspace();
          this.store.showToast(`Bienvenida, ${res.user.fullName}`);
          this.navigateAfterAuth();
        },
        error: (err: HttpErrorResponse) => {
          this.submitting.set(false);
          const apiErr = (err.error as {error?: string} | null)?.error;
          this.errorMsg.set(apiErr || 'No fue posible iniciar sesión. Verifica tus datos.');
        },
      });
  }

  protected signInWithGoogle(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.errorMsg.set(null);
    this.googleSetupInfo.set(null);
    this.googleLoading.set(true);

    this.http
      .get<{configured: boolean; url?: string; callbackUrl?: string; error?: string}>(
        '/api/auth/google/url',
        {withCredentials: true},
      )
      .subscribe({
        next: (res) => {
          if (!res.configured || !res.url) {
            this.googleLoading.set(false);
            this.googleSetupInfo.set({
              callbackUrl: res.callbackUrl || `${window.location.origin}/auth/callback`,
            });
            return;
          }
          const popup = window.open(res.url, 'google_oauth_popup', 'width=540,height=660');
          if (!popup) {
            this.googleLoading.set(false);
            this.errorMsg.set('Permite las ventanas emergentes (popups) para acceder con Google.');
            return;
          }
          this.popupRef = popup;
          this.stopPolling();
          this.pollTimer = setInterval(() => {
            if (!popup.closed) return;
            this.stopPolling();
            this.popupRef = null;
            this.googleLoading.set(false);
            this.completeGoogleSignIn(true);
          }, 500);
        },
        error: (err: HttpErrorResponse) => {
          this.googleLoading.set(false);
          const payload = err.error as {callbackUrl?: string; error?: string} | null;
          if (payload?.callbackUrl) {
            this.googleSetupInfo.set({callbackUrl: payload.callbackUrl});
          } else {
            this.errorMsg.set(payload?.error || 'Error al iniciar autenticación con Google.');
          }
        },
      });
  }

  private completeGoogleSignIn(silentIfUnconnected = false): void {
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
        next: async (status) => {
          if (status.connected && status.user) {
            this.store.syncAuthenticatedUser(status.user);
            await this.store.syncWorkspace();
            this.store.showToast(`Sesión iniciada con Google como ${status.user.fullName}`);
            this.navigateAfterAuth();
          } else if (!silentIfUnconnected) {
            this.errorMsg.set('No se detectó la sesión de Google. Intenta nuevamente.');
          }
        },
      });
  }

  protected enterDemo(): void {
    this.http
      .post<AuthUserResponse>('/api/auth/demo', {}, {withCredentials: true})
      .subscribe({
        next: () => {
          this.store.loginDemo();
          this.navigateAfterAuth();
        },
        error: () => {
          this.store.loginDemo();
          this.navigateAfterAuth();
        },
      });
  }

  private navigateAfterAuth(): void {
    const params = this.route.snapshot.queryParamMap;
    const requested = params.get('redirect') ?? '';
    const target = ALLOWED_REDIRECT_PATHS.has(requested) ? requested : '/inicio';
    const service = params.get('service');
    void this.router.navigate([target], {
      queryParams: service && target === '/reservar-cita' ? {service} : undefined,
    });
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }
}
