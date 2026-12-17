import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';

@Component({
  selector: 'app-pets',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- Page Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 class="text-3xl font-bold text-on-surface">Mis mascotas</h1>
          <p class="text-sm text-on-surface-variant mt-1">
            Consulta el historial clínico, datos de identificación y fichas médicas de tus
            compañeros.
          </p>
        </div>
        <a
          routerLink="/mascotas/nueva"
          class="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all duration-150 whitespace-nowrap"
        >
          <mat-icon class="text-[20px]">add</mat-icon>
          <span>Agregar mascota</span>
        </a>
      </div>

      <!-- Pet Cards Grid -->
      @if (store.activePets().length > 0) {
        <section aria-label="Listado de mascotas" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          @for (pet of store.activePets(); track pet.id) {
            <article
              class="bg-surface-container-lowest rounded-xl p-6 shadow-sm border border-outline-variant/50 flex flex-col justify-between"
            >
              <div>
                <!-- Card Top -->
                <div class="flex items-start justify-between gap-4 pb-5 border-b border-outline-variant/60">
                  <div class="flex items-center gap-4">
                    <div
                      class="w-16 h-16 rounded-xl bg-secondary-fixed text-on-secondary-fixed-variant flex items-center justify-center shrink-0 text-xl font-bold"
                    >
                      {{ pet.nombre.charAt(0).toUpperCase() }}
                    </div>
                    <div>
                      <h2 class="text-xl font-semibold text-on-surface">{{ pet.nombre }}</h2>
                      <p class="text-sm text-on-surface-variant">
                        {{ pet.especie }} · {{ pet.raza }}
                      </p>
                    </div>
                  </div>
                  <span
                    class="inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold bg-secondary-fixed text-on-secondary-fixed-variant"
                  >
                    {{ pet.sexo }}
                  </span>
                </div>

                <!-- Clinical & Identification Fields -->
                <dl class="grid grid-cols-2 gap-x-6 gap-y-4 py-5 text-sm">
                  <div>
                    <dt class="text-xs font-semibold text-on-surface-variant">Edad</dt>
                    <dd class="text-on-surface mt-0.5">{{ pet.edadTexto }}</dd>
                  </div>
                  <div>
                    <dt class="text-xs font-semibold text-on-surface-variant">Peso</dt>
                    <dd class="text-on-surface mt-0.5 tabular-nums">{{ pet.pesoKg }} kg</dd>
                  </div>
                  <div>
                    <dt class="text-xs font-semibold text-on-surface-variant">Color</dt>
                    <dd class="text-on-surface mt-0.5">{{ pet.color || 'No registrado' }}</dd>
                  </div>
                  <div>
                    <dt class="text-xs font-semibold text-on-surface-variant">Fecha de nacimiento</dt>
                    <dd class="text-on-surface mt-0.5">
                      {{ store.formatBirthDateDisplay(pet.fechaNacimiento) }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-xs font-semibold text-on-surface-variant">Microchip</dt>
                    <dd class="text-on-surface mt-0.5 font-mono text-xs">
                      {{ pet.microchip || 'No registrado' }}
                    </dd>
                  </div>
                  <div>
                    <dt class="text-xs font-semibold text-on-surface-variant">Esterilizado</dt>
                    <dd class="text-on-surface mt-0.5">{{ pet.esterilizado }}</dd>
                  </div>
                  <div class="col-span-2">
                    <dt class="text-xs font-semibold text-on-surface-variant">Alergias</dt>
                    <dd class="text-on-surface-variant mt-0.5">
                      {{ pet.alergias || 'No registrado' }}
                    </dd>
                  </div>
                  <div class="col-span-2">
                    <dt class="text-xs font-semibold text-on-surface-variant">Señas particulares</dt>
                    <dd class="text-on-surface mt-0.5">
                      {{ pet.senasParticulares || 'No registrado' }}
                    </dd>
                  </div>
                </dl>
              </div>

              <div class="pt-4 border-t border-outline-variant/60 flex justify-end gap-3">
                <a
                  [routerLink]="['/mascotas', pet.slug, 'editar']"
                  class="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-lg text-on-surface-variant text-sm font-semibold hover:bg-surface-container transition-all duration-150"
                >
                  <mat-icon class="text-[18px]">edit</mat-icon>
                  <span>Editar</span>
                </a>
                <a
                  [routerLink]="['/mascotas', pet.slug]"
                  class="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container transition-all duration-150"
                >
                  <span>Ver ficha</span>
                  <mat-icon class="text-[18px]">arrow_forward</mat-icon>
                </a>
              </div>
            </article>
          }
        </section>
      } @else {
        <div
          class="bg-surface-container-lowest rounded-xl p-10 text-center border border-outline-variant/60 space-y-4"
        >
          <div
            class="w-14 h-14 rounded-xl bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center mx-auto"
          >
            <mat-icon class="text-3xl">pets</mat-icon>
          </div>
          <h2 class="text-xl font-semibold text-on-surface">Aún no tienes mascotas activas</h2>
          <p class="text-sm text-on-surface-variant max-w-md mx-auto">
            Registra el perfil de tu mascota para consultar su expediente clínico, vacunas y
            programar citas.
          </p>
          <a
            routerLink="/mascotas/nueva"
            class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
          >
            <mat-icon class="text-[18px]">add</mat-icon>
            <span>Agregar primera mascota</span>
          </a>
        </div>
      }
    </div>
  `,
})
export class PetsPage {
  protected readonly store = inject(ClinicStore);
}
