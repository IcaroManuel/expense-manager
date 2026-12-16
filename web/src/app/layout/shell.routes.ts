import { Routes } from '@angular/router';

export const shellRoutes: Routes = [
  { path: 'dashboard', loadComponent: () => import('../features/dashboard/dashboard').then(m => m.Dashboard) },
  { path: 'categories', loadComponent: () => import('../features/categories/categories').then(m => m.Categories) },
  { path: 'analytics', loadComponent: () => import('../features/analytics/analytics').then(m => m.Analytics) },
];
