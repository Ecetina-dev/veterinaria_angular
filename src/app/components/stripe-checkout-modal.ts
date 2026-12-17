import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {HttpClient} from '@angular/common/http';
import {FormBuilder, ReactiveFormsModule, Validators} from '@angular/forms';
import {MatIconModule} from '@angular/material/icon';
import {Receipt} from '../models/clinic.models';
import {ClinicStore} from '../services/clinic-store';
import {
  cardExpiryValidator,
  luhnCardValidator,
  personNameValidator,
  sanitizeCardExpiryInput,
  sanitizeCardNumberInput,
  sanitizeDigitsInput,
  sanitizeEmailInput,
  sanitizeLettersInput,
  strictEmailValidator,
} from '../utils/validators';

interface PaymentsConfigResponse {
  stripeConfigured: boolean;
  currency: string;
}

interface CheckoutSessionResponse {
  configured: boolean;
  sessionId?: string;
  url?: string;
  error?: string;
}

interface VerifiedPaymentResponse {
  verified: boolean;
  mode: 'stripe' | 'sandbox';
  amountPaidMxn: number;
  appointmentIds: string[];
  metodoPago: string;
  autorizacion: string;
  receipt?: Receipt;
}

@Component({
  selector: 'app-stripe-checkout-modal',
  imports: [ReactiveFormsModule, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'closeModal()',
  },
  template: `
    @if (appointments(); as targets) {
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stripeCheckoutTitle"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      >
        <button
          type="button"
          tabindex="-1"
          aria-label="Cerrar pasarela de pago"
          class="fixed inset-0 bg-black/50 backdrop-blur-[1px] cursor-default"
          (click)="closeModal()"
        ></button>

        <div
          class="relative z-10 bg-surface-container-lowest rounded-2xl w-full max-w-xl p-6 sm:p-7 shadow-xl border border-outline-variant my-8 space-y-5"
        >
          <!-- Modal Header -->
          <div class="flex items-start justify-between gap-4 pb-4 border-b border-outline-variant">
            <div class="flex items-center gap-3">
              <div
                class="w-10 h-10 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shrink-0"
              >
                <mat-icon class="text-[22px]">lock</mat-icon>
              </div>
              <div>
                <h2 id="stripeCheckoutTitle" class="text-xl font-bold text-primary">
                  Pasarela segura de pago
                </h2>
                <p class="text-xs text-on-surface-variant mt-0.5 flex items-center gap-1.5">
                  <span>Procesado con</span>
                  <strong class="text-primary font-semibold">stripe.com</strong>
                  <span>· Cifrado TLS y emisión automática de comprobante</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Cerrar"
              [disabled]="processing()"
              (click)="closeModal()"
              class="w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <!-- Summary of Appointments to Settle -->
          <div class="rounded-xl bg-surface-container-low border border-outline-variant/60 p-4 space-y-3">
            <div class="flex items-center justify-between text-xs font-semibold text-on-surface-variant uppercase tracking-wide">
              <span>Conceptos a liquidar ({{ targets.length }})</span>
              <span>Moneda: MXN</span>
            </div>

            <div class="space-y-2 max-h-36 overflow-y-auto pr-1">
              @for (appt of targets; track appt.id) {
                <div class="flex items-center justify-between gap-3 text-sm">
                  <div class="min-w-0">
                    <p class="font-semibold text-on-surface truncate">
                      {{ appt.petName }} · {{ appt.serviceName }}
                    </p>
                    <p class="text-xs text-on-surface-variant font-mono">{{ appt.folio }}</p>
                  </div>
                  <span class="font-semibold text-primary tabular-nums whitespace-nowrap">
                    {{ store.formatCurrency(appt.saldoPendiente) }}
                  </span>
                </div>
              }
            </div>

            <div class="pt-3 border-t border-outline-variant space-y-1 text-xs text-on-surface-variant">
              <div class="flex justify-between">
                <span>Subtotal estimado</span>
                <span class="tabular-nums">{{ store.formatCurrency(subtotalAmount()) }}</span>
              </div>
              <div class="flex justify-between">
                <span>IVA (16% incluido)</span>
                <span class="tabular-nums">{{ store.formatCurrency(ivaAmount()) }}</span>
              </div>
              <div class="flex justify-between items-center pt-1.5 text-base font-bold text-primary">
                <span>Total a pagar</span>
                <span class="tabular-nums">{{ store.formatCurrency(totalAmount()) }}</span>
              </div>
            </div>
          </div>

          @if (errorMessage()) {
            <div
              role="alert"
              class="rounded-lg bg-error-container text-on-error-container px-4 py-3 text-xs font-medium flex items-start gap-2"
            >
              <mat-icon class="text-[18px] shrink-0">error_outline</mat-icon>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          @if (loadingConfig()) {
            <div class="py-6 text-center text-sm text-on-surface-variant">
              Conectando con el servicio de pagos...
            </div>
          } @else if (stripeConfigured()) {
            <!-- Real stripe.com Checkout Flow -->
            <div class="space-y-4">
              <div class="rounded-lg bg-secondary-fixed/50 border border-secondary/20 px-4 py-3 text-xs text-on-surface space-y-1">
                <p class="font-semibold text-primary flex items-center gap-1.5">
                  <mat-icon class="text-[16px] text-success">verified_user</mat-icon>
                  <span>Stripe Checkout activo</span>
                </p>
                <p class="text-on-surface-variant">
                  Se abrirá la ventana oficial de <strong>checkout.stripe.com</strong> para completar
                  el pago con tarjeta de crédito o débito de forma segura.
                </p>
              </div>

              @if (fallbackCheckoutUrl(); as directUrl) {
                <div class="rounded-lg banner-warning border p-3 text-xs space-y-2">
                  <p class="font-medium">
                    Tu navegador bloqueó la ventana emergente. Abre Stripe directamente con este enlace:
                  </p>
                  <a
                    [href]="directUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center gap-1.5 font-semibold underline"
                  >
                    <span>Ir a checkout.stripe.com</span>
                    <mat-icon class="text-[16px]">open_in_new</mat-icon>
                  </a>
                </div>
              }

              <div class="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  [disabled]="processing()"
                  (click)="closeModal()"
                  class="h-10 px-4 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container cursor-pointer disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  [disabled]="processing()"
                  (click)="startRealStripeCheckout()"
                  class="h-10 px-5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <mat-icon class="text-[18px]">credit_card</mat-icon>
                  <span>
                    {{
                      processing()
                        ? 'Esperando confirmación de Stripe...'
                        : 'Continuar a Stripe.com'
                    }}
                  </span>
                </button>
              </div>
            </div>
          } @else {
            <!-- Interactive Stripe Sandbox Card Form (active when STRIPE_SECRET_KEY is not set) -->
            <div class="space-y-4">
              <div
                class="rounded-lg px-4 py-3 text-xs flex items-start justify-between gap-3 border border-secondary/20 bg-surface-container-low"
              >
                <div class="space-y-0.5 text-on-surface-variant">
                  <p class="font-semibold text-primary">
                    Modo de pruebas Stripe (sin llave STRIPE_SECRET_KEY configurada)
                  </p>
                  <p>
                    Agrega <code class="font-mono text-primary">STRIPE_SECRET_KEY</code> en
                    Settings &gt; Secrets para redirigir a <code class="font-mono">stripe.com</code>,
                    o liquida ahora con una tarjeta de prueba validada.
                  </p>
                </div>
                <button
                  type="button"
                  (click)="fillStripeTestCard()"
                  class="shrink-0 h-10 px-3 rounded-lg border border-outline bg-surface-container-lowest text-primary hover:bg-surface-container text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Usar tarjeta 4242
                </button>
              </div>

              <form [formGroup]="cardForm" (ngSubmit)="submitSandboxPayment()" class="space-y-4" novalidate>
                <div>
                  <label class="block text-xs font-semibold text-on-surface mb-1.5" for="stripeHolder">
                    Nombre en la tarjeta <span class="text-danger">*</span>
                  </label>
                  <input
                    id="stripeHolder"
                    type="text"
                    maxlength="80"
                    formControlName="cardholderName"
                    (input)="onHolderInput($event)"
                    placeholder="Nombre completo como aparece en la tarjeta"
                    class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    [class.border-danger]="isCardFieldInvalid('cardholderName')"
                    [class.border-outline]="!isCardFieldInvalid('cardholderName')"
                  />
                  @if (isCardFieldInvalid('cardholderName')) {
                    <p class="text-xs text-danger mt-1">
                      Ingresa solo letras y espacios (sin números ni símbolos).
                    </p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-on-surface mb-1.5" for="stripeCardNumber">
                    Número de tarjeta (16 dígitos) <span class="text-danger">*</span>
                  </label>
                  <input
                    id="stripeCardNumber"
                    type="text"
                    inputmode="numeric"
                    maxlength="19"
                    autocomplete="cc-number"
                    formControlName="cardNumber"
                    (input)="onCardNumberInput($event)"
                    placeholder="4242 4242 4242 4242"
                    class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm font-mono text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    [class.border-danger]="isCardFieldInvalid('cardNumber')"
                    [class.border-outline]="!isCardFieldInvalid('cardNumber')"
                  />
                  @if (isCardFieldInvalid('cardNumber')) {
                    <p class="text-xs text-danger mt-1">
                      Ingresa una tarjeta válida de 16 dígitos numéricos.
                    </p>
                  }
                </div>

                <div class="grid grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-semibold text-on-surface mb-1.5" for="stripeExpiry">
                      Vencimiento (MM/AA) <span class="text-danger">*</span>
                    </label>
                    <input
                      id="stripeExpiry"
                      type="text"
                      inputmode="numeric"
                      maxlength="5"
                      autocomplete="cc-exp"
                      formControlName="expiry"
                      (input)="onExpiryInput($event)"
                      placeholder="12/28"
                      class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm font-mono text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      [class.border-danger]="isCardFieldInvalid('expiry')"
                      [class.border-outline]="!isCardFieldInvalid('expiry')"
                    />
                    @if (isCardFieldInvalid('expiry')) {
                      <p class="text-xs text-danger mt-1">Formato MM/AA vigente.</p>
                    }
                  </div>

                  <div>
                    <label class="block text-xs font-semibold text-on-surface mb-1.5" for="stripeCvc">
                      Código CVC <span class="text-danger">*</span>
                    </label>
                    <input
                      id="stripeCvc"
                      type="password"
                      inputmode="numeric"
                      maxlength="4"
                      autocomplete="cc-csc"
                      formControlName="cvc"
                      (input)="onCvcInput($event)"
                      placeholder="123"
                      class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm font-mono text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      [class.border-danger]="isCardFieldInvalid('cvc')"
                      [class.border-outline]="!isCardFieldInvalid('cvc')"
                    />
                    @if (isCardFieldInvalid('cvc')) {
                      <p class="text-xs text-danger mt-1">3 o 4 dígitos numéricos.</p>
                    }
                  </div>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-on-surface mb-1.5" for="stripeEmail">
                    Correo para envío de comprobante <span class="text-danger">*</span>
                  </label>
                  <input
                    id="stripeEmail"
                    type="email"
                    maxlength="120"
                    formControlName="receiptEmail"
                    (input)="onEmailInput($event)"
                    placeholder="tutor&#64;correo.com"
                    class="w-full h-10 px-3 rounded-lg border bg-surface-container-lowest text-sm text-on-surface focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    [class.border-danger]="isCardFieldInvalid('receiptEmail')"
                    [class.border-outline]="!isCardFieldInvalid('receiptEmail')"
                  />
                  @if (isCardFieldInvalid('receiptEmail')) {
                    <p class="text-xs text-danger mt-1">
                      El correo debe incluir &#64; y un dominio válido (sin espacios).
                    </p>
                  }
                </div>

                <div class="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-outline-variant">
                  <button
                    type="button"
                    [disabled]="processing()"
                    (click)="closeModal()"
                    class="h-10 px-4 rounded-lg border border-outline text-primary text-sm font-semibold hover:bg-surface-container cursor-pointer disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    [disabled]="processing()"
                    class="h-10 px-5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <mat-icon class="text-[18px]">credit_score</mat-icon>
                    <span>
                      {{
                        processing()
                          ? 'Procesando pago...'
                          : 'Pagar ' + store.formatCurrency(totalAmount())
                      }}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class StripeCheckoutModal {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  private readonly destroyRef = inject(DestroyRef);
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  protected readonly store = inject(ClinicStore);

  readonly paymentCompleted = output<Receipt>();

  protected readonly appointments = this.store.stripeCheckoutAppointments;
  protected readonly loadingConfig = signal(false);
  protected readonly stripeConfigured = signal(false);
  protected readonly processing = signal(false);
  protected readonly submitted = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly fallbackCheckoutUrl = signal<string | null>(null);

  protected readonly totalAmount = computed(() => {
    const list = this.appointments() ?? [];
    return list.reduce((sum, item) => sum + item.saldoPendiente, 0);
  });

  protected readonly subtotalAmount = computed(() =>
    Number((this.totalAmount() / 1.16).toFixed(2)),
  );

  protected readonly ivaAmount = computed(() =>
    Number((this.totalAmount() - this.subtotalAmount()).toFixed(2)),
  );

  protected readonly cardForm = this.fb.nonNullable.group({
    cardholderName: ['', [Validators.required, personNameValidator(3, 80)]],
    cardNumber: ['', [Validators.required, luhnCardValidator()]],
    expiry: ['', [Validators.required, cardExpiryValidator()]],
    cvc: ['', [Validators.required, Validators.pattern(/^\d{3,4}$/)]],
    receiptEmail: ['', [Validators.required, strictEmailValidator()]],
  });

  private popupPollTimer: ReturnType<typeof setInterval> | null = null;
  private activePopup: Window | null = null;

  constructor() {
    effect(() => {
      const targets = this.appointments();
      if (!targets || targets.length === 0) return;

      this.submitted.set(false);
      this.errorMessage.set(null);
      this.fallbackCheckoutUrl.set(null);
      this.processing.set(false);

      const user = this.store.currentUser();
      this.cardForm.reset({
        cardholderName: user.fullName,
        cardNumber: '',
        expiry: '',
        cvc: '',
        receiptEmail: user.email,
      });

      this.loadingConfig.set(true);
      this.http.get<PaymentsConfigResponse>('/api/payments/config').subscribe({
        next: (cfg) => {
          this.stripeConfigured.set(Boolean(cfg.stripeConfigured));
          this.loadingConfig.set(false);
        },
        error: () => {
          this.stripeConfigured.set(false);
          this.loadingConfig.set(false);
        },
      });
    });

    if (this.isBrowser) {
      const onMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        const data = event.data as {type?: string; sessionId?: string} | null;
        if (!data?.type) return;

        if (data.type === 'STRIPE_CHECKOUT_SUCCESS' && data.sessionId) {
          this.clearPopupPoll();
          this.verifyStripeSession(data.sessionId);
        } else if (data.type === 'STRIPE_CHECKOUT_CANCEL') {
          this.clearPopupPoll();
          this.processing.set(false);
          this.errorMessage.set('El pago en stripe.com fue cancelado. Puedes intentarlo de nuevo.');
        }
      };

      window.addEventListener('message', onMessage);
      this.destroyRef.onDestroy(() => {
        window.removeEventListener('message', onMessage);
        this.clearPopupPoll();
      });
    }
  }

  protected isCardFieldInvalid(
    field: 'cardholderName' | 'cardNumber' | 'expiry' | 'cvc' | 'receiptEmail',
  ): boolean {
    const control = this.cardForm.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected onHolderInput(event: Event): void {
    sanitizeLettersInput(event, this.cardForm.controls.cardholderName, 80);
  }

  protected onCardNumberInput(event: Event): void {
    sanitizeCardNumberInput(event, this.cardForm.controls.cardNumber);
  }

  protected onExpiryInput(event: Event): void {
    sanitizeCardExpiryInput(event, this.cardForm.controls.expiry);
  }

  protected onCvcInput(event: Event): void {
    sanitizeDigitsInput(event, this.cardForm.controls.cvc, 4);
  }

  protected onEmailInput(event: Event): void {
    sanitizeEmailInput(event, this.cardForm.controls.receiptEmail);
  }

  protected fillStripeTestCard(): void {
    const user = this.store.currentUser();
    this.cardForm.patchValue({
      cardholderName: user.fullName || 'Mariana González Ortega',
      cardNumber: '4242 4242 4242 4242',
      expiry: '12/28',
      cvc: '424',
      receiptEmail: user.email || 'mariana.gonzalez@correo.com',
    });
    this.errorMessage.set(null);
  }

  protected startRealStripeCheckout(): void {
    const targets = this.appointments();
    if (!targets || targets.length === 0 || !this.isBrowser) return;

    this.processing.set(true);
    this.errorMessage.set(null);
    this.fallbackCheckoutUrl.set(null);

    this.http
      .post<CheckoutSessionResponse>(
        '/api/payments/create-checkout-session',
        {
          appointmentIds: targets.map((t) => t.id),
        },
        {
          withCredentials: true,
          headers: {'X-Clinic-Tenant': this.store.activeTenantId()},
        },
      )
      .subscribe({
        next: (res) => {
          if (!res.configured || !res.url) {
            this.processing.set(false);
            this.stripeConfigured.set(false);
            this.errorMessage.set(
              res.error || 'No se pudo iniciar la sesión de checkout en stripe.com.',
            );
            return;
          }

          const popup = window.open(
            res.url,
            'stripe_checkout',
            'width=560,height=740,menubar=no,toolbar=no',
          );
          if (!popup) {
            this.processing.set(false);
            this.fallbackCheckoutUrl.set(res.url);
            return;
          }

          this.activePopup = popup;
          this.clearPopupPoll();
          this.popupPollTimer = setInterval(() => {
            if (this.activePopup && this.activePopup.closed) {
              this.clearPopupPoll();
              this.processing.set(false);
            }
          }, 500);
        },
        error: (err) => {
          this.processing.set(false);
          this.errorMessage.set(
            err?.error?.error || 'Error al conectar con stripe.com. Intenta nuevamente.',
          );
        },
      });
  }

  protected submitSandboxPayment(): void {
    this.submitted.set(true);
    this.errorMessage.set(null);

    if (this.cardForm.invalid) {
      this.cardForm.markAllAsTouched();
      this.errorMessage.set(
        'Revisa los datos de tu tarjeta: número válido de 16 dígitos, vencimiento MM/AA vigente, CVC y correo con @.',
      );
      return;
    }

    const targets = this.appointments();
    if (!targets || targets.length === 0) return;

    this.processing.set(true);
    const val = this.cardForm.getRawValue();

    this.http
      .post<VerifiedPaymentResponse>(
        '/api/payments/sandbox-charge',
        {
          ...val,
          appointmentIds: targets.map((t) => t.id),
        },
        {
          withCredentials: true,
          headers: {'X-Clinic-Tenant': this.store.activeTenantId()},
        },
      )
      .subscribe({
        next: (res) => {
          this.processing.set(false);
          const receipt = this.store.payPendingBalance(undefined, {
            metodoPago: res.metodoPago,
            autorizacion: res.autorizacion,
            appointmentIds: res.appointmentIds,
            receipt: res.receipt,
          });
          if (receipt) {
            this.paymentCompleted.emit(receipt);
          }
        },
        error: (err) => {
          this.processing.set(false);
          this.errorMessage.set(
            err?.error?.error || 'No se pudo procesar el pago. Verifica los datos ingresados.',
          );
        },
      });
  }

  protected closeModal(): void {
    if (this.processing()) return;
    this.clearPopupPoll();
    this.store.closeStripeCheckout();
  }

  private verifyStripeSession(sessionId: string): void {
    this.processing.set(true);
    this.http
      .post<VerifiedPaymentResponse>(
        '/api/payments/verify-session',
        {sessionId},
        {
          withCredentials: true,
          headers: {'X-Clinic-Tenant': this.store.activeTenantId()},
        },
      )
      .subscribe({
        next: (res) => {
          this.processing.set(false);
          const receipt = this.store.payPendingBalance(undefined, {
            metodoPago: res.metodoPago,
            autorizacion: res.autorizacion,
            appointmentIds: res.appointmentIds,
            receipt: res.receipt,
          });
          if (receipt) {
            this.paymentCompleted.emit(receipt);
          }
        },
      error: (err) => {
        this.processing.set(false);
        this.errorMessage.set(
          err?.error?.error || 'No se pudo verificar el pago en stripe.com.',
        );
      },
    });
  }

  private clearPopupPoll(): void {
    if (this.popupPollTimer) {
      clearInterval(this.popupPollTimer);
      this.popupPollTimer = null;
    }
    this.activePopup = null;
  }
}
