import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {ActivatedRoute, Router, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {
  birthDateRangeValidator,
  microchip15Validator,
  petLettersValidator,
  sanitizeColorInput,
  sanitizeDigitsInput,
  sanitizeLettersInput,
  sanitizeWeightInput,
} from '../../utils/validators';

@Component({
  selector: 'app-pet-form',
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div>
      <!-- Page Header & Breadcrumb -->
      <div class="mb-8">
        <nav
          aria-label="Ruta de navegación"
          class="flex items-center gap-2 text-xs text-on-surface-variant mb-2"
        >
          <a routerLink="/mascotas" class="hover:text-primary transition-colors">Mis mascotas</a>
          <mat-icon class="text-[16px]">chevron_right</mat-icon>
          <span class="text-on-surface font-semibold">
            {{ isEditMode() ? 'Editar mascota' : 'Agregar mascota' }}
          </span>
        </nav>

        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 class="text-3xl font-bold text-on-surface">
              {{ isEditMode() ? 'Editar mascota: ' + editingPet()?.nombre : 'Agregar nueva mascota' }}
            </h1>
            <p class="text-sm text-on-surface-variant mt-1">
              Completa la ficha clínica básica de tu mascota para agilizar sus consultas y
              seguimiento médico.
            </p>
          </div>
          <a
            routerLink="/mascotas"
            class="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-outline text-sm font-semibold text-primary hover:bg-surface-container transition-all duration-150 whitespace-nowrap"
          >
            <mat-icon class="text-[18px]">arrow_back</mat-icon>
            <span>Volver a Mis mascotas</span>
          </a>
        </div>
      </div>

      <!-- Main Form Card -->
      <form
        [formGroup]="form"
        (ngSubmit)="onSubmit()"
        class="bg-surface-container-lowest rounded-xl p-6 card-elevation space-y-8"
        novalidate
      >
        <!-- Section 1: Identificación del paciente -->
        <section class="space-y-5">
          <div class="border-b border-outline-variant pb-3">
            <h2 class="text-xl font-semibold text-on-surface">Identificación del paciente</h2>
            <p class="text-xs text-on-surface-variant mt-0.5">
              Datos principales para el expediente clínico.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="nombrePaciente">
                Nombre del paciente <span class="text-danger">*</span>
              </label>
              <input
                id="nombrePaciente"
                type="text"
                maxlength="40"
                formControlName="nombre"
                (input)="onLettersInput($event, 'nombre', 40)"
                placeholder="Ej. Max, Luna, Milo"
                class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                [class.border-danger]="isFieldInvalid('nombre')"
                [class.border-outline]="!isFieldInvalid('nombre')"
              />
              @if (isFieldInvalid('nombre')) {
                <p class="text-xs text-danger mt-1">
                  Ingresa solo letras (2 a 40 caracteres, sin números).
                </p>
              }
            </div>

            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="especie">
                Especie <span class="text-danger">*</span>
              </label>
              <input
                id="especie"
                type="text"
                maxlength="30"
                list="especies-sugerencias"
                formControlName="especie"
                (input)="onLettersInput($event, 'especie', 30)"
                placeholder="Escribe o selecciona una sugerencia (ej. Canino)"
                class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                [class.border-danger]="isFieldInvalid('especie')"
                [class.border-outline]="!isFieldInvalid('especie')"
              />
              @if (isFieldInvalid('especie')) {
                <p class="text-xs text-danger mt-1">
                  Especifica la especie usando solo letras (ej. Canino, Felino).
                </p>
              }
              <datalist id="especies-sugerencias">
                <option value="Canino"></option>
                <option value="Felino"></option>
                <option value="Ave"></option>
                <option value="Conejo"></option>
                <option value="Hurón"></option>
                <option value="Reptil"></option>
              </datalist>
              <div class="flex flex-wrap items-center gap-1.5 mt-2">
                <span class="text-xs text-on-surface-variant mr-1">Sugerencias:</span>
                @for (sp of ['Canino', 'Felino', 'Ave', 'Conejo']; track sp) {
                  <button
                    type="button"
                    (click)="setSpecies(sp)"
                    class="px-2.5 py-0.5 rounded bg-surface-container text-xs font-semibold text-on-surface-variant hover:bg-secondary-container hover:text-on-secondary-container transition-colors cursor-pointer"
                  >
                    {{ sp }}
                  </button>
                }
              </div>
            </div>

            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="raza">
                Raza
              </label>
              <input
                id="raza"
                type="text"
                maxlength="50"
                formControlName="raza"
                (input)="onLettersInput($event, 'raza', 50)"
                placeholder="Ej. Golden Retriever, Mestizo, Siamés"
                class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                [class.border-danger]="isFieldInvalid('raza')"
                [class.border-outline]="!isFieldInvalid('raza')"
              />
              @if (isFieldInvalid('raza')) {
                <p class="text-xs text-danger mt-1">
                  Ingresa una raza válida usando solo letras (2 a 50 caracteres).
                </p>
              }
            </div>

            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="fechaNacimiento">
                Fecha de nacimiento
              </label>
              <input
                id="fechaNacimiento"
                type="date"
                min="1995-01-01"
                [max]="todayIso"
                formControlName="fechaNacimiento"
                class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                [class.border-danger]="isFieldInvalid('fechaNacimiento')"
                [class.border-outline]="!isFieldInvalid('fechaNacimiento')"
              />
              @if (isFieldInvalid('fechaNacimiento')) {
                <p class="text-xs text-danger mt-1">
                  La fecha debe estar entre 1995 y el día de hoy.
                </p>
              }
            </div>

            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="pesoKg">
                Peso (kg)
              </label>
              <input
                id="pesoKg"
                type="text"
                inputmode="decimal"
                maxlength="6"
                formControlName="pesoKg"
                (input)="onWeightInput($event)"
                placeholder="Ej. 14.5"
                class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                [class.border-danger]="isFieldInvalid('pesoKg')"
                [class.border-outline]="!isFieldInvalid('pesoKg')"
              />
              @if (isFieldInvalid('pesoKg')) {
                <p class="text-xs text-danger mt-1">
                  Ingresa un peso válido entre 0.1 kg y 150 kg.
                </p>
              }
            </div>

            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="sexo">
                Sexo <span class="text-danger">*</span>
              </label>
              <select
                id="sexo"
                formControlName="sexo"
                class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                [class.border-danger]="isFieldInvalid('sexo')"
                [class.border-outline]="!isFieldInvalid('sexo')"
              >
                <option disabled value="">Selecciona una opción</option>
                <option value="Macho">Macho</option>
                <option value="Hembra">Hembra</option>
              </select>
              @if (isFieldInvalid('sexo')) {
                <p class="text-xs text-danger mt-1">Selecciona el sexo de tu mascota.</p>
              }
            </div>
          </div>
        </section>

        <!-- Section 2: Características físicas y registro -->
        <section class="space-y-5">
          <div class="border-b border-outline-variant pb-3">
            <h2 class="text-xl font-semibold text-on-surface">Características físicas y registro</h2>
            <p class="text-xs text-on-surface-variant mt-0.5">
              Información de identificación visual y estado reproductivo.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="color">
                Color
              </label>
              <input
                id="color"
                type="text"
                maxlength="50"
                formControlName="color"
                (input)="onColorInput($event)"
                placeholder="Ej. Dorado, Blanco con manchas negras"
                class="w-full h-10 px-3 rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
              />
            </div>

            <div>
              <label class="block text-sm font-semibold text-on-surface mb-1.5" for="microchip">
                Microchip
              </label>
              <input
                id="microchip"
                type="text"
                inputmode="numeric"
                maxlength="15"
                formControlName="microchip"
                (input)="onMicrochipInput($event)"
                placeholder="Número de 15 dígitos (opcional)"
                class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm font-mono text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
                [class.border-danger]="isFieldInvalid('microchip')"
                [class.border-outline]="!isFieldInvalid('microchip')"
              />
              @if (isFieldInvalid('microchip')) {
                <p class="text-xs text-danger mt-1">
                  El código de microchip debe tener exactamente 15 dígitos numéricos.
                </p>
              }
            </div>

            <div class="md:col-span-2">
              <span class="block text-sm font-semibold text-on-surface mb-2">Esterilizado</span>
              <div class="flex flex-wrap items-center gap-6">
                @for (opt of ['Sí', 'No', 'No registrado']; track opt) {
                  <label class="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      formControlName="esterilizado"
                      [value]="opt"
                      class="w-4 h-4 text-primary border-outline focus:ring-primary"
                    />
                    <span class="text-sm text-on-surface">{{ opt }}</span>
                  </label>
                }
              </div>
            </div>
          </div>
        </section>

        <!-- Section 3: Notas clínicas -->
        <section class="space-y-5">
          <div class="border-b border-outline-variant pb-3">
            <h2 class="text-xl font-semibold text-on-surface">Notas clínicas</h2>
            <p class="text-xs text-on-surface-variant mt-0.5">
              Antecedentes relevantes para el equipo veterinario.
            </p>
          </div>

          <div class="grid grid-cols-1 gap-6">
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-sm font-semibold text-on-surface" for="alergias">
                  Alergias
                </label>
                <span class="text-xs text-on-surface-variant tabular-nums">
                  {{ form.controls.alergias.value.length }}/250
                </span>
              </div>
              <textarea
                id="alergias"
                rows="2"
                maxlength="250"
                formControlName="alergias"
                placeholder="Indica alergias a medicamentos, alimentos o factores ambientales (opcional)"
                class="w-full px-3 py-2 rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
              ></textarea>
            </div>

            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label
                  class="block text-sm font-semibold text-on-surface"
                  for="senasParticulares"
                >
                  Señas particulares
                </label>
                <span class="text-xs text-on-surface-variant tabular-nums">
                  {{ form.controls.senasParticulares.value.length }}/250
                </span>
              </div>
              <textarea
                id="senasParticulares"
                rows="2"
                maxlength="250"
                formControlName="senasParticulares"
                placeholder="Cicatrices, lunares, collar identificador u otras características distintivas"
                class="w-full px-3 py-2 rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-150"
              ></textarea>
            </div>
          </div>
        </section>

        @if (errorMsg()) {
          <div
            role="alert"
            class="rounded-lg px-4 py-3 bg-error-container text-on-error-container text-sm font-medium"
          >
            {{ errorMsg() }}
          </div>
        }

        <!-- Form Actions -->
        <div class="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-outline-variant">
          <a
            routerLink="/mascotas"
            class="inline-flex items-center justify-center h-10 px-5 rounded-lg border border-outline bg-transparent text-sm font-semibold text-primary hover:bg-surface-container transition-all duration-150"
          >
            Cancelar
          </a>
          <button
            type="submit"
            class="h-10 px-6 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-container transition-all duration-150 cursor-pointer"
          >
            Guardar mascota
          </button>
        </div>
      </form>

      <!-- Separate Danger Section: Dar de baja mascota (only in edit mode) -->
      @if (isEditMode() && editingPet()?.activo) {
        <section
          class="mt-8 bg-surface-container-lowest rounded-xl p-6 card-elevation border border-error-container"
        >
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="flex items-center gap-2 text-danger">
                <mat-icon class="text-[20px]">warning</mat-icon>
                <h2 class="text-base font-semibold">Dar de baja mascota</h2>
              </div>
              <p class="text-sm text-on-surface-variant">
                Esta acción es destructiva y archivará el perfil de la mascota en tu portal. El
                historial clínico previo se conservará únicamente para fines legales de la clínica,
                pero no podrás agendar nuevas citas para este paciente.
              </p>
            </div>
            <button
              type="button"
              (click)="confirmArchiveOpen.set(true)"
              class="shrink-0 h-10 px-5 rounded-lg bg-danger text-on-error text-sm font-semibold hover:opacity-90 transition-all duration-150 cursor-pointer"
            >
              Dar de baja mascota
            </button>
          </div>
        </section>
      }

      @if (confirmArchiveOpen()) {
        <div
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="petFormArchiveTitle"
        >
          <button
            type="button"
            tabindex="-1"
            aria-label="Cerrar modal"
            class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
            (click)="confirmArchiveOpen.set(false)"
          ></button>
          <div
            class="relative z-10 bg-surface-container-lowest rounded-xl w-full max-w-md p-6 shadow-xl border border-outline-variant space-y-4"
          >
            <div class="flex items-center gap-2 text-danger">
              <mat-icon>warning</mat-icon>
              <h2 id="petFormArchiveTitle" class="text-lg font-semibold">Confirmar baja de mascota</h2>
            </div>
            <p class="text-sm text-on-surface-variant">
              ¿Estás seguro de que deseas dar de baja a {{ editingPet()?.nombre }}? Esta acción no
              se puede deshacer desde el portal.
            </p>
            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                (click)="confirmArchiveOpen.set(false)"
                class="h-10 px-4 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                (click)="archiveEditingPet()"
                class="h-10 px-5 rounded-lg bg-danger text-on-error text-sm font-semibold hover:opacity-90 cursor-pointer"
              >
                Confirmar baja
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class PetFormPage {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly store = inject(ClinicStore);

  protected readonly todayIso = new Date().toISOString().slice(0, 10);

  private readonly petIdParam = signal<string | null>(this.route.snapshot.paramMap.get('id'));
  protected readonly editingPet = computed(() => {
    const id = this.petIdParam();
    return id ? this.store.getPetByIdOrSlug(id) : undefined;
  });
  protected readonly isEditMode = computed(() => Boolean(this.editingPet()));

  protected readonly errorMsg = signal<string | null>(null);
  protected readonly submitted = signal(false);
  protected readonly confirmArchiveOpen = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, petLettersValidator(2, 40, true)]],
    especie: ['', [Validators.required, petLettersValidator(2, 30, true)]],
    raza: ['', [petLettersValidator(2, 50, false)]],
    fechaNacimiento: ['', [birthDateRangeValidator(this.todayIso)]],
    pesoKg: [null as number | null, [Validators.min(0.1), Validators.max(150)]],
    sexo: ['' as '' | 'Macho' | 'Hembra', [Validators.required]],
    color: ['', [Validators.maxLength(50)]],
    microchip: ['', [microchip15Validator()]],
    esterilizado: ['No registrado' as 'Sí' | 'No' | 'No registrado'],
    alergias: ['', [Validators.maxLength(250)]],
    senasParticulares: ['', [Validators.maxLength(250)]],
  });

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.petIdParam.set(params.get('id'));
      this.submitted.set(false);
      this.errorMsg.set(null);
      const pet = this.editingPet();
      if (pet) {
        this.form.reset({
          nombre: pet.nombre,
          especie: pet.especie,
          raza: pet.raza,
          fechaNacimiento: pet.fechaNacimiento,
          pesoKg: pet.pesoKg,
          sexo: pet.sexo,
          color: pet.color,
          microchip: pet.microchip,
          esterilizado: pet.esterilizado,
          alergias: pet.alergias,
          senasParticulares: pet.senasParticulares,
        });
      } else {
        this.form.reset({
          nombre: '',
          especie: '',
          raza: '',
          fechaNacimiento: '',
          pesoKg: null,
          sexo: '',
          color: '',
          microchip: '',
          esterilizado: 'No registrado',
          alergias: '',
          senasParticulares: '',
        });
      }
    });
  }

  protected isFieldInvalid(
    field:
      | 'nombre'
      | 'especie'
      | 'raza'
      | 'fechaNacimiento'
      | 'pesoKg'
      | 'sexo'
      | 'microchip',
  ): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected onLettersInput(event: Event, field: 'nombre' | 'especie' | 'raza', maxLen: number): void {
    sanitizeLettersInput(event, this.form.controls[field], maxLen);
  }

  protected onWeightInput(event: Event): void {
    sanitizeWeightInput(event, this.form.controls.pesoKg);
  }

  protected onColorInput(event: Event): void {
    sanitizeColorInput(event, this.form.controls.color, 50);
  }

  protected onMicrochipInput(event: Event): void {
    sanitizeDigitsInput(event, this.form.controls.microchip, 15);
  }

  protected setSpecies(value: string): void {
    this.form.controls.especie.setValue(value);
    this.form.controls.especie.markAsDirty();
  }

  protected async onSubmit(): Promise<void> {
    this.submitted.set(true);
    this.errorMsg.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMsg.set(
        'Revisa los campos marcados: nombre y especie solo admiten letras, peso entre 0.1 y 150 kg, y microchip de 15 dígitos.',
      );
      return;
    }
    const raw = this.form.getRawValue();
    if (raw.sexo !== 'Macho' && raw.sexo !== 'Hembra') {
      this.errorMsg.set('Selecciona el sexo de tu mascota.');
      return;
    }
    const saved = await this.store.savePetAsync(
      {
        ...raw,
        sexo: raw.sexo,
      },
      this.editingPet()?.id ?? null,
    );
    if (saved) {
      this.router.navigate(['/mascotas', saved.slug]);
    } else {
      this.errorMsg.set('No se pudo guardar el expediente en el servidor. Intenta nuevamente.');
    }
  }

  protected onEscape(): void {
    if (this.confirmArchiveOpen()) {
      this.confirmArchiveOpen.set(false);
    }
  }

  protected archiveEditingPet(): void {
    const pet = this.editingPet();
    if (!pet) return;
    this.store.archivePet(pet.id);
    this.confirmArchiveOpen.set(false);
    this.router.navigate(['/mascotas']);
  }
}
