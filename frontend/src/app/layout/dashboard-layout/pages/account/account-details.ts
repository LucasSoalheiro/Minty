import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { accounts, money, statusLabel, transactions } from '../../mock/mock-data';

@Component({
  imports: [RouterLink, PIcon],
  styleUrls: ['../dashboard-ui.scss', './account-details.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <a routerLink="/dashboard/accounts" class="back-link">
        <svg pIcon="chevron-left" size="12" aria-hidden="true"></svg>
        Accounts
      </a>

      <section class="account-hero" aria-labelledby="account-name">
        <div class="account-hero__glow" aria-hidden="true"></div>
        <div class="account-hero__top">
          <div>
            <span class="account-hero__status">Active</span>
            <h2 id="account-name" class="account-hero__name">{{ account.name }}</h2>
            <button type="button" class="account-hero__id" (click)="copyId()" [attr.aria-label]="'Copy account ID ' + account.id">
              ID {{ account.id }}
              <svg [pIcon]="copied() ? 'check' : 'copy'" size="12" aria-hidden="true"></svg>
              <span class="sr-only" aria-live="polite">{{ copied() ? 'Copied' : '' }}</span>
            </button>
          </div>
          <div class="account-hero__balance">
            <p>Available balance</p>
            <strong>{{ money(account.balance) }}</strong>
          </div>
        </div>

        <div class="account-hero__actions">
          @for (action of actions; track action.label) {
            @if (action.route) {
              <a class="hero-action" [routerLink]="action.route">
                <span><svg [pIcon]="action.icon" size="18" aria-hidden="true"></svg></span>
                {{ action.label }}
              </a>
            } @else {
              <button type="button" class="hero-action">
                <span><svg [pIcon]="action.icon" size="18" aria-hidden="true"></svg></span>
                {{ action.label }}
              </button>
            }
          }
        </div>
      </section>

      <section aria-labelledby="latest-title">
        <header class="group-head">
          <h3 id="latest-title" class="section-title">Latest transactions</h3>
          <a [routerLink]="['/dashboard/accounts', account.id, 'transactions']" class="see-all">Full statement</a>
        </header>
        <div class="list">
          @for (item of latest; track item.id) {
            <div class="row" [class.row--muted]="item.status === 'CANCELLED'">
              <span class="badge" [class.badge--in]="item.type === 'INFLOW'">
                <svg [pIcon]="item.type === 'INFLOW' ? 'arrow-down-left' : 'arrow-up-right'" size="14" aria-hidden="true"></svg>
              </span>
              <span class="row__text">
                <strong>{{ item.description }}</strong>
                <small>{{ item.category }} · {{ item.date }}</small>
              </span>
              <span class="row__end">
                <span class="amount" [class.is-in]="item.type === 'INFLOW'">
                  {{ item.type === 'INFLOW' ? '+' : '−' }}{{ money(item.amount) }}
                </span>
                @if (item.status !== 'DONE') {
                  <span class="pill" [class.pill--pending]="item.status === 'PENDING'">{{ statusLabel(item.status) }}</span>
                }
              </span>
            </div>
          }
        </div>
      </section>

      <div class="list">
        <button type="button" class="row danger-row">
          <svg pIcon="ban" size="16" aria-hidden="true"></svg>
          Deactivate this account
        </button>
      </div>
    </div>
  `,
})
export class AccountDetails {
  private readonly route = inject(ActivatedRoute);

  protected readonly money = money;
  protected readonly statusLabel = statusLabel;
  protected readonly latest = transactions.slice(0, 4);
  protected readonly account =
    accounts.find((item) => item.id === this.route.snapshot.paramMap.get('accountId')) ?? accounts[0];
  protected readonly copied = signal(false);

  protected readonly actions = [
    { label: 'Deposit', icon: 'arrow-down', route: null },
    { label: 'Withdraw', icon: 'arrow-up', route: null },
    { label: 'Transfer', icon: 'send', route: '/dashboard/transfer' },
    { label: 'Edit', icon: 'pencil', route: null },
  ];

  protected async copyId(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.account.id);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1600);
    } catch {
      // Clipboard unavailable (e.g. insecure context): nothing to do
    }
  }
}
