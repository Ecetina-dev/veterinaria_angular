import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {CLINIC_PUBLIC_INFO} from '../public-content';

@Component({
  selector: 'app-public-footer',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="bg-surface-container-lowest border-t border-outline-variant/60 text-on-surface-variant">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          <!-- Brand info -->
          <div class="space-y-4">
            <a routerLink="/" class="inline-flex items-center gap-2.5 rounded-lg">
              <span
                class="w-8 h-8 rounded-lg bg-[#003366] dark:bg-primary-container text-white dark:text-on-primary flex items-center justify-center shrink-0"
              >
                <mat-icon class="text-[20px]" aria-hidden="true">pets</mat-icon>
              </span>
              <span class="text-base font-semibold text-primary tracking-tight">
                {{ clinic.shortName }}
              </span>
            </a>
            <p class="text-sm text-on-surface-variant leading-relaxed">
              Medicina preventiva, diagnóstico avanzado y estética canina y felina profesional con
              la calidez que tu compañero merece.
            </p>
            <div class="pt-1">
              <a
                [href]="clinic.whatsappHref"
                rel="noopener noreferrer"
                target="_blank"
                class="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg bg-surface-container-low border border-outline-variant hover:border-secondary text-xs font-semibold text-on-surface transition-colors whitespace-nowrap"
              >
                <mat-icon class="text-[18px] text-success" aria-hidden="true">forum</mat-icon>
                <span>Escríbenos por WhatsApp</span>
              </a>
            </div>
          </div>

          <!-- Location & contact -->
          <div class="space-y-3">
            <h2 class="text-sm font-semibold text-primary">Ubicación y contacto</h2>
            <address class="not-italic space-y-2.5 text-sm">
              <div class="flex items-start gap-2.5">
                <mat-icon class="text-[20px] text-on-surface-variant shrink-0 mt-0.5" aria-hidden="true">
                  pin_drop
                </mat-icon>
                <span>{{ clinic.address }}</span>
              </div>
              <div class="flex items-center gap-2.5">
                <mat-icon class="text-[20px] text-on-surface-variant shrink-0" aria-hidden="true">
                  call
                </mat-icon>
                <a [href]="clinic.phoneHref" class="hover:text-primary transition-colors tabular-nums">
                  {{ clinic.phoneDisplay }}
                </a>
              </div>
              <div class="flex items-center gap-2.5">
                <mat-icon class="text-[20px] text-on-surface-variant shrink-0" aria-hidden="true">
                  mail
                </mat-icon>
                <a [href]="clinic.emailHref" class="hover:text-primary transition-colors break-all">
                  {{ clinic.email }}
                </a>
              </div>
            </address>
          </div>

          <!-- Hours -->
          <div class="space-y-3">
            <h2 class="text-sm font-semibold text-primary">Horario de atención</h2>
            <div class="space-y-3 text-sm">
              <div class="flex items-start gap-2.5">
                <mat-icon class="text-[20px] text-on-surface-variant shrink-0 mt-0.5" aria-hidden="true">
                  schedule
                </mat-icon>
                <div>
                  <p class="font-semibold text-on-surface">{{ clinic.scheduleDays }}</p>
                  <p class="text-on-surface-variant tabular-nums">{{ clinic.scheduleHours }}</p>
                </div>
              </div>
              <div class="pt-3 border-t border-outline-variant/40">
                <p class="text-xs font-semibold text-on-surface flex items-center gap-1.5">
                  <mat-icon class="text-[16px] text-secondary" aria-hidden="true">emergency</mat-icon>
                  <span>{{ clinic.emergencyTitle }}</span>
                </p>
                <p class="text-xs text-on-surface-variant mt-1">{{ clinic.emergencyNote }}</p>
              </div>
            </div>
          </div>

          <!-- Secondary navigation -->
          <nav aria-label="Enlaces de interés" class="space-y-3">
            <h2 class="text-sm font-semibold text-primary">Enlaces de interés</h2>
            <ul class="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  (click)="openPrivacy.emit()"
                  class="hover:text-primary transition-colors inline-flex items-center gap-1.5 min-h-[32px] cursor-pointer"
                >
                  <mat-icon class="text-[16px] text-on-surface-variant" aria-hidden="true">
                    chevron_right
                  </mat-icon>
                  <span>Aviso de privacidad</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  (click)="openTerms.emit()"
                  class="hover:text-primary transition-colors inline-flex items-center gap-1.5 min-h-[32px] cursor-pointer"
                >
                  <mat-icon class="text-[16px] text-on-surface-variant" aria-hidden="true">
                    chevron_right
                  </mat-icon>
                  <span>Términos y condiciones</span>
                </button>
              </li>
              <li>
                <a
                  [routerLink]="isAuthenticated() ? '/inicio' : '/auth/login'"
                  class="hover:text-primary transition-colors inline-flex items-center gap-1.5 min-h-[32px]"
                >
                  <mat-icon class="text-[16px] text-on-surface-variant" aria-hidden="true">
                    chevron_right
                  </mat-icon>
                  <span>{{ isAuthenticated() ? 'Ir a mi portal' : 'Portal de pacientes' }}</span>
                </a>
              </li>
              <li>
                <a
                  href="#app-movil"
                  class="hover:text-primary transition-colors inline-flex items-center gap-1.5 min-h-[32px]"
                >
                  <mat-icon class="text-[16px] text-on-surface-variant" aria-hidden="true">
                    chevron_right
                  </mat-icon>
                  <span>Descargar app móvil</span>
                </a>
              </li>
              <li>
                <a
                  href="#preguntas"
                  class="hover:text-primary transition-colors inline-flex items-center gap-1.5 min-h-[32px]"
                >
                  <mat-icon class="text-[16px] text-on-surface-variant" aria-hidden="true">
                    chevron_right
                  </mat-icon>
                  <span>Preguntas frecuentes</span>
                </a>
              </li>
            </ul>
          </nav>
        </div>

        <!-- Bottom copyright bar -->
        <div
          class="pt-8 mt-10 border-t border-outline-variant/40 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant"
        >
          <p class="text-center sm:text-left">
            © {{ clinic.copyrightYear }} {{ clinic.brandName }}. Todos los derechos reservados.
            {{ clinic.city }}, {{ clinic.country }}.
          </p>
          <button
            type="button"
            (click)="toggleTheme.emit()"
            [attr.aria-pressed]="isDarkMode()"
            [attr.aria-label]="isDarkMode() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
            class="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-outline-variant hover:bg-surface-container text-on-surface-variant hover:text-on-surface font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <mat-icon class="text-[16px]" aria-hidden="true">
              {{ isDarkMode() ? 'light_mode' : 'dark_mode' }}
            </mat-icon>
            <span>{{ isDarkMode() ? 'Modo claro' : 'Modo oscuro' }}</span>
          </button>
        </div>
      </div>
    </footer>
  `,
})
export class PublicFooter {
  readonly isAuthenticated = input<boolean>(false);
  readonly isDarkMode = input<boolean>(false);
  readonly openPrivacy = output<void>();
  readonly openTerms = output<void>();
  readonly toggleTheme = output<void>();

  protected readonly clinic = CLINIC_PUBLIC_INFO;
}
