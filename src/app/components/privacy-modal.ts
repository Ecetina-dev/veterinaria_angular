import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../services/clinic-store';

@Component({
  selector: 'app-privacy-modal',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (store.privacyModalOpen()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-modal-title"
      >
        <button
          type="button"
          tabindex="-1"
          aria-label="Cerrar aviso de privacidad"
          class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
          (click)="store.closePrivacyModal()"
        ></button>
        <div
          class="relative z-10 bg-surface-container-lowest rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl border border-outline-variant"
        >
          <div class="flex items-center justify-between px-6 py-4 border-b border-outline-variant">
            <div class="flex items-center gap-2.5">
              <mat-icon class="text-primary-container">shield_person</mat-icon>
              <div>
                <h2 id="privacy-modal-title" class="text-base font-semibold text-on-surface">
                  Aviso de Privacidad Integral
                </h2>
                <p class="text-xs text-on-surface-variant">Versión 2.2 · Vigente 2026</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Cerrar aviso de privacidad"
              class="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              (click)="store.closePrivacyModal()"
            >
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <div class="px-6 py-5 overflow-y-auto space-y-4 text-sm text-on-surface-variant leading-relaxed">
            <p>
              <strong class="text-on-surface">Clínica Veterinaria</strong>, con domicilio en Av.
              Presidente Masaryk 412, Col. Polanco, Ciudad de México, C.P. 11560, es responsable del
              tratamiento, resguardo y confidencialidad de los datos personales que nos proporcionas
              como tutor responsable.
            </p>
            <div>
              <h3 class="text-sm font-semibold text-on-surface mb-1">1. Datos personales recabados</h3>
              <p>
                Recabamos tu nombre completo, correo electrónico, teléfono de contacto, domicilio de
                facturación, así como la información clínica, vacunas, historial médico y datos de
                identificación de tus mascotas.
              </p>
            </div>
            <div>
              <h3 class="text-sm font-semibold text-on-surface mb-1">2. Finalidades del tratamiento</h3>
              <p>
                Tus datos se utilizan exclusivamente para gestionar tu cuenta del portal, agendar y
                confirmar citas médicas veterinarias, mantener actualizado el expediente clínico de
                tus pacientes, enviar recordatorios preventivos y emitir comprobantes fiscales.
              </p>
            </div>
            <div>
              <h3 class="text-sm font-semibold text-on-surface mb-1">3. Derechos ARCO y contacto</h3>
              <p>
                No compartimos tu información con terceros sin consentimiento expreso, salvo
                requerimiento legal aplicable. Puedes ejercer tus derechos de Acceso, Rectificación,
                Cancelación u Oposición directamente desde tu perfil o escribiendo a
                <span class="font-medium text-secondary">privacidad&#64;clinicalvet.com</span>.
              </p>
            </div>
          </div>

          <div class="px-6 py-4 border-t border-outline-variant flex justify-end">
            <button
              type="button"
              class="h-10 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
              (click)="store.closePrivacyModal()"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class PrivacyModal {
  protected readonly store = inject(ClinicStore);

  protected onEscape(): void {
    if (this.store.privacyModalOpen()) {
      this.store.closePrivacyModal();
    }
  }
}
