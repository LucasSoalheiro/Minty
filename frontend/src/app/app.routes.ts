import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { AuthLayout } from './layout/auth-layout/auth-layout';
import { PublicLayout } from './layout/public-layout/public-layout';
import { DashboardLayout } from './layout/dashboard-layout/dashboard-layout';
import { NoPage } from './layout/no-page/no-page';
import { authGuard, guestGuard } from './core/auth/auth.guards';
import { AuthService } from './core/auth/auth.service';
import { FinanceService } from './core/data/finance.service';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Minty',
    component: PublicLayout,
  },
  {
    path: '',
    component: AuthLayout,
    canActivateChild: [guestGuard],
    children: [
      {
        path: 'login',
        title: 'Sign in · Minty',
        loadComponent: () => import('./layout/auth-layout/components/login/login').then((m) => m.Login),
      },
      {
        path: 'register',
        title: 'Create account · Minty',
        loadComponent: () => import('./layout/auth-layout/components/register/register').then((m) => m.Register),
      },
    ],
  },
  // Legacy route, kept for links that still point to it
  { path: 'auth-login', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'logout',
    canActivate: [
      async () => {
        const router = inject(Router);
        inject(FinanceService).reset();
        await inject(AuthService).logout();
        return router.createUrlTree(['/login']);
      },
    ],
    children: [],
  },
  {
    path: 'dashboard',
    component: DashboardLayout,
    canActivate: [authGuard],
    children: [
      { path: '', title: 'Overview · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/dashboard-home').then((m) => m.DashboardHome) },
      { path: 'accounts', title: 'Accounts · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/account/accounts').then((m) => m.Accounts) },
      { path: 'accounts/new', title: 'New account · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/account/account-create').then((m) => m.AccountCreate) },
      { path: 'accounts/:accountId', title: 'Account · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/account/account-details').then((m) => m.AccountDetails) },
      { path: 'accounts/:accountId/transactions', title: 'Transactions · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/account/account-transactions').then((m) => m.AccountTransactions) },
      { path: 'transfer', title: 'Transfer · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/transfer').then((m) => m.Transfer) },
      { path: 'categories', title: 'Categories · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/categories').then((m) => m.Categories) },
      { path: 'archived', title: 'Archived · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/archived').then((m) => m.Archived) },
      { path: 'profile', title: 'Profile · Minty', loadComponent: () => import('./layout/dashboard-layout/pages/profile').then((m) => m.Profile) },
    ],
  },
  {
    path: '**',
    component: NoPage,
  },
];
