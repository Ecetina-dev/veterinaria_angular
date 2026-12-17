import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {Appointment} from '../../models/clinic.models';

@Component({
  selector: 'app-appointments',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div class="flex flex-col gap-8">
      <!-- Page Header -->
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-3xl font-bold text-on-surface">Mis citas</h1>
          <p class="text-sm text-on-surface-variant mt-1">
            Consulta el estado de tus citas programadas, revisa tu historial clínico y gestiona
            tus próximas visitas.
          </p>
        </div>
        <a
          routerLink="/reservar-cita"
          class="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors duration-150 shrink-0"
        >
          <mat-icon class="text-[18px]">calendar_add_on</mat-icon>
          <span>Reservar nueva cita</span>
        </a>
      </div>

      <!-- Amber Alert Banner: Cancelaciones recientes por la clínica -->
      @if (store.clinicCancelledBanner(); as cancelled) {
        <section
          aria-label="Aviso de cancelación reciente"
          class="rounded-xl banner-warning border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-6"
        >
          <div class="flex items-start gap-3.5">
            <mat-icon class="text-warning text-2xl mt-0.5 shrink-0">warning</mat-icon>
            <div class="flex flex-col gap-1">
              <h2 class="text-base font-semibold">
                Cancelación reciente por la clínica
              </h2>
              <p class="text-sm opacity-95">
                Tu cita del <strong>{{ cancelled.fechaTexto }}</strong> para
                <strong>{{ cancelled.petName }}</strong> ({{ cancelled.serviceName }}) fue cancelada
                por la clínica.
              </p>
              @if (cancelled.motivoCancelacion) {
                <p class="text-xs opacity-90 mt-0.5">
                  <strong>Motivo:</strong> {{ cancelled.motivoCancelacion }}
                </p>
              }
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              (click)="rescheduleFor(cancelled)"
              class="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors duration-150 shrink-0 cursor-pointer"
            >
              <mat-icon class="text-[18px]">event_repeat</mat-icon>
              <span>Reagendar</span>
            </button>
            <button
              type="button"
              aria-label="Descartar aviso"
              title="Descartar aviso"
              (click)="store.dismissedClinicAlert.set(true)"
              class="w-10 h-10 rounded-lg inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <mat-icon class="text-[18px]">close</mat-icon>
            </button>
          </div>
        </section>
      }

      <!-- Tabs: Próximas e Historial -->
      <div class="flex flex-col gap-6">
        <div
          role="tablist"
          aria-label="Filtro de citas"
          class="flex items-center gap-2 border-b border-outline-variant overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'proximas'"
            (click)="activeTab.set('proximas')"
            class="px-5 py-3 text-sm font-semibold border-b-2 transition-colors duration-150 cursor-pointer"
            [class.text-primary]="activeTab() === 'proximas'"
            [class.border-primary-container]="activeTab() === 'proximas'"
            [class.text-on-surface-variant]="activeTab() !== 'proximas'"
            [class.border-transparent]="activeTab() !== 'proximas'"
          >
            Próximas ({{ store.upcomingAppointments().length }})
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'historial'"
            (click)="activeTab.set('historial')"
            class="px-5 py-3 text-sm font-semibold border-b-2 transition-colors duration-150 cursor-pointer"
            [class.text-primary]="activeTab() === 'historial'"
            [class.border-primary-container]="activeTab() === 'historial'"
            [class.text-on-surface-variant]="activeTab() !== 'historial'"
            [class.border-transparent]="activeTab() !== 'historial'"
          >
            Historial ({{ store.historyAppointments().length }})
          </button>
        </div>

        <!-- Appointment Cards List -->
        <div class="grid grid-cols-1 gap-4">
          @for (
            appt of activeTab() === 'proximas'
              ? store.upcomingAppointments()
              : store.historyAppointments();
            track appt.id
          ) {
            <article
              class="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/60 flex flex-col gap-5"
            >
              <div class="flex flex-wrap items-start justify-between gap-4">
                <div class="flex flex-col gap-1">
                  <div class="flex items-center gap-3 flex-wrap">
                    <h3 class="text-xl font-semibold text-on-surface">{{ appt.petName }}</h3>
                    <span
                      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-xs font-semibold"
                      [class]="statusClass(appt.estado)"
                    >
                      <mat-icon class="text-[14px] icon-filled">{{ statusIcon(appt.estado) }}</mat-icon>
                      <span>{{ appt.estado }}</span>
                    </span>
                  </div>
                  <p class="text-base text-on-surface-variant">{{ appt.serviceName }}</p>
                </div>
                <div class="text-right">
                  <span class="text-xs font-semibold text-on-surface-variant block">Folio</span>
                  <span class="text-sm font-semibold text-on-surface font-mono">
                    {{ appt.folio }}
                  </span>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 py-4 border-y border-outline-variant/50">
                <div class="flex flex-col gap-1">
                  <span class="text-xs font-semibold text-on-surface-variant">Fecha y hora</span>
                  <span class="text-sm text-on-surface">{{ appt.fechaTexto }}</span>
                </div>
                <div class="flex flex-col gap-1">
                  <span class="text-xs font-semibold text-on-surface-variant">Veterinario</span>
                  <span class="text-sm text-on-surface">{{ appt.veterinarioNombre }}</span>
                </div>
                <div class="flex flex-col gap-1">
                  <span class="text-xs font-semibold text-on-surface-variant">Origen de la cita</span>
                  <span class="text-sm text-on-surface">{{ appt.origen }}</span>
                </div>
                <div class="flex flex-col gap-1">
                  <span class="text-xs font-semibold text-on-surface-variant">
                    Costo / Saldo pendiente
                  </span>
                  <span class="text-sm text-on-surface tabular-nums">
                    {{ store.formatCurrency(appt.costoTotal) }} ·
                    <strong
                      [class.text-warning]="appt.saldoPendiente > 0"
                      [class.text-success]="appt.saldoPendiente === 0"
                    >
                      {{ store.formatCurrency(appt.saldoPendiente) }}
                    </strong>
                  </span>
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-end gap-3">
                <a
                  [routerLink]="['/mis-citas', appt.folio]"
                  class="inline-flex items-center justify-center h-10 px-4 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container transition-colors duration-150"
                >
                  Ver detalle
                </a>
                @if (appt.estado === 'Confirmada' || appt.estado === 'Pendiente') {
                  <button
                    type="button"
                    (click)="openCancelModal(appt)"
                    class="h-10 px-4 rounded-lg text-sm font-semibold hover:bg-error-container/40 transition-colors duration-150 bg-transparent border border-outline text-primary cursor-pointer"
                  >
                    Cancelar cita
                  </button>
                }
              </div>
            </article>
          } @empty {
            <div class="bg-surface-container-lowest rounded-xl p-10 text-center card-elevation space-y-3">
              <p class="text-base font-semibold text-on-surface">
                {{
                  activeTab() === 'proximas'
                    ? 'No tienes citas próximas programadas'
                    : 'Aún no hay citas en tu historial'
                }}
              </p>
              <a
                routerLink="/reservar-cita"
                class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold"
              >
                Reservar nueva cita
              </a>
            </div>
          }
        </div>
      </div>

      <!-- Cancel Modal -->
      @if (cancelTarget(); as target) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancelModalTitle"
        >
          <button
            type="button"
            tabindex="-1"
            aria-label="Cerrar modal"
            class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
            (click)="cancelTarget.set(null)"
          ></button>
          <div
            class="relative z-10 bg-surface-container-lowest rounded-xl w-full max-w-md p-6 shadow-xl border border-outline-variant space-y-4"
          >
            <div class="flex items-center gap-2 text-danger">
              <mat-icon>cancel</mat-icon>
              <h2 id="cancelModalTitle" class="text-lg font-semibold">
                Cancelar cita {{ target.folio }}
              </h2>
            </div>
            <p class="text-sm text-on-surface-variant">
              Vas a cancelar la cita de <strong>{{ target.petName }}</strong> ({{ target.fechaTexto }}).
              La cancelación es irreversible y requiere indicar un motivo.
            </p>
            <form [formGroup]="cancelForm" (ngSubmit)="confirmCancel()" class="space-y-4" novalidate>
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="block text-sm font-semibold text-on-surface" for="motivo">
                    Motivo de cancelación (mín. 8 caracteres) <span class="text-danger">*</span>
                  </label>
                  <span class="text-xs text-on-surface-variant tabular-nums">
                    {{ cancelForm.controls.motivo.value.length }}/240
                  </span>
                </div>
                <textarea
                  id="motivo"
                  rows="3"
                  maxlength="240"
                  formControlName="motivo"
                  placeholder="Ej. Imprevisto de horario, reagendaré para la próxima semana"
                  class="w-full px-3 py-2 rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                ></textarea>
                @if (cancelForm.controls.motivo.invalid && cancelForm.controls.motivo.touched) {
                  <p class="text-xs text-danger mt-1">
                    Indica un motivo claro de entre 8 y 240 caracteres.
                  </p>
                }
              </div>
              <div class="flex justify-end gap-3">
                <button
                  type="button"
                  (click)="cancelTarget.set(null)"
                  class="h-10 px-4 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container cursor-pointer"
                >
                  Mantener cita
                </button>
                <button
                  type="submit"
                  [disabled]="cancelForm.invalid"
                  class="h-10 px-5 rounded-lg bg-danger text-on-error text-sm font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                >
                  Confirmar cancelación
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
})
export class AppointmentsPage {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  protected readonly activeTab = signal<'proximas' | 'historial'>('proximas');
  protected readonly cancelTarget = signal<Appointment | null>(null);

  protected readonly cancelForm = this.fb.nonNullable.group({
    motivo: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(240)]],
  });

  protected statusClass(status: Appointment['estado']): string {
    switch (status) {
      case 'Confirmada':
        return 'badge-status-confirmed';
      case 'Pendiente':
        return 'badge-status-pending';
      case 'Atendida':
        return 'badge-status-attended';
      case 'Cancelada':
        return 'badge-status-cancelled';
    }
  }

  protected statusIcon(status: Appointment['estado']): string {
    switch (status) {
      case 'Confirmada':
        return 'check_circle';
      case 'Pendiente':
        return 'schedule';
      case 'Atendida':
        return 'task_alt';
      case 'Cancelada':
        return 'cancel';
    }
  }

  protected onEscape(): void {
    if (this.cancelTarget()) {
      this.cancelTarget.set(null);
    }
  }

  protected openCancelModal(appt: Appointment): void {
    this.cancelForm.reset();
    this.cancelTarget.set(appt);
  }

  protected confirmCancel(): void {
    const target = this.cancelTarget();
    if (!target || this.cancelForm.invalid) return;
    this.store.cancelAppointment(target.id, this.cancelForm.getRawValue().motivo);
    this.cancelTarget.set(null);
  }

  protected rescheduleFor(appt: Appointment): void {
    const draft = this.store.bookingDraft();
    const horaSlot = this.store.findFirstAvailableSlot(draft.veterinarioId, draft.fechaIso);
    this.store.updateBookingDraft({
      petId: appt.petId,
      serviceId: appt.serviceId,
      horaSlot,
    });
    this.router.navigate(['/reservar-cita']);
  }
}
