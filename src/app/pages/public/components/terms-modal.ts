import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {CLINIC_PUBLIC_INFO, PUBLIC_TERMS_SECTIONS} from '../public-content';

@Component({
  selector: 'app-terms-modal',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="terms-modal-title"
      >
        <button
          type="button"
          tabindex="-1"
          aria-label="Cerrar términos y condiciones"
          class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
          (click)="closed.emit()"
        ></button>

        <div
          class="relative z-10 bg-surface-container-lowest rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl border border-outline-variant"
        >
          <div class="flex items-center justify-between gap-4 px-6 py-4 border-b border-outline-variant">
            <div class="flex items-center gap-2.5 min-w-0">
              <mat-icon class="text-secondary shrink-0" aria-hidden="true">description</mat-icon>
              <div class="min-w-0">
                <h2 id="terms-modal-title" class="text-base font-semibold text-on-surface truncate">
                  Términos y condiciones de uso
                </h2>
                <p class="text-xs text-on-surface-variant">
                  {{ clinic.brandName }} · {{ clinic.city }}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Cerrar términos y condiciones"
              class="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer shrink-0"
              (click)="closed.emit()"
            >
              <mat-icon aria-hidden="true">close</mat-icon>
            </button>
          </div>

          <div class="px-6 py-5 overflow-y-auto space-y-4 text-sm text-on-surface-variant leading-relaxed">
            @for (section of sections; track section.title) {
              <div>
                <h3 class="text-sm font-semibold text-on-surface mb-1">{{ section.title }}</h3>
                <p>{{ section.body }}</p>
              </div>
            }
          </div>

          <div class="px-6 py-4 border-t border-outline-variant flex justify-end">
            <button
              type="button"
              class="min-h-[40px] px-5 rounded-lg bg-[#003366] hover:bg-[#002244] dark:bg-primary-container dark:hover:bg-primary text-white dark:text-on-primary text-sm font-semibold transition-colors cursor-pointer"
              (click)="closed.emit()"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class TermsModal {
  readonly open = input<boolean>(false);
  readonly closed = output<void>();

  protected readonly clinic = CLINIC_PUBLIC_INFO;
  protected readonly sections = PUBLIC_TERMS_SECTIONS;

  protected onEscape(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }
}
