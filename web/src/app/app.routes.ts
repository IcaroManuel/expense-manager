import { Routes } from '@angular/router';
import { signedIn } from './core/session';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', loadComponent: () => import('./features/auth/login').then(m => m.Login) },
  { path: 'auth-callback', loadComponent: () => import('./features/auth/callback').then(m => m.Callback) },
  {
    path: '',
    canActivate: [signedIn],
    loadComponent: () => import('./layout/shell').then(m => m.Shell),
    loadChildren: () => import('./layout/shell.routes').then(m => m.shellRoutes),
  },
];
