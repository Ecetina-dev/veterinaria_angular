import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../../services/clinic-store';
import {Receipt} from '../../models/clinic.models';
import {StripeCheckoutModal} from '../../components/stripe-checkout-modal';

@Component({
  selector: 'app-payments',
  imports: [RouterLink, MatIconModule, StripeCheckoutModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div>
      <!-- Page Header -->
      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 class="text-2xl sm:text-3xl font-bold text-primary">Pagos y comprobantes</h1>
          <p class="text-sm text-on-surface-variant mt-1">
            Consulte el historial de sus comprobantes fiscales y descargue los archivos PDF disponibles.
          </p>
        </div>
        <div class="flex items-center gap-3 w-full sm:w-auto">
          <div class="relative w-full sm:w-64">
            <mat-icon
              class="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            >
              search
            </mat-icon>
            <input
              id="searchFolio"
              type="text"
              maxlength="30"
              [value]="searchTerm()"
              (input)="onSearchInput($event)"
              placeholder="Buscar por folio digital..."
              class="h-10 pl-9 pr-4 w-full rounded-lg border border-outline bg-surface-container-lowest text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>
      </div>

      <!-- Saldo pendiente notice if any -->
      @if (store.totalPendingBalance() > 0) {
        <section
          aria-label="Desglose de saldo pendiente"
          class="mb-6 rounded-xl border banner-warning p-5 space-y-4"
        >
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-center gap-3">
              <mat-icon class="text-[22px] shrink-0">account_balance_wallet</mat-icon>
              <div>
                <p class="text-sm font-semibold">
                  Saldo pendiente por liquidar:
                  <span class="tabular-nums">{{ store.formatCurrency(store.totalPendingBalance()) }}</span>
                </p>
                <p class="text-xs opacity-90">
                  Puedes liquidar una cita específica o el saldo total para emitir automáticamente tu
                  comprobante fiscal.
                </p>
              </div>
            </div>
            <button
              type="button"
              (click)="settlePendingBalance()"
              class="h-10 px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all duration-150 text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <mat-icon class="text-[18px]">credit_score</mat-icon>
              <span>Liquidar saldo total</span>
            </button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-warning/20">
            @for (appt of store.pendingBalanceAppointments(); track appt.id) {
              <div
                class="bg-surface-container-lowest/90 rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-on-surface border border-warning/20"
              >
                <div class="min-w-0">
                  <p class="text-xs font-semibold text-primary truncate">
                    {{ appt.petName }} · {{ appt.serviceName }}
                  </p>
                  <p class="text-[11px] text-on-surface-variant font-mono">
                    {{ appt.folio }} · Pendiente:
                    <strong class="text-warning tabular-nums">
                      {{ store.formatCurrency(appt.saldoPendiente) }}
                    </strong>
                  </p>
                </div>
                <button
                  type="button"
                  (click)="settleAppointmentBalance(appt.id)"
                  class="shrink-0 h-10 px-3.5 rounded-lg border border-outline bg-surface-container-lowest text-primary hover:bg-surface-container text-xs font-semibold cursor-pointer"
                >
                  Pagar cita
                </button>
              </div>
            }
          </div>
        </section>
      }

      <!-- Comprobantes Table Card -->
      <section
        class="bg-surface-container-lowest rounded-xl p-6 card-elevation border border-outline-variant/60"
      >
        <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 class="text-base font-semibold text-primary">Historial de comprobantes</h2>
          <span class="text-xs text-on-surface-variant">
            Valores expresados en moneda nacional (MXN)
          </span>
        </div>

        <div class="overflow-x-auto rounded-lg border border-outline-variant">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr
                class="bg-surface-container-low border-b border-outline-variant text-on-surface-variant text-sm font-semibold"
              >
                <th class="py-3 px-4 whitespace-nowrap" scope="col">Folio digital</th>
                <th class="py-3 px-4 whitespace-nowrap" scope="col">Fecha de emisión</th>
                <th class="py-3 px-4 whitespace-nowrap text-right" scope="col">Subtotal</th>
                <th class="py-3 px-4 whitespace-nowrap text-right" scope="col">IVA</th>
                <th class="py-3 px-4 whitespace-nowrap text-right" scope="col">Total</th>
                <th class="py-3 px-4 whitespace-nowrap text-right" scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-outline-variant text-sm text-on-surface">
              @for (receipt of paginatedReceipts(); track receipt.folio; let even = $even) {
                <tr
                  class="transition-colors duration-150"
                  [class.bg-surface-container-lowest]="even"
                  [class.bg-surface-container-low]="!even"
                >
                  <td class="py-3.5 px-4 font-semibold text-primary whitespace-nowrap">
                    <div class="flex items-center gap-2">
                      <a
                        [routerLink]="['/pagos', receipt.folio]"
                        class="hover:text-secondary hover:underline font-mono"
                      >
                        {{ receipt.folio }}
                      </a>
                      @if (receipt.cfdiUuid) {
                        <span
                          class="px-2 py-0.5 rounded badge-status-confirmed text-[11px] font-semibold inline-flex items-center gap-1"
                          [title]="'CFDI 4.0 UUID: ' + receipt.cfdiUuid"
                        >
                          <mat-icon class="text-[12px] icon-filled">verified</mat-icon>
                          CFDI
                        </span>
                      }
                    </div>
                  </td>
                  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">
                    {{ receipt.fechaEmision }}
                  </td>
                  <td class="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    {{ store.formatCurrency(receipt.subtotal) }}
                  </td>
                  <td class="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    {{ store.formatCurrency(receipt.iva) }}
                  </td>
                  <td class="py-3.5 px-4 text-right font-semibold text-primary tabular-nums whitespace-nowrap">
                    {{ store.formatCurrency(receipt.total) }}
                  </td>
                  <td class="py-3.5 px-4 text-right whitespace-nowrap">
                    <div class="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        (click)="openQuickView(receipt)"
                        class="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg border border-outline text-primary hover:bg-surface-container transition-all duration-150 text-xs font-semibold cursor-pointer"
                      >
                        <mat-icon class="text-[16px]">visibility</mat-icon>
                        <span>Ver comprobante</span>
                      </button>

                      @if (receipt.hasPdf) {
                        <button
                          type="button"
                          (click)="downloadReceiptPdf(receipt)"
                          class="inline-flex items-center gap-1.5 px-3 h-10 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-all duration-150 text-xs font-semibold cursor-pointer"
                        >
                          <mat-icon class="text-[16px]">download</mat-icon>
                          <span>Descargar PDF</span>
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="py-10 px-4 text-center text-on-surface-variant">
                    No se encontraron comprobantes que coincidan con "{{ searchTerm() }}".
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div
          class="flex flex-wrap items-center justify-between gap-4 mt-5 pt-4 border-t border-outline-variant/60"
        >
          <p class="text-sm text-on-surface-variant">
            Mostrando
            <span class="font-semibold text-on-surface">{{ paginatedReceipts().length }}</span>
            de
            <span class="font-semibold text-on-surface">{{ filteredReceipts().length }}</span>
            comprobantes
          </p>

          <div class="flex items-center gap-2">
            <button
              type="button"
              [disabled]="currentPage() <= 1"
              (click)="goToPage(currentPage() - 1)"
              class="px-3 h-10 rounded-lg border border-outline-variant text-xs font-semibold transition-colors disabled:text-on-surface-variant/50 disabled:cursor-not-allowed text-primary hover:bg-surface-container cursor-pointer"
            >
              Anterior
            </button>

            @for (page of pageNumbers(); track page) {
              <button
                type="button"
                (click)="goToPage(page)"
                class="w-10 h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                [class.bg-primary]="page === currentPage()"
                [class.text-on-primary]="page === currentPage()"
                [class.border]="page !== currentPage()"
                [class.border-outline-variant]="page !== currentPage()"
                [class.text-on-surface]="page !== currentPage()"
                [class.hover:bg-surface-container]="page !== currentPage()"
              >
                {{ page }}
              </button>
            }

            <button
              type="button"
              [disabled]="currentPage() >= totalPages()"
              (click)="goToPage(currentPage() + 1)"
              class="px-3 h-10 rounded-lg border border-outline text-xs font-semibold transition-colors disabled:border-outline-variant disabled:text-on-surface-variant/50 disabled:cursor-not-allowed text-primary hover:bg-surface-container cursor-pointer"
            >
              Siguiente
            </button>
          </div>
        </div>
      </section>

      <!-- Modal Detalle rápido de Comprobante -->
      @if (selectedReceipt(); as modalReceipt) {
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modalTitle"
          class="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <button
            type="button"
            tabindex="-1"
            aria-label="Cerrar modal"
            class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
            (click)="selectedReceipt.set(null)"
          ></button>
          <div
            class="relative z-10 bg-surface-container-lowest rounded-xl w-full max-w-md p-6 shadow-xl border border-outline-variant"
          >
            <div class="flex items-center justify-between pb-4 border-b border-outline-variant">
              <div>
                <h3 id="modalTitle" class="text-xl font-semibold text-primary">
                  Detalle del comprobante
                </h3>
                <p class="text-xs font-semibold text-secondary mt-0.5 font-mono">
                  {{ modalReceipt.folio }}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar modal"
                (click)="selectedReceipt.set(null)"
                class="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <mat-icon>close</mat-icon>
              </button>
            </div>

            <div class="py-5 space-y-3 text-sm">
              <div class="flex justify-between gap-4">
                <span class="text-on-surface-variant">Fecha de emisión</span>
                <span class="text-on-surface font-medium text-right">
                  {{ modalReceipt.fechaEmision }}
                </span>
              </div>
              <div class="flex justify-between gap-4">
                <span class="text-on-surface-variant">Método de pago</span>
                <span class="text-on-surface font-medium text-right">
                  {{ modalReceipt.metodoPago }}
                </span>
              </div>
              <div class="flex justify-between gap-4">
                <span class="text-on-surface-variant">Subtotal</span>
                <span class="text-on-surface tabular-nums">
                  {{ store.formatCurrency(modalReceipt.subtotal) }}
                </span>
              </div>
              <div class="flex justify-between gap-4">
                <span class="text-on-surface-variant">IVA</span>
                <span class="text-on-surface tabular-nums">
                  {{ store.formatCurrency(modalReceipt.iva) }}
                </span>
              </div>
              <div class="flex justify-between gap-4 pt-3 border-t border-outline-variant">
                <span class="font-semibold text-primary">Monto total</span>
                <span class="text-base font-semibold text-primary tabular-nums">
                  {{ store.formatCurrency(modalReceipt.total) }}
                </span>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                (click)="selectedReceipt.set(null)"
                class="px-4 h-10 rounded-lg border border-outline text-primary hover:bg-surface-container text-sm font-semibold transition-all duration-150 cursor-pointer"
              >
                Cerrar
              </button>
              <a
                [routerLink]="['/pagos', modalReceipt.folio]"
                (click)="selectedReceipt.set(null)"
                class="inline-flex items-center gap-1.5 px-4 h-10 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-sm font-semibold transition-all duration-150"
              >
                <mat-icon class="text-[18px]">receipt_long</mat-icon>
                <span>Ver detalle completo</span>
              </a>
            </div>
          </div>
        </div>
      }

      <app-stripe-checkout-modal (paymentCompleted)="onStripePaid()" />
    </div>
  `,
})
export class PaymentsPage {
  protected readonly store = inject(ClinicStore);

  private readonly pageSize = 5;
  protected readonly searchTerm = signal('');
  protected readonly currentPage = signal(1);
  protected readonly selectedReceipt = signal<Receipt | null>(null);

  protected readonly filteredReceipts = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const list = this.store.receipts();
    if (!term) return list;
    return list.filter(
      (r) =>
        r.folio.toLowerCase().includes(term) ||
        r.fechaEmision.toLowerCase().includes(term) ||
        r.items.some((i) => i.concepto.toLowerCase().includes(term)),
    );
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredReceipts().length / this.pageSize)),
  );

  protected readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const pages: number[] = [];
    for (let i = 1; i <= total; i++) {
      pages.push(i);
    }
    return pages;
  });

  protected readonly paginatedReceipts = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    const start = (safePage - 1) * this.pageSize;
    return this.filteredReceipts().slice(start, start + this.pageSize);
  });

  protected onSearchInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const cleaned = input.value.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\-\s/]/g, '').slice(0, 30);
    if (input.value !== cleaned) input.value = cleaned;
    this.searchTerm.set(cleaned);
    this.currentPage.set(1);
  }

  protected goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
  }

  protected openQuickView(receipt: Receipt): void {
    this.selectedReceipt.set(receipt);
  }

  protected settlePendingBalance(): void {
    this.store.openStripeCheckout();
  }

  protected settleAppointmentBalance(appointmentId: string): void {
    this.store.openStripeCheckout(appointmentId);
  }

  protected onStripePaid(): void {
    this.currentPage.set(1);
  }

  protected onEscape(): void {
    if (this.selectedReceipt()) {
      this.selectedReceipt.set(null);
    }
  }

  protected downloadReceiptPdf(receipt: Receipt): void {
    this.store.downloadReceiptDocument(receipt);
  }
}
