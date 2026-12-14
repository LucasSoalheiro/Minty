import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { accounts, archivedAccounts, money } from '../../mock/mock-data';

type Filter = 'active' | 'inactive' | 'all';

@Component({
  imports: [RouterLink, PIcon],
  styleUrl: '../dashboard-ui.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header class="page-head">
        <div>
          <p class="eyebrow">Organization</p>
          <h2 class="large-title">My accounts</h2>
          <p class="lead">Manage your balances and transactions.</p>
        </div>
        <a routerLink="/dashboard/accounts/new" class="btn btn--primary">
          <svg pIcon="plus" size="14" aria-hidden="true"></svg>
          New account
        </a>
      </header>

      <div class="segmented" role="tablist" aria-label="Filter accounts">
        @for (option of filters; track option.id) {
          <button
            type="button"
            role="tab"
            class="segment"
            [class.is-active]="filter() === option.id"
            [attr.aria-selected]="filter() === option.id"
            (click)="filter.set(option.id)"
          >
            {{ option.label }}<small>{{ option.count }}</small>
          </button>
        }
      </div>

      <div class="card-grid">
        @for (account of visible(); track account.id; let i = $index) {
          @if (account.active) {
            <a class="card tile" [routerLink]="['/dashboard/accounts', account.id]">
              <div class="tile__top">
                <span class="icon-tile">{{ account.name.charAt(0) }}</span>
                <span class="pill pill--active">Active</span>
              </div>
              <p class="tile__label">{{ account.name }}</p>
              <p class="tile__value">{{ money(account.balance) }}</p>
              <div class="tile__foot">
                <span class="see-all">View details</span>
                <svg pIcon="chevron-right" size="12" class="text-surface-300" aria-hidden="true"></svg>
              </div>
            </a>
          } @else {
            <article class="card tile tile--inactive" aria-label="{{ account.name }} (inactive)">
              <div class="tile__top">
                <span class="icon-tile icon-tile--neutral">{{ account.name.charAt(0) }}</span>
                <span class="pill">Inactive</span>
              </div>
              <p class="tile__label">{{ account.name }}</p>
              <p class="tile__value">{{ money(account.balance) }}</p>
              <div class="tile__foot">
                <a routerLink="/dashboard/archived" class="see-all">View in Archived</a>
              </div>
            </article>
          }
        }
      </div>
    </div>
  `,
})
export class Accounts {
  protected readonly money = money;
  protected readonly filter = signal<Filter>('active');
  protected readonly filters: { id: Filter; label: string; count: number }[] = [
    { id: 'active', label: 'Active', count: accounts.length },
    { id: 'inactive', label: 'Inactive', count: archivedAccounts.length },
    { id: 'all', label: 'All', count: accounts.length + archivedAccounts.length },
  ];

  protected readonly visible = computed(() => {
    switch (this.filter()) {
      case 'active':
        return accounts;
      case 'inactive':
        return archivedAccounts;
      default:
        return [...accounts, ...archivedAccounts];
    }
  });
}
