import {ChangeDetectionStrategy, Component, inject, signal} from '@angular/core';
import {HttpClient} from '@angular/common/http';
import {Router, RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {MatIconModule} from '@angular/material/icon';
import {ClinicStore} from '../services/clinic-store';
import {PrivacyModal} from '../components/privacy-modal';

@Component({
  selector: 'app-portal-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, PrivacyModal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    <div class="bg-background text-on-background antialiased min-h-screen transition-colors duration-150">
      <a
        href="#main-content"
        class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary-container focus:text-on-primary focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Saltar al contenido principal
      </a>

      <!-- Mobile sidebar backdrop -->
      @if (mobileMenuOpen()) {
        <button
          type="button"
          tabindex="-1"
          aria-label="Cerrar menú de navegación"
          class="fixed inset-0 z-30 bg-black/50 backdrop-blur-[1px] lg:hidden no-print cursor-default"
          (click)="mobileMenuOpen.set(false)"
        ></button>
      }

      <!-- SideNavBar (Fixed 260px on desktop, drawer on mobile) -->
      <aside
        aria-label="Menú lateral"
        class="fixed left-0 top-0 bottom-0 w-[260px] bg-[#002855] dark:bg-[#07111e] text-white border-r border-transparent dark:border-outline-variant z-40 flex flex-col justify-between h-full px-4 py-6 transition-transform duration-200 lg:translate-x-0 no-print"
        [class.-translate-x-full]="!mobileMenuOpen()"
        [class.translate-x-0]="mobileMenuOpen()"
      >
        <div>
          <!-- Brand Header -->
          <div class="flex items-center justify-between px-2 mb-8">
            <a
              routerLink="/inicio"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 min-w-0 rounded-lg"
            >
              <div
                class="w-10 h-10 rounded-lg bg-secondary-container flex items-center justify-center shrink-0"
              >
                <mat-icon class="text-on-secondary-container icon-filled">local_hospital</mat-icon>
              </div>
              <div class="min-w-0">
                <p class="text-base font-semibold text-white truncate leading-tight">
                  Clínica Veterinaria
                </p>
                <p class="text-xs text-[#afc8f2] truncate">Portal del cliente</p>
              </div>
            </a>
            <button
              type="button"
              aria-label="Cerrar menú"
              class="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-white hover:bg-white/10 shrink-0 cursor-pointer"
              (click)="mobileMenuOpen.set(false)"
            >
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <!-- Navigation Links -->
          <nav aria-label="Navegación principal" class="flex flex-col gap-1.5">
            <a
              routerLink="/inicio"
              routerLinkActive="bg-secondary-container text-on-secondary-container"
              #rlaInicio="routerLinkActive"
              [routerLinkActiveOptions]="{exact: true}"
              [attr.aria-current]="rlaInicio.isActive ? 'page' : null"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold text-white hover:bg-white/10 transition-all duration-150 whitespace-nowrap"
            >
              <mat-icon class="text-[20px]" [class.icon-filled]="rlaInicio.isActive">home</mat-icon>
              <span>Inicio</span>
            </a>

            <a
              routerLink="/mascotas"
              routerLinkActive="bg-secondary-container text-on-secondary-container"
              #rlaMascotas="routerLinkActive"
              [attr.aria-current]="rlaMascotas.isActive ? 'page' : null"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold text-white hover:bg-white/10 transition-all duration-150 whitespace-nowrap"
            >
              <mat-icon class="text-[20px]" [class.icon-filled]="rlaMascotas.isActive">pets</mat-icon>
              <span>Mis mascotas</span>
            </a>

            <a
              routerLink="/reservar-cita"
              routerLinkActive="bg-secondary-container text-on-secondary-container"
              #rlaReservar="routerLinkActive"
              [attr.aria-current]="rlaReservar.isActive ? 'page' : null"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold text-white hover:bg-white/10 transition-all duration-150 whitespace-nowrap"
            >
              <mat-icon class="text-[20px]" [class.icon-filled]="rlaReservar.isActive">calendar_add_on</mat-icon>
              <span>Reservar cita</span>
            </a>

            <a
              routerLink="/mis-citas"
              routerLinkActive="bg-secondary-container text-on-secondary-container"
              #rlaCitas="routerLinkActive"
              [attr.aria-current]="rlaCitas.isActive ? 'page' : null"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold text-white hover:bg-white/10 transition-all duration-150 whitespace-nowrap"
            >
              <mat-icon class="text-[20px]" [class.icon-filled]="rlaCitas.isActive">event_note</mat-icon>
              <span>Mis citas</span>
            </a>

            <a
              routerLink="/pagos"
              routerLinkActive="bg-secondary-container text-on-secondary-container"
              #rlaPagos="routerLinkActive"
              [attr.aria-current]="rlaPagos.isActive ? 'page' : null"
              (click)="mobileMenuOpen.set(false)"
              class="flex items-center gap-3 px-3 py-2.5 min-h-[42px] rounded-lg text-sm font-semibold text-white hover:bg-white/10 transition-all duration-150 whitespace-nowrap"
            >
              <mat-icon class="text-[20px]" [class.icon-filled]="rlaPagos.isActive">payments</mat-icon>
              <span>Pagos</span>
            </a>
          </nav>
        </div>

        <!-- Bottom Clinic Info Card -->
        <div class="px-3 py-3 rounded-lg bg-white/10 text-white border border-white/15 space-y-1">
          <div class="flex items-center gap-2 mb-1">
            <mat-icon class="text-[16px] text-[#95ccff]">apartment</mat-icon>
            <span class="text-xs font-semibold text-[#cde5ff] truncate">
              {{ store.activeTenant().shortName }}
            </span>
          </div>
          <p class="text-xs text-[#afc8f2]">Lun – Sáb · 08:00 a 20:00 h</p>
          <p class="text-xs text-[#afc8f2]">Urgencias: {{ store.activeTenant().phone }}</p>
        </div>
      </aside>

      <!-- Main Shell Wrapper -->
      <div class="lg:pl-[260px] min-h-screen flex flex-col print-reset">
        <!-- TopNavBar (64px) -->
        <header
          class="sticky top-0 z-20 bg-surface border-b border-outline-variant/40 shadow-sm flex justify-between items-center gap-2 w-full px-3 sm:px-8 h-16 no-print transition-colors duration-150"
        >
          <div class="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Abrir menú de navegación"
              [attr.aria-expanded]="mobileMenuOpen()"
              class="lg:hidden w-10 h-10 rounded-lg flex items-center justify-center text-on-surface-variant hover:bg-surface-container shrink-0 cursor-pointer"
              (click)="mobileMenuOpen.set(true)"
            >
              <mat-icon>menu</mat-icon>
            </button>
            <span class="text-base sm:text-xl font-bold tracking-tight text-primary truncate">
              Clínica Veterinaria
            </span>
          </div>

          <div class="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <label for="clinicTenantSelect" class="sr-only">Seleccionar sede clínica</label>
            <select
              id="clinicTenantSelect"
              [value]="store.activeTenantId()"
              (change)="onTenantChange($event)"
              aria-label="Sede de atención"
              class="block max-w-[128px] sm:max-w-none truncate h-10 px-2 sm:px-2.5 rounded-lg border border-outline-variant/70 bg-surface-container-low text-on-surface text-xs font-semibold focus:outline-none focus:border-primary cursor-pointer"
            >
              @for (tenant of store.tenants(); track tenant.id) {
                <option [value]="tenant.id">{{ tenant.shortName }}</option>
              }
            </select>

            <button
              type="button"
              (click)="store.toggleTheme()"
              [attr.aria-pressed]="store.isDarkMode()"
              [attr.aria-label]="store.isDarkMode() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              class="h-10 px-2.5 sm:px-3 rounded-lg border border-outline-variant/70 bg-surface-container-low text-on-surface-variant hover:bg-surface-container hover:text-on-surface text-xs font-semibold flex items-center gap-1.5 transition-all duration-150 cursor-pointer"
            >
              <mat-icon class="text-[18px]">
                {{ store.isDarkMode() ? 'light_mode' : 'dark_mode' }}
              </mat-icon>
              <span class="hidden md:inline">{{ store.isDarkMode() ? 'Claro' : 'Oscuro' }}</span>
            </button>

            <a
              routerLink="/perfil"
              routerLinkActive="bg-secondary-container/40 text-primary"
              #rlaPerfil="routerLinkActive"
              [attr.aria-current]="rlaPerfil.isActive ? 'page' : null"
              class="h-10 flex items-center gap-2 px-2.5 sm:px-3 rounded-lg text-sm font-semibold text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all duration-150 whitespace-nowrap"
            >
              @if (!avatarFailed() && store.currentUser().avatarUrl) {
                <img
                  [src]="store.currentUser().avatarUrl"
                  alt="Avatar del cliente"
                  referrerpolicy="no-referrer"
                  (error)="avatarFailed.set(true)"
                  class="w-7 h-7 rounded-full object-cover border border-outline-variant shrink-0"
                />
              } @else {
                <div
                  class="w-7 h-7 rounded-full bg-secondary-fixed text-on-secondary-fixed flex items-center justify-center text-xs font-semibold shrink-0"
                >
                  {{ store.currentUser().initials }}
                </div>
              }
              <span class="hidden sm:inline">Perfil</span>
            </a>

            <button
              type="button"
              aria-label="Cerrar sesión"
              (click)="logout()"
              class="h-10 flex items-center gap-1.5 px-2.5 sm:px-3 rounded-lg text-sm font-semibold text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-all duration-150 whitespace-nowrap cursor-pointer"
            >
              <mat-icon class="text-[18px]">logout</mat-icon>
              <span class="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        </header>

        <!-- Main Content Area -->
        <main
          id="main-content"
          tabindex="-1"
          class="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-8 py-6 sm:py-8 outline-none print-reset"
        >
          <router-outlet />
        </main>
      </div>

      <!-- Toast Notification -->
      @if (store.toastMessage()) {
        <div
          role="status"
          aria-live="polite"
          class="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 max-w-[calc(100vw-2rem)] z-50 flex items-center gap-2.5 px-4 py-3 rounded-lg bg-primary-container text-on-primary shadow-lg text-sm font-medium no-print"
        >
          <mat-icon class="text-[20px] shrink-0">
            {{ store.toastTone() === 'warning' ? 'info' : 'check_circle' }}
          </mat-icon>
          <span>{{ store.toastMessage() }}</span>
        </div>
      }

      <app-privacy-modal />
    </div>
  `,
})
export class PortalShell {
  protected readonly store = inject(ClinicStore);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  protected readonly mobileMenuOpen = signal(false);
  protected readonly avatarFailed = signal(false);

  protected onEscape(): void {
    if (this.mobileMenuOpen()) {
      this.mobileMenuOpen.set(false);
    }
  }

  protected onTenantChange(event: Event): void {
    const tenantId = (event.target as HTMLSelectElement).value;
    if (tenantId) {
      void this.store.switchTenant(tenantId);
    }
  }

  protected logout(): void {
    this.http.post('/api/auth/logout', {}, {withCredentials: true}).subscribe({
      next: () => {
        this.store.logout();
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.store.logout();
        this.router.navigate(['/auth/login']);
      },
    });
  }
}
