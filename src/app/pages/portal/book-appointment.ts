import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ALL_TIME_SLOTS, ClinicStore} from '../../services/clinic-store';
import {Appointment} from '../../models/clinic.models';

interface CalendarDay {
  day: number | null;
  iso: string;
  disabled: boolean;
}

@Component({
  selector: 'app-book-appointment',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- Page Header -->
      <div class="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          @if (step() === 3) {
            <div class="flex items-center gap-2 text-on-surface-variant text-xs mb-1">
              <span>Reservar cita</span>
              <mat-icon class="text-[16px]">chevron_right</mat-icon>
              <span class="text-primary font-semibold">Paso 3: Confirmación</span>
            </div>
          } @else if (step() === 2) {
            <p class="text-xs font-semibold text-secondary mb-1">Reserva en línea</p>
          }
          <h1 class="text-3xl font-bold text-on-surface">
            {{ step() === 3 ? 'Confirmar reservación de cita' : 'Reservar cita' }}
          </h1>
          <p class="text-sm text-on-surface-variant mt-1">
            @if (step() === 1) {
              Selecciona el paciente y el servicio clínico que deseas agendar.
            } @else if (step() === 2) {
              Elige el veterinario, fecha y horario disponible para la consulta.
            } @else {
              Revisa los detalles de tu cita médica veterinaria antes de confirmarla.
            }
          </p>
        </div>

        @if (step() >= 2 && selectedPet() && selectedService()) {
          <div
            class="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-container-low text-on-surface-variant text-xs"
          >
            <mat-icon class="text-[18px] text-secondary">pets</mat-icon>
            <span>
              Paciente:
              <strong class="text-on-surface font-semibold">
                {{ selectedPet()!.nombre }} ({{ selectedPet()!.especie }})
              </strong>
              · {{ selectedService()!.nombre }}
            </span>
          </div>
        }
      </div>

      <!-- 3-Step Progress Indicator -->
      <nav
        aria-label="Progreso de reserva"
        class="mb-8 bg-surface-container-lowest rounded-xl p-4 sm:p-5 card-elevation border border-outline-variant/60"
      >
        <ol class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <!-- Step 1 -->
          <li class="flex items-center gap-3" [class.opacity-60]="step() < 1">
            @if (step() > 1 && !confirmedAppointment()) {
              <button
                type="button"
                (click)="step.set(1)"
                class="flex items-center gap-3 text-left group cursor-pointer"
              >
                <div
                  class="w-8 h-8 rounded-full bg-success text-on-primary flex items-center justify-center shrink-0 group-hover:opacity-90"
                >
                  <mat-icon class="text-[18px]">check</mat-icon>
                </div>
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-success">Paso 1 · Completado</p>
                  <p class="text-sm font-semibold text-on-surface group-hover:text-primary truncate">
                    Mascota y servicio
                  </p>
                </div>
              </button>
            } @else if (step() > 1) {
              <div
                class="w-8 h-8 rounded-full bg-success text-on-primary flex items-center justify-center shrink-0"
              >
                <mat-icon class="text-[18px]">check</mat-icon>
              </div>
              <div class="min-w-0">
                <p class="text-xs font-semibold text-success">Paso 1 · Completado</p>
                <p class="text-sm font-semibold text-on-surface truncate">Mascota y servicio</p>
              </div>
            } @else {
              <span
                class="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-sm font-semibold shrink-0 ring-4 ring-primary-fixed"
              >
                1
              </span>
              <div class="min-w-0">
                <p class="text-sm font-semibold text-primary truncate">1. Mascota y servicio</p>
                <p class="text-xs text-secondary">Paso actual</p>
              </div>
            }
          </li>

          <!-- Step 2 -->
          <li class="flex items-center gap-3" [class.opacity-60]="step() < 2">
            @if (step() > 2 && !confirmedAppointment()) {
              <button
                type="button"
                (click)="step.set(2)"
                class="flex items-center gap-3 text-left group cursor-pointer"
              >
                <div
                  class="w-8 h-8 rounded-full bg-success text-on-primary flex items-center justify-center shrink-0 group-hover:opacity-90"
                >
                  <mat-icon class="text-[18px]">check</mat-icon>
                </div>
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-success">Paso 2 · Completado</p>
                  <p class="text-sm font-semibold text-on-surface group-hover:text-primary truncate">
                    Veterinario y fecha
                  </p>
                </div>
              </button>
            } @else if (step() > 2) {
              <div
                class="w-8 h-8 rounded-full bg-success text-on-primary flex items-center justify-center shrink-0"
              >
                <mat-icon class="text-[18px]">check</mat-icon>
              </div>
              <div class="min-w-0">
                <p class="text-xs font-semibold text-success">Paso 2 · Completado</p>
                <p class="text-sm font-semibold text-on-surface truncate">Veterinario y fecha</p>
              </div>
            } @else if (step() === 2) {
              <span
                class="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-sm font-semibold shrink-0 ring-4 ring-primary-fixed"
              >
                2
              </span>
              <div class="min-w-0">
                <p class="text-xs font-semibold text-secondary">Paso 2 · En curso</p>
                <p class="text-sm font-semibold text-primary truncate">Veterinario y fecha</p>
              </div>
            } @else {
              <span
                class="w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center text-sm font-semibold shrink-0"
              >
                2
              </span>
              <div class="min-w-0">
                <p class="text-sm font-semibold text-on-surface-variant truncate">
                  2. Veterinario y fecha
                </p>
                <p class="text-xs text-on-surface-variant">Siguiente</p>
              </div>
            }
          </li>

          <!-- Step 3 -->
          <li class="flex items-center gap-3" [class.opacity-60]="step() < 3">
            @if (step() === 3) {
              <span
                class="w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-sm font-semibold shrink-0 ring-4 ring-primary-fixed"
              >
                3
              </span>
              <div class="min-w-0">
                <p class="text-xs font-semibold text-secondary">Paso 3 · Actual</p>
                <p class="text-sm font-semibold text-primary truncate">Confirmación</p>
              </div>
            } @else {
              <span
                class="w-8 h-8 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center text-sm font-semibold shrink-0"
              >
                3
              </span>
              <div class="min-w-0">
                <p class="text-sm font-semibold text-on-surface-variant truncate">
                  3. Confirmación
                </p>
                <p class="text-xs text-on-surface-variant">Resumen final</p>
              </div>
            }
          </li>
        </ol>
      </nav>

      <!-- STEP 1: Mascota y Servicio -->
      @if (step() === 1) {
        <div>
          <!-- Section 1: Selección de mascota -->
          <section aria-labelledby="sec-mascota" class="mb-10">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 id="sec-mascota" class="text-xl font-semibold text-on-surface">
                  1. Selecciona tu mascota
                </h2>
                <p class="text-sm text-on-surface-variant">
                  Elige el paciente que asistirá a la consulta.
                </p>
              </div>
              @if (selectedPet(); as pet) {
                <span
                  class="px-3 py-1 rounded bg-primary-fixed text-on-primary-fixed text-xs font-semibold"
                >
                  Mascota: {{ pet.nombre }}
                </span>
              }
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              @for (pet of store.activePets(); track pet.id) {
                @let isSelected = store.bookingDraft().petId === pet.id;
                <button
                  type="button"
                  (click)="selectPet(pet.id)"
                  class="text-left rounded-xl p-5 shadow-sm transition-all duration-150 flex items-center gap-4 cursor-pointer"
                  [class.bg-surface-container-lowest]="true"
                  [class.border-primary-container]="isSelected"
                  [class.ring-2]="isSelected"
                  [class.ring-primary-container]="isSelected"
                  [class.border]="true"
                  [class.border-outline-variant]="!isSelected"
                >
                  <div
                    class="w-12 h-12 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0"
                  >
                    <mat-icon>pets</mat-icon>
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="text-base font-semibold text-on-surface truncate">{{ pet.nombre }}</p>
                    <p class="text-xs text-on-surface-variant truncate">
                      {{ pet.especie }} · {{ pet.raza }}
                    </p>
                  </div>
                  <mat-icon
                    [class.text-primary-container]="isSelected"
                    [class.icon-filled]="isSelected"
                    [class.text-outline-variant]="!isSelected"
                  >
                    {{ isSelected ? 'check_circle' : 'radio_button_unchecked' }}
                  </mat-icon>
                </button>
              } @empty {
                <div
                  class="md:col-span-3 rounded-xl bg-surface-container-lowest border border-outline-variant p-6 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <p class="text-sm font-semibold text-on-surface">
                      No tienes mascotas activas registradas
                    </p>
                    <p class="text-xs text-on-surface-variant mt-0.5">
                      Agrega primero una mascota a tu perfil para poder agendar una consulta.
                    </p>
                  </div>
                  <a
                    routerLink="/mascotas/nueva"
                    class="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
                  >
                    <mat-icon class="text-[18px]">add</mat-icon>
                    <span>Agregar mascota</span>
                  </a>
                </div>
              }
            </div>
          </section>

          <!-- Section 2: Selección de servicio agrupado por categoría -->
          <section aria-labelledby="sec-servicio" class="mb-10">
            <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <h2 id="sec-servicio" class="text-xl font-semibold text-on-surface">
                  2. Selecciona el servicio
                </h2>
                <p class="text-sm text-on-surface-variant">
                  Servicios clínicos agrupados por categoría.
                </p>
              </div>
              @if (selectedService(); as srv) {
                <span
                  class="px-3 py-1 rounded bg-primary-fixed text-on-primary-fixed text-xs font-semibold"
                >
                  Servicio: {{ srv.nombre }}
                </span>
              }
            </div>

            @for (cat of serviceCategories; track cat.key) {
              <div class="mb-8">
                <h3 class="text-base font-semibold text-on-surface-variant mb-3 flex items-center gap-2">
                  <mat-icon class="text-[20px] text-secondary">{{ cat.icon }}</mat-icon>
                  <span>{{ cat.label }}</span>
                </h3>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  @for (srv of servicesByCategory(cat.key); track srv.id) {
                    @let srvSelected = store.bookingDraft().serviceId === srv.id;
                    <button
                      type="button"
                      (click)="selectService(srv.id)"
                      class="text-left bg-surface-container-lowest rounded-xl p-6 shadow-sm transition-all duration-150 flex flex-col justify-between gap-4 cursor-pointer"
                      [class.border]="true"
                      [class.border-primary-container]="srvSelected"
                      [class.ring-2]="srvSelected"
                      [class.ring-primary-container]="srvSelected"
                      [class.border-outline-variant]="!srvSelected"
                    >
                      <div class="flex items-start justify-between gap-3">
                        <div>
                          <p class="text-base font-semibold text-on-surface mb-1">{{ srv.nombre }}</p>
                          <p class="text-sm text-on-surface-variant">{{ srv.descripcion }}</p>
                        </div>
                        <mat-icon
                          class="shrink-0"
                          [class.text-primary-container]="srvSelected"
                          [class.icon-filled]="srvSelected"
                          [class.text-outline-variant]="!srvSelected"
                        >
                          {{ srvSelected ? 'check_circle' : 'radio_button_unchecked' }}
                        </mat-icon>
                      </div>
                      <div class="flex items-center justify-between pt-3 border-t border-surface-container-high">
                        <span class="inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
                          <mat-icon class="text-[16px]">schedule</mat-icon>
                          <span>{{ srv.duracionMin }} min</span>
                        </span>
                        <span class="text-base font-semibold text-primary tabular-nums">
                          {{ store.formatCurrency(srv.precio) }}
                        </span>
                      </div>
                    </button>
                  }
                </div>
              </div>
            }
          </section>

          <!-- Action Footer -->
          <div class="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-outline-variant">
            <p class="text-sm text-on-surface-variant">
              @if (selectedPet() && selectedService()) {
                Seleccionado:
                <strong class="text-on-surface">
                  {{ selectedPet()!.nombre }} · {{ selectedService()!.nombre }}
                </strong>
              } @else {
                Selecciona una mascota y un servicio para continuar.
              }
            </p>
            <button
              type="button"
              [disabled]="!canProceedStep1()"
              (click)="step.set(2)"
              class="h-10 px-6 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition-all duration-150"
              [class.bg-primary-container]="canProceedStep1()"
              [class.text-on-primary]="canProceedStep1()"
              [class.hover:bg-secondary]="canProceedStep1()"
              [class.cursor-pointer]="canProceedStep1()"
              [class.bg-surface-container-high]="!canProceedStep1()"
              [class.text-on-surface-variant]="!canProceedStep1()"
              [class.cursor-not-allowed]="!canProceedStep1()"
            >
              <span>Continuar</span>
              <mat-icon class="text-[18px]">arrow_forward</mat-icon>
            </button>
          </div>
        </div>
      }

      <!-- STEP 2: Veterinario y Fecha -->
      @if (step() === 2) {
        <div>
          <!-- Section 1: Veterinarian Selector -->
          <section aria-labelledby="vet-heading" class="mb-8">
            <div class="mb-4">
              <h2 id="vet-heading" class="text-xl font-semibold text-on-surface">
                1. Selecciona un veterinario
              </h2>
              <p class="text-sm text-on-surface-variant">
                Elige el profesional de preferencia para atender a tu mascota.
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4" role="radiogroup">
              @for (vet of store.veterinarians(); track vet.id) {
                @let vetSelected = store.bookingDraft().veterinarioId === vet.id;
                <button
                  type="button"
                  role="radio"
                  [attr.aria-checked]="vetSelected"
                  (click)="selectVet(vet.id)"
                  class="text-left bg-surface-container-lowest rounded-xl p-5 card-elevation transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer"
                  [class.border-2]="vetSelected"
                  [class.border-primary-container]="vetSelected"
                  [class.border]="!vetSelected"
                  [class.border-outline-variant]="!vetSelected"
                >
                  <div class="flex items-center gap-3 min-w-0">
                    <div
                      class="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      [class.bg-primary-fixed]="vetSelected"
                      [class.text-on-primary-fixed]="vetSelected"
                      [class.bg-surface-container-low]="!vetSelected"
                      [class.text-on-surface-variant]="!vetSelected"
                    >
                      <mat-icon class="text-[20px]">stethoscope</mat-icon>
                    </div>
                    <span class="text-sm font-semibold text-on-surface truncate">
                      {{ vet.nombreCompleto }}
                    </span>
                  </div>
                  <mat-icon
                    class="text-[20px] shrink-0"
                    [class.text-primary-container]="vetSelected"
                    [class.icon-filled]="vetSelected"
                    [class.text-outline-variant]="!vetSelected"
                  >
                    {{ vetSelected ? 'check_circle' : 'radio_button_unchecked' }}
                  </mat-icon>
                </button>
              }
            </div>
          </section>

          <!-- Section 2: Date & Time Slots Bento Grid -->
          <section class="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            <!-- Calendar (5 cols) -->
            <div class="lg:col-span-5 bg-surface-container-lowest rounded-xl p-6 card-elevation">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-xl font-semibold text-on-surface">2. Fecha de la cita</h2>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Mes anterior"
                    (click)="prevMonth()"
                    [disabled]="calendarMonthIndex() === 0"
                    class="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container disabled:opacity-40 cursor-pointer"
                  >
                    <mat-icon class="text-[20px]">chevron_left</mat-icon>
                  </button>
                  <span class="text-sm font-semibold text-on-surface px-2">
                    {{ calendarMonthLabel() }}
                  </span>
                  <button
                    type="button"
                    aria-label="Mes siguiente"
                    (click)="nextMonth()"
                    [disabled]="calendarMonthIndex() === 2"
                    class="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container disabled:opacity-40 cursor-pointer"
                  >
                    <mat-icon class="text-[20px]">chevron_right</mat-icon>
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-7 gap-1 text-center mb-2">
                @for (wd of ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']; track wd) {
                  <span class="text-xs font-semibold text-on-surface-variant py-1">{{ wd }}</span>
                }
              </div>

              <div class="grid grid-cols-7 gap-1.5 text-center">
                @for (cell of calendarDays(); track $index) {
                  @if (cell.day === null) {
                    <div class="h-10"></div>
                  } @else if (cell.disabled) {
                    <button
                      type="button"
                      disabled
                      class="h-10 rounded-lg text-sm text-outline-variant cursor-not-allowed tabular-nums"
                    >
                      {{ cell.day }}
                    </button>
                  } @else {
                    @let isDaySelected = store.bookingDraft().fechaIso === cell.iso;
                    <button
                      type="button"
                      (click)="selectDate(cell.iso)"
                      class="h-10 rounded-lg text-sm transition-colors tabular-nums cursor-pointer"
                      [class.bg-primary-container]="isDaySelected"
                      [class.text-on-primary]="isDaySelected"
                      [class.font-semibold]="isDaySelected"
                      [class.shadow-sm]="isDaySelected"
                      [class.text-on-surface]="!isDaySelected"
                      [class.hover:bg-surface-container]="!isDaySelected"
                    >
                      {{ cell.day }}
                    </button>
                  }
                }
              </div>
            </div>

            <!-- Time Slots (7 cols) -->
            <div
              class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 card-elevation flex flex-col justify-between"
            >
              <div>
                <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 class="text-xl font-semibold text-on-surface">3. Franja horaria</h2>
                    <p class="text-sm text-on-surface-variant">
                      Horarios para el
                      <strong class="text-on-surface font-semibold">
                        {{ store.formatSpanishFullDate(store.bookingDraft().fechaIso) }}
                      </strong>
                    </p>
                  </div>
                  <div class="flex items-center gap-3 text-xs text-on-surface-variant">
                    <span class="inline-flex items-center gap-1.5">
                      <span class="w-2.5 h-2.5 rounded-full bg-primary-container"></span>
                      Seleccionado
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <span
                        class="w-2.5 h-2.5 rounded-full bg-surface-container-high border border-outline-variant"
                      ></span>
                      Ocupado
                    </span>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3" role="radiogroup">
                  @for (slot of allSlots; track slot) {
                    @let occupied =
                      store.isSlotOccupied(
                        store.bookingDraft().veterinarioId,
                        store.bookingDraft().fechaIso,
                        slot
                      );
                    @let slotSelected = store.bookingDraft().horaSlot === slot && !occupied;

                    @if (occupied) {
                      <button
                        type="button"
                        disabled
                        class="h-12 px-3 rounded-lg border border-outline-variant bg-surface-container-low text-on-surface-variant cursor-not-allowed flex items-center justify-between gap-2 opacity-75"
                      >
                        <span class="text-xs line-through whitespace-nowrap tabular-nums">
                          {{ slot }}
                        </span>
                        <span
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-error-container text-on-error-container text-[11px] font-semibold"
                        >
                          <mat-icon class="text-[14px]">block</mat-icon>
                          Ocupado
                        </span>
                      </button>
                    } @else {
                      <button
                        type="button"
                        role="radio"
                        [attr.aria-checked]="slotSelected"
                        (click)="selectSlot(slot)"
                        class="h-12 px-3 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all duration-150 tabular-nums cursor-pointer"
                        [class.border-2]="slotSelected"
                        [class.border-primary-container]="slotSelected"
                        [class.bg-primary-container]="slotSelected"
                        [class.text-on-primary]="slotSelected"
                        [class.border]="!slotSelected"
                        [class.border-outline-variant]="!slotSelected"
                        [class.bg-surface-container-lowest]="!slotSelected"
                        [class.text-on-surface]="!slotSelected"
                        [class.hover:border-secondary]="!slotSelected"
                      >
                        <mat-icon
                          class="text-[18px]"
                          [class.icon-filled]="slotSelected"
                          [class.text-secondary]="!slotSelected"
                        >
                          {{ slotSelected ? 'check_circle' : 'schedule' }}
                        </mat-icon>
                        <span>{{ slot }}</span>
                      </button>
                    }
                  }
                </div>
              </div>

              <!-- Selection Summary Bar -->
              <div class="mt-6 pt-4 border-t border-outline-variant/60 flex items-center gap-2 text-sm text-on-surface-variant">
                <mat-icon class="text-[18px] text-secondary">event_available</mat-icon>
                <span>
                  Selección actual:
                  <strong class="text-on-surface font-semibold">
                    {{ selectedVet()?.nombreCompleto }} ·
                    {{ store.formatSpanishFullDate(store.bookingDraft().fechaIso) }} ·
                    {{ store.bookingDraft().horaSlot }}
                  </strong>
                </span>
              </div>
            </div>
          </section>

          <!-- Action Footer -->
          <div class="flex items-center justify-between pt-4 border-t border-outline-variant">
            <button
              type="button"
              (click)="step.set(1)"
              class="h-10 px-6 rounded-lg border border-outline bg-transparent text-primary text-sm font-semibold hover:bg-surface-container transition-all duration-150 flex items-center gap-2 cursor-pointer"
            >
              <mat-icon class="text-[18px]">arrow_back</mat-icon>
              <span>Volver</span>
            </button>
            <button
              type="button"
              [disabled]="!canProceedStep2()"
              (click)="step.set(3)"
              class="h-10 px-6 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-all duration-150 flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <span>Continuar</span>
              <mat-icon class="text-[18px]">arrow_forward</mat-icon>
            </button>
          </div>
        </div>
      }

      <!-- STEP 3: Confirmación -->
      @if (step() === 3 && selectedPet() && selectedService() && selectedVet()) {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Left Column (7 cols): Summary Card -->
          <section class="lg:col-span-7 bg-surface-container-lowest rounded-xl p-6 card-elevation space-y-6">
            <div class="flex items-center justify-between border-b border-outline-variant pb-4">
              <div class="flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed"
                >
                  <mat-icon class="text-[22px]">fact_check</mat-icon>
                </div>
                <div>
                  <h2 class="text-xl font-semibold text-on-surface">Resumen de la cita</h2>
                  <p class="text-xs text-on-surface-variant">
                    Verifica que todos los datos sean correctos
                  </p>
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div class="flex items-start gap-3">
                <mat-icon class="text-secondary text-[22px] mt-0.5">pets</mat-icon>
                <div>
                  <p class="text-xs font-semibold text-on-surface-variant">Mascota</p>
                  <p class="text-base font-semibold text-on-surface">{{ selectedPet()!.nombre }}</p>
                  <p class="text-xs text-on-surface-variant">
                    {{ selectedPet()!.raza }} · {{ selectedPet()!.edadTexto }}
                  </p>
                </div>
              </div>

              <div class="flex items-start gap-3">
                <mat-icon class="text-secondary text-[22px] mt-0.5">stethoscope</mat-icon>
                <div>
                  <p class="text-xs font-semibold text-on-surface-variant">Veterinario</p>
                  <p class="text-base font-semibold text-on-surface">
                    {{ selectedVet()!.nombreCompleto }}
                  </p>
                  <p class="text-xs text-on-surface-variant">{{ selectedVet()!.especialidad }}</p>
                </div>
              </div>

              <div class="flex items-start gap-3">
                <mat-icon class="text-secondary text-[22px] mt-0.5">medical_information</mat-icon>
                <div>
                  <p class="text-xs font-semibold text-on-surface-variant">Servicio</p>
                  <p class="text-base font-semibold text-on-surface">
                    {{ selectedService()!.nombre }}
                  </p>
                  <div class="flex items-center gap-3 mt-1">
                    <span class="inline-flex items-center gap-1 text-xs text-on-surface-variant">
                      <mat-icon class="text-[15px]">schedule</mat-icon>
                      {{ selectedService()!.duracionMin }} min
                    </span>
                    <span class="text-sm font-semibold text-primary tabular-nums">
                      {{ store.formatCurrency(selectedService()!.precio) }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="flex items-start gap-3">
                <mat-icon class="text-secondary text-[22px] mt-0.5">calendar_today</mat-icon>
                <div>
                  <p class="text-xs font-semibold text-on-surface-variant">Fecha y hora</p>
                  <p class="text-base font-semibold text-on-surface">
                    {{ store.formatSpanishFullDate(store.bookingDraft().fechaIso) }} ·
                    {{ store.bookingDraft().horaSlot }}
                  </p>
                  <p class="text-xs text-on-surface-variant">Llegar 10 minutos antes</p>
                </div>
              </div>
            </div>

            <!-- Sede y contacto -->
            <div
              class="bg-surface-container-low rounded-lg p-4 flex items-start gap-3 border border-outline-variant/60"
            >
              <mat-icon class="text-primary text-[22px] mt-0.5">location_on</mat-icon>
              <div class="space-y-1">
                <p class="text-sm font-semibold text-on-surface">
                  {{ store.activeTenant().shortName }}
                </p>
                <p class="text-sm text-on-surface-variant">
                  {{ store.activeTenant().address }}
                </p>
                <div class="flex flex-wrap items-center gap-4 pt-1 text-xs text-on-surface-variant">
                  <span class="inline-flex items-center gap-1">
                    <mat-icon class="text-[16px]">call</mat-icon>
                    {{ store.activeTenant().phone }}
                  </span>
                  <span class="inline-flex items-center gap-1">
                    <mat-icon class="text-[16px]">mail</mat-icon>
                    {{ store.activeTenant().email }}
                  </span>
                </div>
              </div>
            </div>

            @if (bookingError(); as errMsg) {
              <div
                role="alert"
                class="rounded-lg bg-error-container text-on-error-container px-4 py-3 text-xs font-medium flex items-start gap-2"
              >
                <mat-icon class="text-[18px] shrink-0">event_busy</mat-icon>
                <span>{{ errMsg }}</span>
              </div>
            }

            <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
              @if (!confirmedAppointment()) {
                <button
                  type="button"
                  [disabled]="confirming()"
                  (click)="step.set(2)"
                  class="h-10 px-5 rounded-lg border border-outline text-primary hover:bg-surface-container transition-all duration-150 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <mat-icon class="text-[18px]">arrow_back</mat-icon>
                  <span>Volver</span>
                </button>
                <button
                  type="button"
                  [disabled]="confirming()"
                  (click)="confirmReservation()"
                  class="h-10 px-6 rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-all duration-150 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <mat-icon class="text-[18px]">check_circle</mat-icon>
                  <span>{{ confirming() ? 'Confirmando horario...' : 'Confirmar cita' }}</span>
                </button>
              } @else {
                <button
                  type="button"
                  (click)="startNewBooking()"
                  class="h-10 px-5 rounded-lg border border-outline text-primary hover:bg-surface-container transition-all duration-150 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <mat-icon class="text-[18px]">add</mat-icon>
                  <span>Agendar otra cita</span>
                </button>
                <div
                  class="h-10 px-6 rounded-lg bg-success text-on-primary text-sm font-semibold inline-flex items-center gap-2"
                >
                  <mat-icon class="text-[18px]">check</mat-icon>
                  <span>Cita confirmada</span>
                </div>
              }
            </div>
          </section>

          <!-- Right Column (5 cols): Confirmed State -->
          <aside
            class="lg:col-span-5 bg-surface-container-lowest rounded-xl p-6 card-elevation space-y-5 border border-outline-variant/60"
          >
            @if (confirmedAppointment(); as appt) {
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-success uppercase tracking-wider">
                  Estado de la reserva
                </span>
                <span
                  class="px-2.5 py-1 rounded badge-status-pending text-xs font-semibold inline-flex items-center gap-1"
                >
                  <mat-icon class="text-[14px]">schedule</mat-icon>
                  <span>Pendiente</span>
                </span>
              </div>

              <div class="space-y-1">
                <h3 class="text-xl font-semibold text-on-surface">¡Cita registrada con éxito!</h3>
                <p class="text-sm text-on-surface-variant">
                  Conserva tu folio de seguimiento para cualquier consulta o cambio en recepción.
                </p>
              </div>

              <!-- Copyable Folio -->
              <div
                class="bg-surface-container-low rounded-lg p-4 flex items-center justify-between gap-3 border border-outline-variant"
              >
                <div>
                  <p class="text-xs font-semibold text-on-surface-variant">Folio de cita</p>
                  <p class="text-xl font-semibold text-primary tracking-wide font-mono">
                    {{ appt.folio }}
                  </p>
                </div>
                <button
                  type="button"
                  (click)="copyFolio(appt.folio)"
                  class="h-10 px-3 rounded-lg border border-outline bg-surface-container-lowest text-primary hover:bg-surface-container transition-all duration-150 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <mat-icon class="text-[16px]">content_copy</mat-icon>
                  <span>{{ copied() ? 'Copiado' : 'Copiar' }}</span>
                </button>
              </div>

              <!-- Saldo pendiente -->
              <div
                class="rounded-lg banner-warning border p-4 flex items-start gap-3"
              >
                <mat-icon class="text-warning text-[20px] mt-0.5 shrink-0">info</mat-icon>
                <div>
                  <p class="text-sm font-semibold tabular-nums">
                    Saldo pendiente: {{ store.formatCurrency(appt.saldoPendiente) }}
                  </p>
                  <p class="text-xs opacity-90 mt-0.5">
                    El pago se realiza directamente en recepción al momento de tu llegada o desde la
                    sección de Pagos.
                  </p>
                </div>
              </div>

              <!-- Quick Actions -->
              <div class="flex flex-col gap-2.5 pt-1">
                <a
                  [routerLink]="['/mis-citas', appt.folio]"
                  class="h-10 w-full rounded-lg bg-primary-container text-on-primary hover:bg-primary transition-all duration-150 text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <mat-icon class="text-[18px]">receipt_long</mat-icon>
                  <span>Ver detalle de cita</span>
                </a>
                <a
                  routerLink="/mis-citas"
                  class="h-10 w-full rounded-lg bg-secondary text-on-secondary hover:bg-primary-container transition-all duration-150 text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <mat-icon class="text-[18px]">event_note</mat-icon>
                  <span>Ver mis citas</span>
                </a>
                <button
                  type="button"
                  (click)="store.downloadCalendarIcs(appt)"
                  class="h-10 w-full rounded-lg border border-outline text-primary hover:bg-surface-container transition-all duration-150 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <mat-icon class="text-[18px]">calendar_add_on</mat-icon>
                  <span>Agregar al calendario</span>
                </button>
              </div>
            } @else {
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-secondary uppercase tracking-wider">
                  Confirmación pendiente
                </span>
                <span
                  class="px-2.5 py-1 rounded bg-surface-container-low text-on-surface-variant text-xs font-semibold"
                >
                  Paso 3 de 3
                </span>
              </div>
              <div class="space-y-2">
                <h3 class="text-xl font-semibold text-on-surface">
                  Listo para registrar tu cita
                </h3>
                <p class="text-sm text-on-surface-variant">
                  Al presionar <strong class="text-on-surface">Confirmar cita</strong> se generará
                  tu folio oficial, se bloqueará el horario con
                  {{ selectedVet()!.nombreCompleto }} y podrás agregar el evento a tu calendario.
                </p>
              </div>
              <div
                class="rounded-lg bg-surface-container-low border border-outline-variant/60 p-4 space-y-1"
              >
                <p class="text-xs font-semibold text-on-surface-variant">Total estimado del servicio</p>
                <p class="text-2xl font-bold text-primary tabular-nums">
                  {{ store.formatCurrency(selectedService()!.precio) }}
                </p>
                <p class="text-xs text-on-surface-variant">
                  Pago en recepción o en línea desde la sección Pagos.
                </p>
              </div>
            }
          </aside>
        </div>
      }
    </div>
  `,
})
export class BookAppointmentPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(ClinicStore);

  protected readonly step = signal<1 | 2 | 3>(1);
  protected readonly calendarMonthIndex = signal<0 | 1 | 2>(0);
  protected readonly confirmedAppointment = signal<Appointment | null>(null);
  protected readonly copied = signal(false);
  protected readonly confirming = signal(false);
  protected readonly bookingError = signal<string | null>(null);

  protected readonly allSlots = ALL_TIME_SLOTS;

  protected readonly serviceCategories: {
    key: 'General' | 'Preventivo' | 'Especialidades';
    label: string;
    icon: string;
  }[] = [
    {key: 'General', label: 'General', icon: 'stethoscope'},
    {key: 'Preventivo', label: 'Preventivo', icon: 'vaccines'},
    {key: 'Especialidades', label: 'Especialidades', icon: 'medical_services'},
  ];

  protected readonly calendarMonthLabel = computed(() => {
    switch (this.calendarMonthIndex()) {
      case 0:
        return 'Octubre 2026';
      case 1:
        return 'Noviembre 2026';
      case 2:
        return 'Diciembre 2026';
    }
  });

  protected readonly selectedPet = computed(() =>
    this.store.activePets().find((p) => p.id === this.store.bookingDraft().petId),
  );

  protected readonly selectedService = computed(() =>
    this.store.services().find((s) => s.id === this.store.bookingDraft().serviceId),
  );

  protected readonly selectedVet = computed(() =>
    this.store.veterinarians().find((v) => v.id === this.store.bookingDraft().veterinarioId),
  );

  protected readonly canProceedStep1 = computed(
    () => Boolean(this.selectedPet() && this.selectedService()),
  );

  protected readonly canProceedStep2 = computed(() => {
    const draft = this.store.bookingDraft();
    return Boolean(
      draft.veterinarioId &&
        draft.fechaIso &&
        draft.horaSlot &&
        !this.store.isSlotOccupied(draft.veterinarioId, draft.fechaIso, draft.horaSlot),
    );
  });

  protected readonly calendarDays = computed<CalendarDay[]>(() => {
    if (this.calendarMonthIndex() === 0) {
      // October 2026: Oct 1 is Thursday -> 3 leading empty cells (Mon, Tue, Wed)
      const cells: CalendarDay[] = [
        {day: null, iso: '', disabled: true},
        {day: null, iso: '', disabled: true},
        {day: null, iso: '', disabled: true},
      ];
      for (let d = 1; d <= 31; d++) {
        const iso = `2026-10-${String(d).padStart(2, '0')}`;
        const dayOfWeek = new Date(2026, 9, d).getDay(); // 0 = Sun
        const disabled = d < 14 || dayOfWeek === 0;
        cells.push({day: d, iso, disabled});
      }
      return cells;
    }

    if (this.calendarMonthIndex() === 1) {
      // November 2026: Nov 1 is Sunday -> 6 leading empty cells
      const cells: CalendarDay[] = [
        {day: null, iso: '', disabled: true},
        {day: null, iso: '', disabled: true},
        {day: null, iso: '', disabled: true},
        {day: null, iso: '', disabled: true},
        {day: null, iso: '', disabled: true},
        {day: null, iso: '', disabled: true},
      ];
      for (let d = 1; d <= 30; d++) {
        const iso = `2026-11-${String(d).padStart(2, '0')}`;
        const dayOfWeek = new Date(2026, 10, d).getDay();
        cells.push({day: d, iso, disabled: dayOfWeek === 0});
      }
      return cells;
    }

    // December 2026: Dec 1 is Tuesday -> 1 leading empty cell (Mon)
    const cells: CalendarDay[] = [{day: null, iso: '', disabled: true}];
    for (let d = 1; d <= 31; d++) {
      const iso = `2026-12-${String(d).padStart(2, '0')}`;
      const dayOfWeek = new Date(2026, 11, d).getDay();
      cells.push({day: d, iso, disabled: dayOfWeek === 0 || d === 25});
    }
    return cells;
  });

  constructor() {
    this.route.queryParamMap.subscribe((params) => {
      const petQuery = params.get('pet');
      const serviceQuery = params.get('service');
      const patch: {petId?: string; serviceId?: string; horaSlot?: string} = {};

      if (petQuery) {
        const matchedPet = this.store
          .activePets()
          .find((p) => p.id === petQuery || p.slug === petQuery);
        if (matchedPet) {
          patch.petId = matchedPet.id;
        }
      }
      if (serviceQuery) {
        const matchedService = this.store.services().find((s) => s.id === serviceQuery);
        if (matchedService) {
          patch.serviceId = matchedService.id;
        }
      }

      const draft = this.store.bookingDraft();
      if (this.store.isSlotOccupied(draft.veterinarioId, draft.fechaIso, draft.horaSlot)) {
        patch.horaSlot = this.store.findFirstAvailableSlot(draft.veterinarioId, draft.fechaIso);
      }

      if (Object.keys(patch).length > 0) {
        this.store.updateBookingDraft(patch);
      }

      const activeDraft = this.store.bookingDraft();
      if (activeDraft.veterinarioId && activeDraft.fechaIso) {
        void this.store.refreshBusySlots(activeDraft.veterinarioId, activeDraft.fechaIso);
      }
    });
  }

  protected servicesByCategory(category: 'General' | 'Preventivo' | 'Especialidades') {
    return this.store.services().filter((s) => s.categoria === category);
  }

  protected selectPet(petId: string): void {
    this.store.updateBookingDraft({petId});
  }

  protected selectService(serviceId: string): void {
    this.store.updateBookingDraft({serviceId});
  }

  protected selectVet(veterinarioId: string): void {
    const fechaIso = this.store.bookingDraft().fechaIso;
    const currentSlot = this.store.bookingDraft().horaSlot;
    const horaSlot =
      currentSlot && !this.store.isSlotOccupied(veterinarioId, fechaIso, currentSlot)
        ? currentSlot
        : this.store.findFirstAvailableSlot(veterinarioId, fechaIso);
    this.store.updateBookingDraft({veterinarioId, horaSlot});
    void this.store.refreshBusySlots(veterinarioId, fechaIso);
  }

  protected selectDate(fechaIso: string): void {
    const veterinarioId = this.store.bookingDraft().veterinarioId;
    const currentSlot = this.store.bookingDraft().horaSlot;
    const horaSlot =
      currentSlot && !this.store.isSlotOccupied(veterinarioId, fechaIso, currentSlot)
        ? currentSlot
        : this.store.findFirstAvailableSlot(veterinarioId, fechaIso);
    this.store.updateBookingDraft({fechaIso, horaSlot});
    void this.store.refreshBusySlots(veterinarioId, fechaIso);
  }

  protected selectSlot(horaSlot: string): void {
    this.bookingError.set(null);
    this.store.updateBookingDraft({horaSlot});
  }

  protected prevMonth(): void {
    const nextIdx = Math.max(0, this.calendarMonthIndex() - 1) as 0 | 1 | 2;
    this.calendarMonthIndex.set(nextIdx);
    const defaultDates: Record<0 | 1 | 2, string> = {
      0: '2026-10-15',
      1: '2026-11-02',
      2: '2026-12-01',
    };
    this.selectDate(defaultDates[nextIdx]);
  }

  protected nextMonth(): void {
    const nextIdx = Math.min(2, this.calendarMonthIndex() + 1) as 0 | 1 | 2;
    this.calendarMonthIndex.set(nextIdx);
    const defaultDates: Record<0 | 1 | 2, string> = {
      0: '2026-10-15',
      1: '2026-11-02',
      2: '2026-12-01',
    };
    this.selectDate(defaultDates[nextIdx]);
  }

  protected async confirmReservation(): Promise<void> {
    if (this.confirming()) return;
    this.confirming.set(true);
    this.bookingError.set(null);
    const res = await this.store.confirmBookingAsync();
    this.confirming.set(false);
    if (res.appointment) {
      this.confirmedAppointment.set(res.appointment);
    } else if (res.error) {
      this.bookingError.set(res.error);
    }
  }

  protected startNewBooking(): void {
    this.confirmedAppointment.set(null);
    this.bookingError.set(null);
    const draft = this.store.bookingDraft();
    const openSlot = this.store.findFirstAvailableSlot(draft.veterinarioId, draft.fechaIso);
    this.store.updateBookingDraft({petId: null, serviceId: null, horaSlot: openSlot});
    this.step.set(1);
  }

  protected copyFolio(folio: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(folio);
    }
    this.copied.set(true);
    this.store.showToast(`Folio ${folio} copiado al portapapeles.`);
    setTimeout(() => this.copied.set(false), 2000);
  }
}
