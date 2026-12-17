import {Routes} from '@angular/router';
import {authGuard} from './guards/auth.guard';
import {PortalShell} from './layout/portal-shell';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/public/landing').then((m) => m.LandingPage),
  },
  {
    path: 'auth',
    children: [
      {
        path: 'login',
        loadComponent: () => import('./pages/auth/login').then((m) => m.LoginPage),
      },
      {
        path: 'register',
        loadComponent: () => import('./pages/auth/register').then((m) => m.RegisterPage),
      },
      {
        path: 'forgot-password',
        loadComponent: () =>
          import('./pages/auth/forgot-password').then((m) => m.ForgotPasswordPage),
      },
      {
        path: 'reset-password',
        loadComponent: () =>
          import('./pages/auth/reset-password').then((m) => m.ResetPasswordPage),
      },
      {
        path: '',
        redirectTo: 'login',
        pathMatch: 'full',
      },
    ],
  },
  {
    path: '',
    component: PortalShell,
    canActivate: [authGuard],
    children: [
      {
        path: 'inicio',
        loadComponent: () => import('./pages/portal/home').then((m) => m.HomePage),
      },
      {
        path: 'mascotas',
        loadComponent: () => import('./pages/portal/pets').then((m) => m.PetsPage),
      },
      {
        path: 'mascotas/nueva',
        loadComponent: () => import('./pages/portal/pet-form').then((m) => m.PetFormPage),
      },
      {
        path: 'mascotas/:id/editar',
        loadComponent: () => import('./pages/portal/pet-form').then((m) => m.PetFormPage),
      },
      {
        path: 'mascotas/:id',
        loadComponent: () => import('./pages/portal/pet-detail').then((m) => m.PetDetailPage),
      },
      {
        path: 'reservar-cita',
        loadComponent: () =>
          import('./pages/portal/book-appointment').then((m) => m.BookAppointmentPage),
      },
      {
        path: 'mis-citas',
        loadComponent: () => import('./pages/portal/appointments').then((m) => m.AppointmentsPage),
      },
      {
        path: 'mis-citas/:id',
        loadComponent: () =>
          import('./pages/portal/appointment-detail').then((m) => m.AppointmentDetailPage),
      },
      {
        path: 'pagos',
        loadComponent: () => import('./pages/portal/payments').then((m) => m.PaymentsPage),
      },
      {
        path: 'pagos/:folio',
        loadComponent: () =>
          import('./pages/portal/receipt-detail').then((m) => m.ReceiptDetailPage),
      },
      {
        path: 'perfil',
        loadComponent: () => import('./pages/portal/profile').then((m) => m.ProfilePage),
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
