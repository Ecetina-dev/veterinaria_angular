import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {Receipt} from '../../models/clinic.models';
import {ClinicStore} from '../../services/clinic-store';
import {StripeCheckoutModal} from '../../components/stripe-checkout-modal';

@Component({
  selector: 'app-appointment-detail',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, StripeCheckoutModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div>
      <!-- Breadcrumbs & Back Button -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
        <nav aria-label="Migas de pan" class="flex items-center gap-2 text-sm text-on-surface-variant">
          <a routerLink="/mis-citas" class="hover:text-secondary transition-colors">Mis citas</a>
          <mat-icon class="text-[16px] text-outline">chevron_right</mat-icon>
          <span class="text-on-surface font-medium">Detalle de cita</span>
        </nav>

        <a
          routerLink="/mis-citas"
          class="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-outline bg-transparent text-primary text-sm font-semibold hover:bg-surface-container transition-all duration-150"
        >
          <mat-icon class="text-[18px]">arrow_back</mat-icon>
          <span>Volver a Mis citas</span>
        </a>
      </div>

      @if (appointment(); as appt) {
        <div>
          <!-- Page Title, Folio & Status Chip -->
          <div class="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div>
              <h1 class="text-3xl font-bold text-on-surface mb-2">Detalle de cita</h1>
              <div class="flex flex-wrap items-center gap-3">
                <span
                  class="inline-flex items-center px-3 py-1 rounded bg-surface-container-high text-on-surface text-sm font-semibold font-mono"
                >
                  Folio: {{ appt.folio }}
                </span>
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-sm font-semibold"
                  [class]="statusClass(appt.estado)"
                >
                  <mat-icon class="text-[16px] icon-filled">
                    {{ statusIcon(appt.estado) }}
                  </mat-icon>
                  <span>{{ appt.estado }}</span>
                </span>
              </div>
            </div>
          </div>

          <!-- Main Appointment Information Card -->
          <section class="bg-surface-container-lowest rounded-xl p-6 card-elevation mb-8">
            <!-- Section 1: Información general -->
            <div class="mb-6">
              <h2 class="text-xl font-semibold text-on-surface mb-5">Información general</h2>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5">
                <div>
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">Paciente</p>
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-sm text-on-surface font-medium">
                      {{ appt.petName }} ({{ appt.petSummary }})
                    </span>
                    @if (petSlug(); as slug) {
                      <a
                        [routerLink]="['/mascotas', slug]"
                        class="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline"
                      >
                        <span>Ver ficha de la mascota</span>
                        <mat-icon class="text-[16px]">open_in_new</mat-icon>
                      </a>
                    }
                  </div>
                </div>

                <div>
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">Servicio</p>
                  <p class="text-sm text-on-surface font-medium">
                    {{ appt.serviceName }}
                    <span class="text-on-surface-variant font-normal">
                      (Duración: {{ appt.duracionMin }} min)
                    </span>
                  </p>
                </div>

                <div>
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">
                    Veterinario asignado
                  </p>
                  <p class="text-sm text-on-surface font-medium">
                    {{ appt.veterinarioNombre }}
                    <span class="text-on-surface-variant font-normal">
                      ({{ appt.veterinarioEspecialidad }})
                    </span>
                  </p>
                </div>

                <div>
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">Fecha y hora</p>
                  <p class="text-sm text-on-surface font-medium">{{ appt.fechaTexto }}</p>
                  <p class="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1">
                    <mat-icon class="text-[15px]">schedule</mat-icon>
                    <span>Llegar 10 minutos antes</span>
                  </p>
                </div>

                <div>
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">Origen de la cita</p>
                  <p class="text-sm text-on-surface font-medium">{{ appt.origen }}</p>
                </div>

                @if (appt.motivoCancelacion) {
                  <div>
                    <p class="text-xs font-semibold text-danger mb-1">Motivo de cancelación</p>
                    <p class="text-sm text-on-surface">{{ appt.motivoCancelacion }}</p>
                  </div>
                }
              </div>
            </div>

            <hr class="border-t border-outline-variant my-6" />

            <!-- Section 2: Resumen económico -->
            <div class="mb-6">
              <h2 class="text-xl font-semibold text-on-surface mb-5">Resumen económico</h2>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
                <div class="p-4 rounded-lg bg-surface-container-low">
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">
                    Costo total del servicio
                  </p>
                  <p class="text-xl font-semibold text-on-surface tabular-nums">
                    {{ store.formatCurrency(appt.costoTotal) }}
                  </p>
                </div>
                <div class="p-4 rounded-lg bg-surface-container-low">
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">Pagado a cuenta</p>
                  <p class="text-xl font-semibold text-on-surface tabular-nums">
                    {{ store.formatCurrency(appt.pagadoACuenta) }}
                  </p>
                </div>
                <div class="p-4 rounded-lg bg-surface-container-low">
                  <p class="text-xs font-semibold text-on-surface-variant mb-1">Saldo pendiente</p>
                  <p
                    class="text-xl font-semibold tabular-nums"
                    [class.text-primary]="appt.saldoPendiente > 0"
                    [class.text-success]="appt.saldoPendiente === 0"
                  >
                    {{ store.formatCurrency(appt.saldoPendiente) }}
                  </p>
                </div>
              </div>

              @if (appt.saldoPendiente > 0 && appt.estado !== 'Cancelada') {
                <div
                  class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border banner-warning"
                >
                  <div class="flex items-center gap-3">
                    <mat-icon class="text-[20px] shrink-0">info</mat-icon>
                    <p class="text-sm font-medium">
                      El saldo pendiente se liquida en recepción al momento de tu llegada
                    </p>
                  </div>
                  <button
                    type="button"
                    (click)="payBalance(appt.id)"
                    class="h-10 px-4 rounded-lg bg-primary-container text-on-primary text-xs font-semibold hover:bg-primary transition-colors cursor-pointer"
                  >
                    Liquidar saldo ahora
                  </button>
                </div>
              }
            </div>

            <hr class="border-t border-outline-variant my-6" />

            <!-- Section 3: Sede de atención -->
            <div>
              <h2 class="text-xl font-semibold text-on-surface mb-4">Sede de atención</h2>
              <div class="flex items-start gap-3">
                <mat-icon class="text-[22px] text-secondary mt-0.5 shrink-0">location_on</mat-icon>
                <div>
                  <p class="text-sm text-on-surface font-medium">
                    Clínica Veterinaria — Sede Central Polanco
                  </p>
                  <p class="text-sm text-on-surface-variant">
                    Av. Presidente Masaryk 412, Col. Polanco, Ciudad de México.
                  </p>
                  <p class="text-sm text-on-surface-variant mt-1">Tel: +52 55 4123 8900</p>
                </div>
              </div>
            </div>
          </section>

          <!-- Bottom Actions Block -->
          <div class="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              (click)="store.downloadCalendarIcs(appt)"
              class="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-outline bg-transparent text-primary text-sm font-semibold hover:bg-surface-container transition-all duration-150 cursor-pointer"
            >
              <mat-icon class="text-[18px]">calendar_today</mat-icon>
              <span>Agregar al calendario</span>
            </button>

            @if (appt.estado === 'Confirmada' || appt.estado === 'Pendiente') {
              <div class="flex flex-col items-end gap-1.5">
                <button
                  type="button"
                  (click)="cancelModalOpen.set(true)"
                  class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-danger text-on-error text-sm font-semibold hover:opacity-90 transition-all duration-150 cursor-pointer"
                >
                  <mat-icon class="text-[18px]">cancel</mat-icon>
                  <span>Cancelar cita</span>
                </button>
                <p class="text-xs text-on-surface-variant">
                  La cancelación es irreversible y requiere indicar un motivo.
                </p>
              </div>
            }
          </div>
        </div>

        @if (cancelModalOpen()) {
          <div
            class="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancelDetailModalTitle"
          >
            <button
              type="button"
              tabindex="-1"
              aria-label="Cerrar modal"
              class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
              (click)="cancelModalOpen.set(false)"
            ></button>
            <div
              class="relative z-10 bg-surface-container-lowest rounded-xl w-full max-w-md p-6 shadow-xl border border-outline-variant space-y-4"
            >
              <div class="flex items-center gap-2 text-danger">
                <mat-icon>cancel</mat-icon>
                <h2 id="cancelDetailModalTitle" class="text-lg font-semibold">
                  Cancelar cita {{ appt.folio }}
                </h2>
              </div>
              <p class="text-sm text-on-surface-variant">
                Indica el motivo por el cual deseas cancelar esta cita médica. Esta acción es
                irreversible.
              </p>
              <form
                [formGroup]="cancelForm"
                (ngSubmit)="confirmCancel(appt.id)"
                class="space-y-4"
                novalidate
              >
                <div>
                  <div class="flex items-center justify-between mb-1.5">
                    <label class="block text-xs font-semibold text-on-surface" for="motivoDetalle">
                      Motivo (mínimo 8 caracteres) <span class="text-danger">*</span>
                    </label>
                    <span class="text-xs text-on-surface-variant tabular-nums">
                      {{ cancelForm.controls.motivo.value.length }}/240
                    </span>
                  </div>
                  <textarea
                    id="motivoDetalle"
                    rows="3"
                    maxlength="240"
                    formControlName="motivo"
                    placeholder="Motivo de cancelación..."
                    class="w-full px-3 py-2 rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  ></textarea>
                  @if (cancelForm.controls.motivo.invalid && cancelForm.controls.motivo.touched) {
                    <p class="text-xs text-danger mt-1">
                      Indica un motivo de entre 8 y 240 caracteres.
                    </p>
                  }
                </div>
                <div class="flex justify-end gap-3">
                  <button
                    type="button"
                    (click)="cancelModalOpen.set(false)"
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
      } @else {
        <div class="bg-surface-container-lowest rounded-xl p-10 text-center card-elevation space-y-4">
          <h1 class="text-xl font-semibold text-on-surface">Cita no encontrada</h1>
          <a
            routerLink="/mis-citas"
            class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold"
          >
            Volver a Mis citas
          </a>
        </div>
      }

      <app-stripe-checkout-modal (paymentCompleted)="onStripePaid($event)" />
    </div>
  `,
})
export class AppointmentDetailPage {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly store = inject(ClinicStore);

  private readonly idParam = signal<string>(this.route.snapshot.paramMap.get('id') ?? '');
  protected readonly cancelModalOpen = signal(false);

  protected readonly appointment = computed(() =>
    this.store.getAppointmentByIdOrFolio(this.idParam()),
  );

  protected readonly petSlug = computed(() => {
    const appt = this.appointment();
    if (!appt) return null;
    return this.store.pets().find((p) => p.id === appt.petId)?.slug ?? null;
  });

  protected readonly cancelForm = this.fb.nonNullable.group({
    motivo: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(240)]],
  });

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.idParam.set(params.get('id') ?? '');
    });
  }

  protected statusClass(status: string): string {
    switch (status) {
      case 'Confirmada':
        return 'badge-status-confirmed';
      case 'Pendiente':
        return 'badge-status-pending';
      case 'Atendida':
        return 'badge-status-attended';
      default:
        return 'badge-status-cancelled';
    }
  }

  protected statusIcon(status: string): string {
    switch (status) {
      case 'Confirmada':
        return 'check_circle';
      case 'Pendiente':
        return 'schedule';
      case 'Atendida':
        return 'task_alt';
      default:
        return 'cancel';
    }
  }

  protected onEscape(): void {
    if (this.cancelModalOpen()) {
      this.cancelModalOpen.set(false);
    }
  }

  protected payBalance(apptId: string): void {
    this.store.openStripeCheckout(apptId);
  }

  protected onStripePaid(receipt: Receipt): void {
    this.router.navigate(['/pagos', receipt.folio]);
  }

  protected confirmCancel(apptId: string): void {
    if (this.cancelForm.invalid) {
      this.cancelForm.markAllAsTouched();
      return;
    }
    this.store.cancelAppointment(apptId, this.cancelForm.getRawValue().motivo);
    this.cancelModalOpen.set(false);
  }
}
