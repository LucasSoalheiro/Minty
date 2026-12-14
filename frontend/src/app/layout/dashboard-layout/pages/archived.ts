import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { PIcon } from '@primeicons/angular/p-icon';
import { archivedAccounts, categories, money } from '../mock/mock-data';

@Component({
  imports: [PIcon],
  styleUrl: './dashboard-ui.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <header>
        <p class="eyebrow">History</p>
        <h2 class="large-title">Archived</h2>
        <p class="lead">Deactivated accounts and categories remain available to preserve your transaction history.</p>
      </header>

      <div class="segmented" role="tablist" aria-label="Archived items">
        <button type="button" role="tab" class="segment" [class.is-active]="tab() === 'accounts'" [attr.aria-selected]="tab() === 'accounts'" (click)="tab.set('accounts')">
          Accounts<small>{{ accounts.length }}</small>
        </button>
        <button type="button" role="tab" class="segment" [class.is-active]="tab() === 'categories'" [attr.aria-selected]="tab() === 'categories'" (click)="tab.set('categories')">
          Categories<small>{{ inactiveCategories.length }}</small>
        </button>
      </div>

      <div class="list">
        @if (tab() === 'accounts') {
          @for (account of accounts; track account.id) {
            <button type="button" class="row w-full text-left">
              <span class="icon-tile icon-tile--neutral" style="width: 2.25rem; height: 2.25rem; border-radius: 0.625rem">
                <svg pIcon="inbox" size="16" aria-hidden="true"></svg>
              </span>
              <span class="row__text">
                <strong>{{ account.name }}</strong>
                <small>Deactivated · balance {{ money(account.balance) }}</small>
              </span>
              <span class="see-all text-sm">View history</span>
              <svg pIcon="chevron-right" size="12" class="text-surface-300" aria-hidden="true"></svg>
            </button>
          }
        } @else {
          @for (category of inactiveCategories; track category.id) {
            <div class="row">
              <span class="icon-tile icon-tile--neutral" style="width: 2.25rem; height: 2.25rem; border-radius: 0.625rem">
                <svg [pIcon]="category.icon" size="16" aria-hidden="true"></svg>
              </span>
              <span class="row__text">
                <strong>{{ category.name }}</strong>
                <small>{{ category.description }}</small>
              </span>
              <span class="pill">Inactive</span>
            </div>
          }
        }
      </div>

      <p class="note">
        <strong>Read-only.</strong> Inactive items can’t be reactivated or used for new transactions, but their history is kept.
      </p>
    </div>
  `,
})
export class Archived {
  protected readonly money = money;
  protected readonly accounts = archivedAccounts;
  protected readonly inactiveCategories = categories.filter((c) => !c.active);
  protected readonly tab = signal<'accounts' | 'categories'>('accounts');
}
