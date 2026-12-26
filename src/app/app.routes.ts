import { Routes } from '@angular/router';

/** `fullscreen` pages hide the tab bar. */
export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/today/today').then((m) => m.TodayPage) },
  { path: 'week', loadComponent: () => import('./features/week/week').then((m) => m.WeekPage) },
  {
    path: 'medicines',
    loadComponent: () => import('./features/medicines/medicines').then((m) => m.MedicinesPage),
  },
  {
    path: 'inventory',
    loadComponent: () => import('./features/inventory/inventory').then((m) => m.InventoryPage),
  },
  {
    path: 'inventory/:id',
    loadComponent: () => import('./features/inventory/med-packs').then((m) => m.MedPacksPage),
  },
  {
    path: 'medicines/new',
    data: { fullscreen: true },
    loadComponent: () => import('./features/medicines/edit').then((m) => m.EditPage),
  },
  {
    path: 'medicines/:id',
    loadComponent: () => import('./features/medicines/detail').then((m) => m.DetailPage),
  },
  {
    path: 'medicines/:id/edit',
    data: { fullscreen: true },
    loadComponent: () => import('./features/medicines/edit').then((m) => m.EditPage),
  },
  {
    path: 'settings',
    data: { fullscreen: true },
    loadComponent: () => import('./features/settings/settings').then((m) => m.SettingsPage),
  },
  { path: '**', redirectTo: '' },
];
