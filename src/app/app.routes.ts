import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: 'admin',
    loadComponent: () =>
      import('./features/admin/admin.component').then((m) => m.AdminComponent),
  },
  {
    path: 'i/:slug',
    loadComponent: () =>
      import('./features/invitation-public/invitation-public.component').then(
        (m) => m.InvitationPublicComponent,
      ),
  },
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
  },
];
