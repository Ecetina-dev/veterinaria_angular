import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {HttpClient, HttpErrorResponse} from '@angular/common/http';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {sanitizeNoSpacesInput, strongPasswordValidator} from '../../utils/validators';

@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="bg-surface text-on-surface min-h-screen flex flex-col justify-between antialiased transition-colors duration-150"
    >
      <div class="w-full max-w-[460px] mx-auto px-4 sm:px-0 pt-4 flex justify-end">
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

      <main class="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-8">
        <header class="flex flex-col items-center text-center mb-8">
          <div
            class="w-12 h-12 rounded-lg bg-primary-container flex items-center justify-center mb-4 shadow-sm"
          >
            <mat-icon class="text-on-primary text-2xl icon-filled">pets</mat-icon>
          </div>
          <h1 class="text-xl font-semibold text-on-surface tracking-tight">Clínica Veterinaria</h1>
          <p class="text-sm text-on-surface-variant mt-1">Portal del cliente</p>
        </header>

        <section
          class="w-full max-w-[460px] bg-surface-container-lowest rounded-xl p-6 sm:p-8 card-elevation border border-outline-variant/40"
        >
          <div class="flex items-center justify-between gap-3 mb-2">
            <h2 class="text-2xl font-semibold text-on-surface">Restablecer contraseña</h2>
            <span
              class="inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold bg-secondary-fixed text-on-secondary-fixed-variant shrink-0"
            >
              Paso 2
            </span>
          </div>

          <p class="text-sm text-on-surface-variant mb-4">
            Ingresa tu nueva contraseña para recuperar el acceso a tu cuenta.
          </p>

          @if (queryEmail() || store.pendingResetEmail(); as resetEmail) {
            <div
              class="mb-5 px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant/60 flex items-center gap-2 text-xs text-on-surface-variant"
            >
              <mat-icon class="text-[16px] text-secondary shrink-0">mail</mat-icon>
              <span class="truncate">
                Restablecimiento para <strong class="text-on-surface">{{ resetEmail }}</strong>
              </span>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-5" novalidate>
            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="new-password">
                Nueva contraseña
              </label>
              <div class="relative">
                <input
                  id="new-password"
                  [type]="showNew() ? 'text' : 'password'"
                  formControlName="newPassword"
                  (input)="onNewInput($event)"
                  placeholder="Mín. 8, mayúscula y número"
                  class="w-full h-10 pl-3 pr-10 rounded-lg border bg-surface-container-lowest text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 transition-all duration-150"
                  [class.border-danger]="isNewInvalid()"
                  [class.border-outline]="!isNewInvalid()"
                />
                <button
                  type="button"
                  aria-label="Mostrar u ocultar nueva contraseña"
                  (click)="showNew.set(!showNew())"
                  class="absolute inset-y-0 right-0 flex items-center pr-3 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                >
                  <mat-icon class="text-xl">
                    {{ showNew() ? 'visibility_off' : 'visibility' }}
                  </mat-icon>
                </button>
              </div>
              @if (isNewInvalid()) {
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
                Confirmar nueva contraseña
              </label>
              <div class="relative">
                <input
                  id="confirm-password"
                  [type]="showConfirm() ? 'text' : 'password'"
                  formControlName="confirmPassword"
                  (input)="onConfirmInput($event)"
                  placeholder="Repite tu nueva contraseña"
                  class="w-full h-10 pl-3 pr-10 rounded-lg border bg-surface-container-lowest text-sm text-on-surface placeholder:text-on-surface-variant/70 focus:outline-none focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 transition-all duration-150"
                  [class.border-danger]="passwordsMismatch()"
                  [class.border-outline]="!passwordsMismatch()"
                />
                <button
                  type="button"
                  aria-label="Mostrar u ocultar confirmación de contraseña"
                  (click)="showConfirm.set(!showConfirm())"
                  class="absolute inset-y-0 right-0 flex items-center pr-3 text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                >
                  <mat-icon class="text-xl">
                    {{ showConfirm() ? 'visibility_off' : 'visibility' }}
                  </mat-icon>
                </button>
              </div>
              @if (passwordsMismatch()) {
                <p class="text-xs text-danger mt-1">Las contraseñas nuevas no coinciden.</p>
              }
            </div>

            @if (feedback()) {
              <div
                role="alert"
                class="rounded-lg px-3 py-2 text-xs font-medium"
                [class.bg-error-container]="isError()"
                [class.text-on-error-container]="isError()"
                [class.bg-secondary-fixed]="!isError()"
                [class.text-on-secondary-fixed]="!isError()"
              >
                {{ feedback() }}
              </div>
            }

            <button
              type="submit"
              class="w-full h-10 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-sm font-semibold flex items-center justify-center transition-colors duration-150 cursor-pointer"
            >
              Guardar nueva contraseña
            </button>
          </form>

          <p class="text-xs text-on-surface-variant text-center mt-4">
            Si el enlace no es válido o ya venció, solicita uno nuevo.
          </p>

          <hr class="border-t border-outline-variant my-6" />

          <div class="text-center">
            <a
              routerLink="/auth/login"
              class="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:text-on-secondary-fixed-variant transition-colors duration-150"
            >
              <mat-icon class="text-[18px]">arrow_back</mat-icon>
              <span>Volver a iniciar sesión</span>
            </a>
          </div>
        </section>
      </main>

      <footer class="py-6 px-8 text-center">
        <p class="text-xs text-on-surface-variant">
          © 2026 Clínica Veterinaria. Todos los derechos reservados.
        </p>
      </footer>
    </div>
  `,
})
export class ResetPasswordPage {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  protected readonly showNew = signal(false);
  protected readonly showConfirm = signal(false);
  protected readonly submitted = signal(false);
  protected readonly feedback = signal<string | null>(null);
  protected readonly isError = signal(false);
  protected readonly queryToken = signal<string | null>(null);
  protected readonly queryEmail = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    newPassword: ['', [Validators.required, strongPasswordValidator()]],
    confirmPassword: ['', [Validators.required]],
  });

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const token = params.get('token')?.trim() || null;
      const email = params.get('email')?.trim().toLowerCase() || null;
      if (token) this.queryToken.set(token);
      if (email) this.queryEmail.set(email);
    });
  }

  protected isNewInvalid(): boolean {
    const c = this.form.controls.newPassword;
    return c.invalid && (c.touched || this.submitted());
  }

  protected passwordsMismatch(): boolean {
    const n = this.form.controls.newPassword.value;
    const c = this.form.controls.confirmPassword.value;
    return Boolean(c) && n !== c;
  }

  protected onNewInput(event: Event): void {
    sanitizeNoSpacesInput(event, this.form.controls.newPassword, 64);
  }

  protected onConfirmInput(event: Event): void {
    sanitizeNoSpacesInput(event, this.form.controls.confirmPassword, 64);
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.feedback.set(null);
    this.form.markAllAsTouched();

    const {newPassword, confirmPassword} = this.form.getRawValue();
    if (this.form.controls.newPassword.invalid) {
      this.isError.set(true);
      this.feedback.set(
        'La contraseña debe tener 8+ caracteres con mayúscula, minúscula y número.',
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      this.isError.set(true);
      this.feedback.set('Las contraseñas nuevas no coinciden.');
      return;
    }

    this.http
      .post('/api/auth/reset-password', {
        token: this.queryToken() || this.store.pendingResetToken(),
        email:
          this.queryEmail() || this.store.pendingResetEmail() || this.store.currentUser().email,
        newPassword,
      })
      .subscribe({
        next: () => {
          this.isError.set(false);
          this.feedback.set('Contraseña actualizada correctamente. Redirigiendo...');
          this.store.resetPassword();
          setTimeout(() => {
            this.router.navigate(['/auth/login']);
          }, 600);
        },
        error: (err: HttpErrorResponse) => {
          this.isError.set(true);
          const apiErr = (err.error as {error?: string} | null)?.error;
          this.feedback.set(apiErr || 'No se pudo restablecer la contraseña.');
        },
      });
  }
}
