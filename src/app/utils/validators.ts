import {AbstractControl, ValidationErrors, ValidatorFn} from '@angular/forms';

export const STRICT_EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
export const PERSON_NAME_PATTERN = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s'.-]+$/;
export const PET_NAME_PATTERN = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s'-]+$/;
export const COLOR_PATTERN = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s,.-]+$/;
export const STRONG_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S{8,64}$/;
export const MEXICAN_RFC_PATTERN = /^([A-ZÑ&]{3,4})(\d{6})([A-Z\d]{3})$/;

export function strictEmailValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    if (!val) return null;
    return STRICT_EMAIL_PATTERN.test(val) ? null : {strictEmail: true};
  };
}

export function strongPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '');
    if (!val) return null;
    return STRONG_PASSWORD_PATTERN.test(val) ? null : {strongPassword: true};
  };
}

export function personNameValidator(minLen = 3, maxLen = 80): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    if (!val) return null;
    if (val.length < minLen || val.length > maxLen) return {nameLength: true};
    return PERSON_NAME_PATTERN.test(val) ? null : {lettersOnly: true};
  };
}

export function petLettersValidator(minLen = 2, maxLen = 40, required = true): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    if (!val) return required ? {required: true} : null;
    if (val.length < minLen || val.length > maxLen) return {textLength: true};
    return PET_NAME_PATTERN.test(val) ? null : {lettersOnly: true};
  };
}

export function microchip15Validator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    if (!val) return null;
    return /^\d{15}$/.test(val) ? null : {microchip15: true};
  };
}

export function mexicanRfcValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim().toUpperCase();
    if (!val) return null;
    return MEXICAN_RFC_PATTERN.test(val) ? null : {mexicanRfc: true};
  };
}

export function postalCodeMxValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    if (!val) return null;
    return /^\d{5}$/.test(val) ? null : {postalCodeMx: true};
  };
}

export function birthDateRangeValidator(maxIso: string, minIso = '1995-01-01'): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    if (!val) return null;
    if (val > maxIso) return {futureDate: true};
    if (val < minIso) return {tooOldDate: true};
    return null;
  };
}

export function luhnCardValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const digits = String(control.value ?? '').replace(/\s+/g, '');
    if (!digits) return null;
    if (!/^\d{16}$/.test(digits)) return {cardDigits: true};
    let sum = 0;
    let shouldDouble = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let digit = Number(digits[i]);
      if (shouldDouble) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      shouldDouble = !shouldDouble;
    }
    return sum % 10 === 0 ? null : {luhn: true};
  };
}

export function cardExpiryValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const val = String(control.value ?? '').trim();
    if (!val) return null;
    const match = /^(\d{2})\/(\d{2})$/.exec(val);
    if (!match) return {expiryFormat: true};
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) return {expiryMonth: true};
    if (year < 2026 || (year === 2026 && month < 12)) return {expiredCard: true};
    return null;
  };
}

// ---------------------------------------------------------------------------
// Real-time input sanitizers (strictly restrict what characters can be typed)
// ---------------------------------------------------------------------------
export function sanitizeEmailInput(event: Event, control: AbstractControl<string>): void {
  const input = event.target as HTMLInputElement;
  const cleaned = input.value.replace(/\s+/g, '').toLowerCase();
  if (input.value !== cleaned) input.value = cleaned;
  control.setValue(cleaned, {emitEvent: true});
}

export function sanitizeNoSpacesInput(
  event: Event,
  control: AbstractControl<string>,
  maxLen = 64,
): void {
  const input = event.target as HTMLInputElement;
  const cleaned = input.value.replace(/\s+/g, '').slice(0, maxLen);
  if (input.value !== cleaned) input.value = cleaned;
  control.setValue(cleaned, {emitEvent: true});
}

export function sanitizeDigitsInput(
  event: Event,
  control: AbstractControl<string>,
  maxLen: number,
): void {
  const input = event.target as HTMLInputElement;
  const cleaned = input.value.replace(/\D/g, '').slice(0, maxLen);
  if (input.value !== cleaned) input.value = cleaned;
  control.setValue(cleaned, {emitEvent: true});
}

export function sanitizeRfcInput(event: Event, control: AbstractControl<string>): void {
  const input = event.target as HTMLInputElement;
  const cleaned = input.value
    .toUpperCase()
    .replace(/[^A-ZÑ&0-9]/g, '')
    .slice(0, 13);
  if (input.value !== cleaned) input.value = cleaned;
  control.setValue(cleaned, {emitEvent: true});
}

export function sanitizeLettersInput(
  event: Event,
  control: AbstractControl<string>,
  maxLen = 80,
): void {
  const input = event.target as HTMLInputElement;
  const cleaned = input.value
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s'.-]/g, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, maxLen);
  if (input.value !== cleaned) input.value = cleaned;
  control.setValue(cleaned, {emitEvent: true});
}

export function sanitizeColorInput(
  event: Event,
  control: AbstractControl<string>,
  maxLen = 50,
): void {
  const input = event.target as HTMLInputElement;
  const cleaned = input.value
    .replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s,.-]/g, '')
    .slice(0, maxLen);
  if (input.value !== cleaned) input.value = cleaned;
  control.setValue(cleaned, {emitEvent: true});
}

export function sanitizeWeightInput(
  event: Event,
  control: AbstractControl<number | null>,
): void {
  const input = event.target as HTMLInputElement;
  let cleaned = input.value.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    cleaned = `${parts[0]}.${parts.slice(1).join('')}`;
  }
  if (parts.length === 2 && parts[1].length > 1) {
    cleaned = `${parts[0]}.${parts[1].slice(0, 1)}`;
  }
  if (input.value !== cleaned) input.value = cleaned;
  if (!cleaned) {
    control.setValue(null, {emitEvent: true});
    return;
  }
  const num = Number(cleaned);
  control.setValue(Number.isFinite(num) ? num : null, {emitEvent: true});
}

export function sanitizeCardNumberInput(event: Event, control: AbstractControl<string>): void {
  const input = event.target as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(0, 16);
  const formatted = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  if (input.value !== formatted) input.value = formatted;
  control.setValue(formatted, {emitEvent: true});
}

export function sanitizeCardExpiryInput(event: Event, control: AbstractControl<string>): void {
  const input = event.target as HTMLInputElement;
  const digits = input.value.replace(/\D/g, '').slice(0, 4);
  const formatted = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  if (input.value !== formatted) input.value = formatted;
  control.setValue(formatted, {emitEvent: true});
}
