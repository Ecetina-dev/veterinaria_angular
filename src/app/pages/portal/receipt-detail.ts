import {ChangeDetectionStrategy, Component, computed, inject, PLATFORM_ID, signal} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {ActivatedRoute, RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';

@Component({
  selector: 'app-receipt-detail',
  imports: [RouterLink, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <!-- Page Header & Actions -->
      <div class="flex flex-wrap items-center justify-between gap-4 mb-6 no-print">
        <div class="flex flex-col gap-1">
          <nav
            aria-label="Migas de pan"
            class="flex items-center gap-2 text-on-surface-variant text-xs"
          >
            <a routerLink="/pagos" class="hover:text-secondary transition-colors">Pagos</a>
            <mat-icon class="text-[16px]">chevron_right</mat-icon>
            <span class="text-on-surface font-semibold">Detalle de comprobante</span>
          </nav>
          <h1 class="text-2xl sm:text-3xl font-bold text-primary">Detalle de comprobante</h1>
        </div>

        <div class="flex items-center gap-3">
          <a
            routerLink="/pagos"
            class="h-10 px-4 rounded-lg border border-outline bg-transparent text-primary hover:bg-surface-container transition-all duration-150 inline-flex items-center gap-2 text-sm font-semibold"
          >
            <mat-icon class="text-[18px]">arrow_back</mat-icon>
            <span>Volver</span>
          </a>

          @if (receipt(); as r) {
            <button
              type="button"
              (click)="printReceipt()"
              class="h-10 px-4 rounded-lg border border-outline text-primary hover:bg-surface-container transition-all duration-150 flex items-center gap-2 text-sm font-semibold cursor-pointer"
            >
              <mat-icon class="text-[18px]">print</mat-icon>
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              (click)="store.downloadReceiptDocument(r)"
              class="h-10 px-5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all duration-150 flex items-center gap-2 text-sm font-semibold shadow-sm cursor-pointer"
            >
              <mat-icon class="text-[18px]">picture_as_pdf</mat-icon>
              <span>Descargar PDF</span>
            </button>
          }
        </div>
      </div>

      @if (receipt(); as r) {
        <!-- Receipt Card -->
        <section
          class="max-w-[820px] mx-auto bg-surface-container-lowest rounded-xl p-6 sm:p-8 card-elevation border border-outline-variant/40"
        >
          <!-- Receipt Top Header: Folio & Date -->
          <div
            class="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-outline-variant"
          >
            <div class="flex flex-col gap-1.5">
              <span class="text-xs font-semibold text-on-surface-variant tracking-wide uppercase">
                Folio digital
              </span>
              <div class="flex flex-wrap items-center gap-3">
                <span class="text-2xl font-bold text-primary tracking-tight font-mono">
                  {{ r.folio }}
                </span>
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary-fixed text-on-secondary-fixed-variant text-xs font-semibold"
                >
                  <mat-icon class="text-[15px] icon-filled">check_circle</mat-icon>
                  <span>{{ r.estado }}</span>
                </span>
                @if (r.cfdiUuid) {
                  <span
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded badge-status-confirmed text-xs font-semibold"
                  >
                    <mat-icon class="text-[15px] icon-filled">verified</mat-icon>
                    <span>CFDI 4.0 Timbrado</span>
                  </span>
                }
              </div>
            </div>

            <div class="flex flex-col sm:items-end gap-1">
              <span class="text-xs font-semibold text-on-surface-variant uppercase">
                Fecha y hora de emisión
              </span>
              <span class="text-sm text-on-surface font-medium">{{ r.fechaHoraLarga }}</span>
            </div>
          </div>

          <!-- Clinic & Client Details -->
          <div
            class="grid grid-cols-1 sm:grid-cols-2 gap-6 py-6 border-b border-outline-variant"
          >
            <div class="flex flex-col gap-1">
              <span class="text-xs font-semibold text-on-surface-variant uppercase mb-1">
                Emisor
              </span>
              <p class="text-base font-semibold text-primary">{{ store.activeTenant().name }}</p>
              <p class="text-xs text-on-surface-variant font-mono">
                RFC Emisor: {{ store.activeTenant().emisorRfc }}
              </p>
              <p class="text-sm text-on-surface-variant">
                {{ store.activeTenant().address }} · C.P. {{ store.activeTenant().postalCode }}
              </p>
              <p class="text-sm text-on-surface-variant">Tel: {{ store.activeTenant().phone }}</p>
            </div>

            <div class="flex flex-col gap-1 sm:items-end sm:text-right">
              <span class="text-xs font-semibold text-on-surface-variant uppercase mb-1">
                Receptor y método de pago
              </span>
              <p class="text-sm text-on-surface font-semibold">
                Titular: {{ store.currentUser().fullName }}
              </p>
              <p class="text-xs text-on-surface-variant font-mono">
                RFC Receptor: {{ r.cfdiRfcReceptor || store.currentUser().fiscalProfile?.rfc || 'XAXX010101000' }}
              </p>
              <p class="text-sm text-on-surface font-medium">{{ r.metodoPago }}</p>
              <p class="text-xs text-on-surface-variant">Autorización: {{ r.autorizacion }}</p>
            </div>
          </div>

          <!-- Line Items Table -->
          <div class="py-6 border-b border-outline-variant overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-surface-container-low text-on-surface-variant text-sm font-semibold">
                  <th class="py-3 px-4 rounded-l-lg" scope="col">Concepto</th>
                  <th class="py-3 px-4 text-center" scope="col">Cant.</th>
                  <th class="py-3 px-4 text-right rounded-r-lg" scope="col">Importe</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-outline-variant/60 text-sm text-on-surface">
                @for (item of r.items; track item.concepto) {
                  <tr>
                    <td class="py-3.5 px-4">
                      <p class="font-medium text-on-surface">{{ item.concepto }}</p>
                      <p class="text-xs text-on-surface-variant">{{ item.detalle }}</p>
                    </td>
                    <td class="py-3.5 px-4 text-center text-on-surface-variant tabular-nums">
                      {{ item.cantidad }}
                    </td>
                    <td class="py-3.5 px-4 text-right font-medium tabular-nums whitespace-nowrap">
                      {{ store.formatCurrency(item.importe) }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Totals Breakdown (Right Aligned) -->
          <div class="pt-6 flex justify-end">
            <div class="w-full sm:w-72 flex flex-col gap-2.5">
              <div class="flex justify-between items-center text-sm text-on-surface-variant">
                <span>Subtotal</span>
                <span class="text-on-surface font-medium tabular-nums">
                  {{ store.formatCurrency(r.subtotal) }}
                </span>
              </div>
              <div class="flex justify-between items-center text-sm text-on-surface-variant">
                <span>IVA (16%)</span>
                <span class="text-on-surface font-medium tabular-nums">
                  {{ store.formatCurrency(r.iva) }}
                </span>
              </div>
              <div class="pt-2.5 mt-1 border-t border-outline-variant flex justify-between items-center">
                <span class="text-base font-semibold text-primary">Total</span>
                <span class="text-2xl font-bold text-primary tabular-nums">
                  {{ store.formatCurrency(r.total) }}
                </span>
              </div>
            </div>
          </div>

          <!-- Facturación SAT CFDI 4.0 -->
          <div
            class="mt-8 rounded-xl bg-surface-container-low border border-outline-variant p-4 sm:p-5 space-y-3"
          >
            <div class="flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <mat-icon class="text-[20px] text-secondary">description</mat-icon>
                <h2 class="text-sm font-semibold text-on-surface">
                  Facturación Fiscal SAT · CFDI 4.0
                </h2>
              </div>

              @if (!r.cfdiUuid) {
                <button
                  type="button"
                  [disabled]="stamping()"
                  (click)="stampCfdi(r.folio)"
                  class="no-print h-10 px-4 rounded-lg bg-secondary text-on-secondary hover:bg-primary text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <mat-icon class="text-[16px]">verified</mat-icon>
                  <span>{{ stamping() ? 'Timbrando CFDI...' : 'Timbrar CFDI 4.0' }}</span>
                </button>
              } @else {
                <button
                  type="button"
                  (click)="store.downloadCfdiXml(r.folio)"
                  class="no-print h-10 px-4 rounded-lg border border-outline bg-surface-container-lowest text-primary hover:bg-surface-container text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <mat-icon class="text-[16px]">code</mat-icon>
                  <span>Descargar XML CFDI</span>
                </button>
              }
            </div>

            @if (r.cfdiUuid) {
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-outline-variant/60">
                <div class="sm:col-span-2">
                  <p class="text-on-surface-variant font-semibold">Folio Fiscal (UUID SAT)</p>
                  <p class="font-mono text-on-surface break-all mt-0.5">{{ r.cfdiUuid }}</p>
                </div>
                <div>
                  <p class="text-on-surface-variant font-semibold">Fecha timbrado</p>
                  <p class="text-on-surface mt-0.5">{{ r.cfdiFechaTimbrado }}</p>
                </div>
              </div>
            } @else {
              <p class="text-xs text-on-surface-variant">
                Genera tu factura electrónica CFDI 4.0 (XML + PDF con sello digital) usando los datos
                fiscales configurados en <a routerLink="/perfil" class="text-secondary font-semibold underline">Mi perfil</a>.
              </p>
            }

            @if (cfdiError(); as errMsg) {
              <p role="alert" class="text-xs text-danger font-medium">{{ errMsg }}</p>
            }
          </div>

          <!-- Receipt Footer Note -->
          <div
            class="mt-6 pt-4 border-t border-outline-variant/60 flex items-center gap-2 text-on-surface-variant text-xs"
          >
            <mat-icon class="text-[18px] text-secondary shrink-0">receipt_long</mat-icon>
            <p>
              Este comprobante digital acredita el pago de los servicios veterinarios descritos. Para
              aclaraciones, comuníquese al teléfono de la clínica.
            </p>
          </div>
        </section>
      } @else {
        <div class="bg-surface-container-lowest rounded-xl p-10 text-center card-elevation space-y-4">
          <h2 class="text-xl font-semibold text-on-surface">Comprobante no encontrado</h2>
          <p class="text-sm text-on-surface-variant">
            No encontramos un comprobante digital con el folio solicitado.
          </p>
          <a
            routerLink="/pagos"
            class="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-primary text-on-primary text-sm font-semibold"
          >
            Volver a Pagos
          </a>
        </div>
      }
    </div>
  `,
})
export class ReceiptDetailPage {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly route = inject(ActivatedRoute);
  protected readonly store = inject(ClinicStore);

  private readonly folioParam = signal<string>(this.route.snapshot.paramMap.get('folio') ?? '');
  protected readonly stamping = signal(false);
  protected readonly cfdiError = signal<string | null>(null);

  protected readonly receipt = computed(() => this.store.getReceiptByFolio(this.folioParam()));

  constructor() {
    this.route.paramMap.subscribe((params) => {
      this.folioParam.set(params.get('folio') ?? '');
      this.cfdiError.set(null);
    });
  }

  protected async stampCfdi(folio: string): Promise<void> {
    if (this.stamping()) return;
    this.stamping.set(true);
    this.cfdiError.set(null);
    const res = await this.store.stampReceiptCfdi(folio);
    this.stamping.set(false);
    if (!res.ok && res.error) {
      this.cfdiError.set(res.error);
    }
  }

  protected printReceipt(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.print();
    }
  }
}
