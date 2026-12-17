import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';

@Component({
  selector: 'app-home',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- 1) Saludo -->
      <section class="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-xs font-semibold text-secondary uppercase tracking-wider mb-1">
            Portal del cliente
          </p>
          <h1 class="text-3xl font-bold text-on-surface">
            Hola, {{ store.currentUser().fullName }}
          </h1>
        </div>
        <a
          routerLink="/reservar-cita"
          class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all duration-150 whitespace-nowrap"
        >
          <mat-icon class="text-[18px]">calendar_add_on</mat-icon>
          <span>Reservar cita</span>
        </a>
      </section>

      <!-- Bento Grid Principal: Próxima cita (8 cols) + Accesos rápidos (4 cols) -->
      <div class="grid grid-cols-12 gap-6 mb-8">
        <!-- 2) Tarjeta destacada "Próxima cita" -->
        <section
          class="col-span-12 lg:col-span-8 bg-surface-container-lowest rounded-xl p-6 card-elevation flex flex-col justify-between"
        >
          @if (store.nextAppointment(); as nextAppt) {
            <div>
              <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div class="flex items-center gap-2">
                  <mat-icon class="text-secondary">event_available</mat-icon>
                  <h2 class="text-xl font-semibold text-on-surface whitespace-nowrap">
                    Próxima cita
                  </h2>
                </div>
                <div class="flex items-center gap-2 flex-wrap">
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold"
                    [class]="
                      nextAppt.estado === 'Confirmada'
                        ? 'badge-status-confirmed'
                        : 'badge-status-pending'
                    "
                  >
                    <mat-icon class="text-[15px] icon-filled">
                      {{ nextAppt.estado === 'Confirmada' ? 'check_circle' : 'schedule' }}
                    </mat-icon>
                    <span>{{ nextAppt.estado }}</span>
                  </span>
                  <span
                    class="px-2.5 py-1 rounded bg-surface-container-low text-on-surface-variant text-xs font-semibold font-mono"
                  >
                    Folio: {{ nextAppt.folio }}
                  </span>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div class="space-y-4">
                  <div>
                    <p class="text-xs font-semibold text-on-surface-variant mb-1">
                      Paciente y servicio
                    </p>
                    <p class="text-2xl font-semibold text-on-surface">{{ nextAppt.petName }}</p>
                    <p class="text-sm text-secondary font-medium">{{ nextAppt.serviceName }}</p>
                  </div>
                  <div class="flex items-center gap-2 text-on-surface-variant">
                    <mat-icon class="text-[18px] text-secondary">medical_services</mat-icon>
                    <span class="text-sm">{{ nextAppt.veterinarioNombre }}</span>
                  </div>
                </div>

                <div class="bg-surface-container-low rounded-lg p-4 flex flex-col justify-between space-y-3">
                  <div class="flex items-start gap-2.5">
                    <mat-icon class="text-[18px] text-primary-container mt-0.5">schedule</mat-icon>
                    <div>
                      <p class="text-xs font-semibold text-on-surface-variant">Fecha y hora</p>
                      <p class="text-sm text-on-surface font-medium">{{ nextAppt.fechaTexto }}</p>
                    </div>
                  </div>
                  <div class="flex items-center justify-between pt-2 border-t border-outline-variant/50">
                    <span class="text-xs text-on-surface-variant">Origen de reserva</span>
                    <span class="inline-flex items-center gap-1 text-xs font-semibold text-on-surface">
                      <mat-icon class="text-[15px]">language</mat-icon>
                      {{ nextAppt.origen }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="flex justify-end mb-4">
                <a
                  [routerLink]="['/mis-citas', nextAppt.folio]"
                  class="inline-flex items-center gap-1 text-xs font-semibold text-secondary hover:underline"
                >
                  <span>Ver detalle completo</span>
                  <mat-icon class="text-[16px]">arrow_forward</mat-icon>
                </a>
              </div>
            </div>
          } @else {
            <div class="py-8 text-center space-y-3">
              <div
                class="w-12 h-12 rounded-xl bg-surface-container-low text-on-surface-variant flex items-center justify-center mx-auto"
              >
                <mat-icon>event_busy</mat-icon>
              </div>
              <h2 class="text-lg font-semibold text-on-surface">Sin citas próximas programadas</h2>
              <p class="text-sm text-on-surface-variant max-w-md mx-auto">
                Agenda una consulta preventiva, vacunación o revisión general para cualquiera de tus
                mascotas.
              </p>
              <a
                routerLink="/reservar-cita"
                class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
              >
                <mat-icon class="text-[18px]">calendar_add_on</mat-icon>
                <span>Reservar cita</span>
              </a>
            </div>
          }

          <!-- Aviso de saldoPendiente -->
          @if (store.totalPendingBalance() > 0) {
            <div
              class="flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-lg border banner-warning"
            >
              <div class="flex items-center gap-2.5">
                <mat-icon class="text-xl shrink-0">account_balance_wallet</mat-icon>
                <p class="text-sm">
                  Tienes un saldo pendiente de
                  <strong class="font-semibold tabular-nums">
                    {{ store.formatCurrency(store.totalPendingBalance()) }}
                  </strong>
                  correspondiente a servicios previos.
                </p>
              </div>
              <a
                routerLink="/pagos"
                class="text-sm font-semibold underline hover:opacity-80 transition-opacity whitespace-nowrap"
              >
                Pagar ahora
              </a>
            </div>
          }
        </section>

        <!-- 5) Accesos rápidos -->
        <section
          class="col-span-12 lg:col-span-4 bg-surface-container-lowest rounded-xl p-6 card-elevation flex flex-col justify-between"
        >
          <div>
            <h2 class="text-xl font-semibold text-on-surface mb-4">Accesos rápidos</h2>
            <div class="grid grid-cols-2 gap-3">
              <a
                routerLink="/reservar-cita"
                class="flex flex-col items-start justify-between p-4 rounded-lg bg-surface-container-low hover:bg-secondary-fixed/50 transition-all duration-150"
              >
                <mat-icon class="text-2xl text-primary-container mb-3">calendar_add_on</mat-icon>
                <span class="text-sm font-semibold text-on-surface">Reservar cita</span>
              </a>
              <a
                routerLink="/mis-citas"
                class="flex flex-col items-start justify-between p-4 rounded-lg bg-surface-container-low hover:bg-secondary-fixed/50 transition-all duration-150"
              >
                <mat-icon class="text-2xl text-primary-container mb-3">event_note</mat-icon>
                <span class="text-sm font-semibold text-on-surface">Mis citas</span>
              </a>
              <a
                routerLink="/pagos"
                class="flex flex-col items-start justify-between p-4 rounded-lg bg-surface-container-low hover:bg-secondary-fixed/50 transition-all duration-150"
              >
                <mat-icon class="text-2xl text-primary-container mb-3">payments</mat-icon>
                <span class="text-sm font-semibold text-on-surface">Pagos</span>
              </a>
              <a
                routerLink="/perfil"
                class="flex flex-col items-start justify-between p-4 rounded-lg bg-surface-container-low hover:bg-secondary-fixed/50 transition-all duration-150"
              >
                <mat-icon class="text-2xl text-primary-container mb-3">person</mat-icon>
                <span class="text-sm font-semibold text-on-surface">Perfil</span>
              </a>
            </div>
          </div>
          <p class="text-xs text-on-surface-variant mt-4">
            Gestiona tus citas, pagos e información personal en un clic.
          </p>
        </section>
      </div>

      <!-- 3) Recordatorios + 6) Datos de la clínica -->
      <div class="grid grid-cols-12 gap-6 mb-8">
        <!-- Recordatorios -->
        <section class="col-span-12 lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 card-elevation">
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2">
              <mat-icon class="text-secondary">notifications_active</mat-icon>
              <h2 class="text-xl font-semibold text-on-surface">Recordatorios</h2>
            </div>
            <span class="text-xs text-on-surface-variant">Próximas dosis</span>
          </div>

          <div class="space-y-3">
            @for (rem of store.reminders(); track rem.id) {
              <a
                [routerLink]="['/mascotas', rem.petSlug]"
                class="flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg border border-outline-variant/60 bg-surface hover:bg-surface-container-low transition-colors"
              >
                <div class="flex items-start gap-3">
                  <div
                    class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                    [class.bg-secondary-fixed]="rem.diasRestantes <= 7"
                    [class.bg-surface-container]="rem.diasRestantes > 7"
                  >
                    <mat-icon
                      [class.text-on-secondary-fixed]="rem.diasRestantes <= 7"
                      [class.text-on-surface-variant]="rem.diasRestantes > 7"
                    >
                      {{ rem.icon }}
                    </mat-icon>
                  </div>
                  <div>
                    <div class="flex items-center gap-2 mb-0.5 text-xs font-semibold">
                      <span class="text-secondary">{{ rem.tipo }}</span>
                      <span class="text-on-surface-variant">·</span>
                      <span class="text-on-surface">{{ rem.petName }}</span>
                    </div>
                    <p class="text-sm text-on-surface font-medium">{{ rem.titulo }}</p>
                    <p class="text-xs text-on-surface-variant">
                      Fecha programada: {{ rem.fechaProgramada }}
                    </p>
                  </div>
                </div>
                <span
                  class="px-2.5 py-1 rounded text-xs font-semibold shrink-0 whitespace-nowrap"
                  [class]="rem.diasRestantes <= 7 ? 'badge-status-pending' : 'badge-status-neutral'"
                >
                  En {{ rem.diasRestantes }} días
                </span>
              </a>
            } @empty {
              <p class="text-sm text-on-surface-variant py-4 text-center">
                No hay recordatorios pendientes por el momento.
              </p>
            }
          </div>
        </section>

        <!-- Datos de la clínica -->
        <section
          class="col-span-12 lg:col-span-5 bg-surface-container-lowest rounded-xl p-6 card-elevation flex flex-col justify-between"
        >
          <div>
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 class="text-xl font-semibold text-on-surface whitespace-nowrap">
                Datos de la clínica
              </h2>
              <span
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-error-container text-on-error-container text-xs font-semibold"
              >
                <mat-icon class="text-[15px] icon-filled">emergency</mat-icon>
                Guardia de urgencias 24/7
              </span>
            </div>

            <div class="space-y-3">
              <div class="flex items-start gap-3">
                <mat-icon class="text-[18px] text-secondary mt-0.5">apartment</mat-icon>
                <div class="text-sm">
                  <p class="font-semibold text-on-surface">{{ store.activeTenant().shortName }}</p>
                  <p class="text-xs text-on-surface-variant">{{ store.activeTenant().address }}</p>
                </div>
              </div>
              <div class="flex items-start gap-3">
                <mat-icon class="text-[18px] text-secondary mt-0.5">schedule</mat-icon>
                <div class="text-sm">
                  <p class="text-on-surface">
                    <span class="font-medium">Lun - Vie:</span> 08:00 - 20:00
                  </p>
                  <p class="text-on-surface-variant">
                    <span class="font-medium">Sábado:</span> 09:00 - 15:00
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <mat-icon class="text-[18px] text-secondary">call</mat-icon>
                <span class="text-sm text-on-surface tabular-nums">{{ store.activeTenant().phone }}</span>
              </div>
              <div class="flex items-center gap-3">
                <mat-icon class="text-[18px] text-secondary">mail</mat-icon>
                <span class="text-sm text-on-surface">{{ store.activeTenant().email }}</span>
              </div>
            </div>
          </div>

          <div class="mt-4 pt-3 border-t border-outline-variant/50 flex items-center justify-between">
            <span class="text-xs text-on-surface-variant">¿Necesitas atención inmediata?</span>
            <a
              [href]="'tel:' + store.activeTenant().phone"
              class="text-sm font-semibold text-secondary hover:underline"
            >
              Llamar ahora
            </a>
          </div>
        </section>
      </div>

      <!-- 4) Resumen "Mis mascotas" -->
      <section>
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-semibold text-on-surface">Mis mascotas</h2>
          <a
            routerLink="/mascotas"
            class="inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline"
          >
            <span>Ver todas</span>
            <mat-icon class="text-[18px]">arrow_forward</mat-icon>
          </a>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (pet of store.activePets().slice(0, 4); track pet.id) {
            <a
              [routerLink]="['/mascotas', pet.slug]"
              class="bg-surface-container-lowest rounded-xl p-5 card-elevation flex items-center gap-4 hover:bg-surface-container-low transition-all duration-150"
            >
              <div
                class="w-16 h-16 rounded-xl bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center text-xl font-semibold shrink-0"
              >
                {{ pet.nombre.charAt(0).toUpperCase() }}
              </div>
              <div class="min-w-0">
                <p class="text-base font-semibold text-on-surface truncate">{{ pet.nombre }}</p>
                <p class="text-xs text-on-surface-variant truncate">
                  {{ pet.especie }} · {{ pet.raza }}
                </p>
                <p class="text-xs text-secondary mt-1 tabular-nums">
                  {{ pet.edadTexto }} · {{ pet.pesoKg }} kg
                </p>
              </div>
            </a>
          }
        </div>
      </section>
    </div>
  `,
})
export class HomePage {
  protected readonly store = inject(ClinicStore);
}
