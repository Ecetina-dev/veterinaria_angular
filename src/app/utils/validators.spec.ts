import {FormControl} from '@angular/forms';
import {
  cardExpiryValidator,
  luhnCardValidator,
  mexicanRfcValidator,
  microchip15Validator,
  personNameValidator,
  petLettersValidator,
  postalCodeMxValidator,
  strictEmailValidator,
  strongPasswordValidator,
} from './validators';

describe('Clinical & Fiscal Validators', () => {
  it('enforces @ and valid TLD on emails', () => {
    const validator = strictEmailValidator();
    expect(validator(new FormControl('mariana.gonzalez@correo.com'))).toBeNull();
    expect(validator(new FormControl('sin-arroba.com'))).toEqual({strictEmail: true});
    expect(validator(new FormControl('usuario@dominio'))).toEqual({strictEmail: true});
  });

  it('enforces strong passwords without spaces', () => {
    const validator = strongPasswordValidator();
    expect(validator(new FormControl('VetCare2026'))).toBeNull();
    expect(validator(new FormControl('weak123'))).toEqual({strongPassword: true});
    expect(validator(new FormControl('Vet Care2026'))).toEqual({strongPassword: true});
  });

  it('validates person and pet alphabetic names cleanly', () => {
    const person = personNameValidator();
    expect(person(new FormControl('Mariana González Ortega'))).toBeNull();
    expect(person(new FormControl('Mariana 123'))).toEqual({lettersOnly: true});

    const pet = petLettersValidator();
    expect(pet(new FormControl('Max'))).toBeNull();
    expect(pet(new FormControl('Max99'))).toEqual({lettersOnly: true});
  });

  it('validates 15-digit microchip and 5-digit Mexican postal codes', () => {
    const chip = microchip15Validator();
    expect(chip(new FormControl('981020034567890'))).toBeNull();
    expect(chip(new FormControl('12345'))).toEqual({microchip15: true});

    const cp = postalCodeMxValidator();
    expect(cp(new FormControl('06700'))).toBeNull();
    expect(cp(new FormControl('0670'))).toEqual({postalCodeMx: true});
  });

  it('validates SAT Mexican RFC persona física & persona moral patterns', () => {
    const rfc = mexicanRfcValidator();
    expect(rfc(new FormControl('XAXX010101000'))).toBeNull();
    expect(rfc(new FormControl('GOMM890412AB3'))).toBeNull();
    expect(rfc(new FormControl('CVP200115M42'))).toBeNull();
    expect(rfc(new FormControl('INVALIDO'))).toEqual({mexicanRfc: true});
  });

  it('validates 16-digit Luhn cards and MM/YY expiration', () => {
    const luhn = luhnCardValidator();
    expect(luhn(new FormControl('4242 4242 4242 4242'))).toBeNull();
    expect(luhn(new FormControl('4242 4242 4242 4241'))).toEqual({luhn: true});

    const exp = cardExpiryValidator();
    expect(exp(new FormControl('12/28'))).toBeNull();
    expect(exp(new FormControl('13/28'))).toEqual({expiryMonth: true});
    expect(exp(new FormControl('01/25'))).toEqual({expiredCard: true});
  });
});
