import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { accounts, money, statusLabel, transactions } from '../../mock/mock-data';

type Status = 'ALL' | 'DONE' | 'PENDING' | 'CANCELLED';
type Direction = 'ALL' | 'INFLOW' | 'OUTFLOW';

@Component({
  imports: [RouterLink, PIcon],
  styleUrl: '../dashboard-ui.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page">
      <a [routerLink]="['/dashboard/accounts', account.id]" class="back-link">
        <svg pIcon="chevron-left" size="12" aria-hidden="true"></svg>
        {{ account.name }}
      </a>

      <header>
        <p class="eyebrow">{{ account.name }}</p>
        <h2 class="large-title">Statement</h2>
        <p class="lead">Track all transactions for this account.</p>
      </header>

      <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div class="segmented" role="tablist" aria-label="Direction">
          @for (option of directions; track option.id) {
            <button
              type="button"
              role="tab"
              class="segment"
              [class.is-active]="direction() === option.id"
              [attr.aria-selected]="direction() === option.id"
              (click)="direction.set(option.id)"
            >
              {{ option.label }}
            </button>
          }
        </div>
        <select class="input sm:w-56" aria-label="Status" (change)="status.set($any($event.target).value)">
          <option value="ALL">All statuses</option>
          <option value="DONE">Completed</option>
          <option value="PENDING">Pending</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      @if (filtered().length) {
        <div class="list">
          @for (item of filtered(); track item.id) {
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
                <span class="pill" [class.pill--active]="item.status === 'DONE'" [class.pill--pending]="item.status === 'PENDING'">
                  {{ statusLabel(item.status) }}
                </span>
              </span>
            </div>
          }
        </div>
        @if (hasPending()) {
          <p class="footnote">Cancelling pending transactions is not available in this preview.</p>
        }
      } @else {
        <div class="empty">
          <strong>No transactions</strong>
          Nothing matches these filters.
        </div>
      }
    </div>
  `,
})
export class AccountTransactions {
  private readonly route = inject(ActivatedRoute);

  protected readonly money = money;
  protected readonly statusLabel = statusLabel;
  protected readonly account =
    accounts.find((item) => item.id === this.route.snapshot.paramMap.get('accountId')) ?? accounts[0];

  protected readonly direction = signal<Direction>('ALL');
  protected readonly status = signal<Status>('ALL');
  protected readonly directions: { id: Direction; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'INFLOW', label: 'Money in' },
    { id: 'OUTFLOW', label: 'Money out' },
  ];

  protected readonly filtered = computed(() =>
    transactions.filter(
      (t) =>
        (this.direction() === 'ALL' || t.type === this.direction()) &&
        (this.status() === 'ALL' || t.status === this.status()),
    ),
  );
  protected readonly hasPending = computed(() => this.filtered().some((t) => t.status === 'PENDING'));
}
