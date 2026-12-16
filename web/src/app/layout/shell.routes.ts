import { Routes } from '@angular/router';

export const shellRoutes: Routes = [
  { path: 'inicio', loadComponent: () => import('../features/home/home').then(m => m.Home) },
  { path: 'dashboard', loadComponent: () => import('../features/dashboard/dashboard').then(m => m.Dashboard) },
  { path: 'categories', loadComponent: () => import('../features/categories/categories').then(m => m.Categories) },
  { path: 'analytics', loadComponent: () => import('../features/analytics/analytics').then(m => m.Analytics) },
  { path: 'mais', loadComponent: () => import('../features/more/more').then(m => m.More) },
];
