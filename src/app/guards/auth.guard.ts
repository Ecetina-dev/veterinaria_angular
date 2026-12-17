import {PLATFORM_ID, inject} from '@angular/core';
import {isPlatformBrowser} from '@angular/common';
import {CanActivateFn, Router} from '@angular/router';
import {ClinicStore} from '../services/clinic-store';

export const authGuard: CanActivateFn = async () => {
  const platformId = inject(PLATFORM_ID);
  const store = inject(ClinicStore);
  const router = inject(Router);

  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  const authed = await store.ensureSessionHydrated();
  if (authed) {
    return true;
  }
  return router.createUrlTree(['/auth/login']);
};
