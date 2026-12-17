import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {sanitizeEmailInput, strictEmailValidator} from '../../utils/validators';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="bg-background text-on-background text-sm antialiased min-h-screen flex flex-col justify-between transition-colors duration-150"
    >
      <div class="w-full max-w-md mx-auto px-4 sm:px-0 pt-4 flex justify-end">
        <button
          type="button"
          (click)="store.toggleTheme()"
          [attr.aria-pressed]="store.isDarkMode()"
          [attr.aria-label]="store.isDarkMode() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
          class="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container hover:text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <mat-icon class="text-[18px]">
            {{ store.isDarkMode() ? 'light_mode' : 'dark_mode' }}
          </mat-icon>
          <span>{{ store.isDarkMode() ? 'Modo claro' : 'Modo oscuro' }}</span>
        </button>
      </div>

      <main class="flex-1 flex items-center justify-center px-4 sm:px-8 py-6">
        <div class="w-full max-w-md">
          <div class="flex flex-col items-center text-center mb-6">
            <div
              class="w-12 h-12 rounded-xl bg-primary-container text-on-primary flex items-center justify-center mb-4 shadow-sm"
            >
              <mat-icon class="text-2xl">pets</mat-icon>
            </div>
            <span class="text-xl font-semibold text-primary-container tracking-tight">
              Clínica Veterinaria
            </span>
            <span class="text-xs text-on-surface-variant mt-1">Portal del cliente</span>
          </div>

          <section
            class="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant/60 shadow-sm"
          >
            <div class="mb-6">
              <div class="flex items-center justify-between mb-1">
                <h1 class="text-2xl font-semibold text-on-surface">Recuperar contraseña</h1>
                <span
                  class="text-xs font-semibold text-on-secondary-container bg-secondary-fixed px-2 py-1 rounded"
                >
                  Paso 1
                </span>
              </div>
              <p class="text-sm text-on-surface-variant">
                Ingresa el correo electrónico asociado a tu cuenta para recibir las instrucciones de
                restablecimiento.
              </p>
            </div>

            <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4" novalidate>
              <div>
                <label class="block text-sm font-semibold text-on-surface mb-2" for="email">
                  Correo electrónico
                </label>
                <div class="relative">
                  <mat-icon
                    class="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-[20px]"
                  >
                    mail
                  </mat-icon>
                  <input
                    id="email"
                    type="email"
                    formControlName="email"
                    (input)="onEmailInput($event)"
                    autocomplete="email"
                    placeholder="nombre@ejemplo.com"
                    class="w-full h-10 pl-10 pr-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 focus:outline-none transition-all duration-150"
                    [class.border-danger]="emailInvalid()"
                    [class.border-outline]="!emailInvalid()"
                  />
                </div>
                @if (emailInvalid()) {
                  <p class="mt-1 text-xs text-danger">
                    El correo debe incluir &#64; y un dominio válido (ej. nombre&#64;correo.com).
                  </p>
                }
              </div>

              <button
                type="submit"
                [disabled]="sending()"
                class="w-full h-10 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 disabled:opacity-75 cursor-pointer"
              >
                @if (sending()) {
                  <span>Enviando enlace...</span>
                } @else {
                  <span>Enviar enlace</span>
                  <mat-icon class="text-[18px]">arrow_forward</mat-icon>
                }
              </button>
            </form>

            <div
              role="status"
              aria-live="polite"
              class="mt-6 rounded-lg bg-secondary-fixed text-on-secondary-fixed-variant p-4 flex items-start gap-2.5"
            >
              <mat-icon class="shrink-0 mt-0.5 text-[20px]">info</mat-icon>
              <div class="space-y-2">
                <p class="text-sm">
                  @if (sent()) {
                    @if (deliveryChannel() === 'aws-ses' || deliveryChannel() === 'resend') {
                      Enviamos el enlace de recuperación a tu correo mediante
                      <strong>{{ deliveryChannel() === 'aws-ses' ? 'AWS SES' : 'Resend' }}</strong>.
                    } @else {
                      Enlace de un solo uso generado (modo de pruebas sin SMTP/SES configurado).
                    }
                  } @else {
                    Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.
                  }
                </p>
                @if (sent() && sandboxToken()) {
                  <a
                    [routerLink]="['/auth/reset-password']"
                    [queryParams]="{token: sandboxToken(), email: form.controls.email.value}"
                    class="inline-flex items-center gap-1 text-xs font-semibold text-primary-container underline hover:opacity-80"
                  >
                    <span>Abrir enlace de restablecimiento (Paso 2)</span>
                    <mat-icon class="text-[16px]">arrow_forward</mat-icon>
                  </a>
                }
              </div>
            </div>

            <div class="mt-6 pt-4 border-t border-outline-variant/60 text-center">
              <a
                routerLink="/auth/login"
                class="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:text-primary-container transition-colors duration-150"
              >
                <mat-icon class="text-[18px]">arrow_back</mat-icon>
                <span>Volver a iniciar sesión</span>
              </a>
            </div>
          </section>
        </div>
      </main>

      <footer class="py-4 px-8 text-center">
        <p class="text-xs text-on-surface-variant">
          © 2026 Clínica Veterinaria. Todos los derechos reservados.
        </p>
      </footer>
    </div>
  `,
})
export class ForgotPasswordPage {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  protected readonly store = inject(ClinicStore);

  protected readonly emailInvalid = signal(false);
  protected readonly sending = signal(false);
  protected readonly sent = signal(false);
  protected readonly deliveryChannel = signal<string | null>(null);
  protected readonly sandboxToken = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, strictEmailValidator()]],
  });

  protected onEmailInput(event: Event): void {
    sanitizeEmailInput(event, this.form.controls.email);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.emailInvalid.set(true);
      return;
    }
    this.emailInvalid.set(false);
    this.sending.set(true);
    const {email} = this.form.getRawValue();
    this.http
      .post<{
        ok: boolean;
        deliveryChannel?: string;
        resetToken?: string;
      }>('/api/auth/forgot-password', {email})
      .subscribe({
        next: (res) => {
          this.deliveryChannel.set(res.deliveryChannel ?? 'sandbox');
          this.sandboxToken.set(res.resetToken ?? null);
          this.store.requestPasswordReset(email, res.resetToken);
          this.sending.set(false);
          this.sent.set(true);
        },
        error: () => {
          this.deliveryChannel.set('sandbox');
          this.sandboxToken.set(null);
          this.store.requestPasswordReset(email);
          this.sending.set(false);
          this.sent.set(true);
        },
      });
  }
}
