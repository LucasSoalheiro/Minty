import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { FinanceService } from '../../../../core/data/finance.service';
import { money } from '../../../../core/data/format';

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
        @for (option of filters(); track option.id) {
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

      @if (!finance.loaded()) {
        <div class="card-grid">
          @for (i of [1, 2, 3]; track i) {
            <div class="skeleton" style="height: 11rem"></div>
          }
        </div>
      } @else {
        <div class="card-grid">
          @for (account of visible(); track account.id) {
            <a
              class="card tile"
              [class.tile--inactive]="!account.isActive"
              [routerLink]="account.isActive ? ['/dashboard/accounts', account.id] : ['/dashboard/accounts', account.id, 'transactions']"
            >
              <div class="tile__top">
                <span class="icon-tile" [class.icon-tile--neutral]="!account.isActive">{{ account.name.charAt(0) }}</span>
                <span class="pill" [class.pill--active]="account.isActive">{{ account.isActive ? 'Active' : 'Deactivated' }}</span>
              </div>
              <p class="tile__label">{{ account.name }}</p>
              <p class="tile__value">{{ money(account.balance) }}</p>
              <div class="tile__foot">
                <span class="see-all">{{ account.isActive ? 'View details' : 'View history' }}</span>
                <svg pIcon="chevron-right" size="12" class="text-surface-300" aria-hidden="true"></svg>
              </div>
            </a>
          } @empty {
            <div class="empty" style="grid-column: 1 / -1">
              <strong>{{ filter() === 'inactive' ? 'No deactivated accounts' : 'No accounts yet' }}</strong>
              @if (filter() !== 'inactive') {
                Create an account to start tracking your money.
              }
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class Accounts {
  protected readonly finance = inject(FinanceService);
  protected readonly money = money;
  protected readonly filter = signal<Filter>('active');

  protected readonly filters = computed<{ id: Filter; label: string; count: number }[]>(() => [
    { id: 'active', label: 'Active', count: this.finance.activeAccounts().length },
    { id: 'inactive', label: 'Inactive', count: this.finance.inactiveAccounts().length },
    { id: 'all', label: 'All', count: this.finance.accounts().length },
  ]);

  protected readonly visible = computed(() => {
    switch (this.filter()) {
      case 'active':
        return this.finance.activeAccounts();
      case 'inactive':
        return this.finance.inactiveAccounts();
      default:
        return this.finance.accounts();
    }
  });
}
