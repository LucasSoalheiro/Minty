import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { map } from 'rxjs';
import { ApiError, TransactionDto } from '../../../../core/api/api';
import { FinanceService } from '../../../../core/data/finance.service';
import { formatDate, money, statusLabel } from '../../../../core/data/format';

type Status = 'ALL' | 'DONE' | 'PENDING' | 'CANCELLED';
type Direction = 'ALL' | 'INFLOW' | 'OUTFLOW';

@Component({
  imports: [RouterLink, PIcon],
  styleUrl: '../dashboard-ui.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .cancel-link {
      border: 0;
      background: none;
      padding: 0;
      font: inherit;
      font-size: 0.75rem;
      font-weight: 600;
      color: rgb(220 38 38);
    }
    .cancel-link:disabled {
      cursor: not-allowed;
      opacity: 0.45;
    }
  `,
  template: `
    <div class="page">
      <a [routerLink]="backLink()" class="back-link">
        <svg pIcon="chevron-left" size="12" aria-hidden="true"></svg>
        {{ account()?.name ?? 'Accounts' }}
      </a>

      <header>
        <p class="eyebrow">{{ account()?.name }}{{ account() && !account()!.isActive ? ' · Deactivated' : '' }}</p>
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

      @if (error(); as message) {
        <p class="alert alert--error" role="alert">{{ message }}</p>
      } @else if (loading()) {
        <div class="skeleton" style="height: 16rem"></div>
      } @else if (filtered().length) {
        <div class="list">
          @for (item of filtered(); track item.id) {
            <div class="row" [class.row--muted]="item.status === 'CANCELLED'">
              <span class="badge" [class.badge--in]="item.type === 'INFLOW'">
                <svg [pIcon]="item.type === 'INFLOW' ? 'arrow-down-left' : 'arrow-up-right'" size="14" aria-hidden="true"></svg>
              </span>
              <span class="row__text">
                <strong>{{ item.description || finance.categoryName()(item.categoryId) }}</strong>
                <small>{{ finance.categoryName()(item.categoryId) }} · {{ formatDate(item.createdAt) }}</small>
              </span>
              <span class="row__end">
                <span class="amount" [class.is-in]="item.type === 'INFLOW'">
                  {{ item.type === 'INFLOW' ? '+' : '−' }}{{ money(item.amount) }}
                </span>
                <span class="flex items-center gap-2">
                  @if (item.status === 'PENDING') {
                    <button type="button" class="cancel-link" disabled title="The API has no cancel endpoint yet">Cancel</button>
                  }
                  <span class="pill" [class.pill--active]="item.status === 'DONE'" [class.pill--pending]="item.status === 'PENDING'">
                    {{ statusLabel(item.status) }}
                  </span>
                </span>
              </span>
            </div>
          }
        </div>
        @if (hasPending()) {
          <p class="footnote">Cancelling pending transactions isn’t available yet: the API has no cancel endpoint.</p>
        }
      } @else {
        <div class="empty">
          <strong>No transactions</strong>
          {{ transactions().length ? 'Nothing matches these filters.' : 'This account has no activity yet.' }}
        </div>
      }
    </div>
  `,
})
export class AccountTransactions {
  private readonly route = inject(ActivatedRoute);
  protected readonly finance = inject(FinanceService);

  protected readonly money = money;
  protected readonly statusLabel = statusLabel;
  protected readonly formatDate = formatDate;

  private readonly accountId = toSignal(this.route.paramMap.pipe(map((p) => p.get('accountId') ?? '')), {
    initialValue: '',
  });
  protected readonly account = computed(() => this.finance.accounts().find((a) => a.id === this.accountId()) ?? null);
  protected readonly backLink = computed(() => {
    const account = this.account();
    if (!account) return ['/dashboard/accounts'];
    return account.isActive ? ['/dashboard/accounts', account.id] : ['/dashboard/archived'];
  });

  protected readonly transactions = signal<TransactionDto[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly direction = signal<Direction>('ALL');
  protected readonly status = signal<Status>('ALL');
  protected readonly directions: { id: Direction; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'INFLOW', label: 'Money in' },
    { id: 'OUTFLOW', label: 'Money out' },
  ];

  protected readonly filtered = computed(() =>
    this.transactions().filter(
      (t) =>
        (this.direction() === 'ALL' || t.type === this.direction()) &&
        (this.status() === 'ALL' || t.status === this.status()),
    ),
  );
  protected readonly hasPending = computed(() => this.filtered().some((t) => t.status === 'PENDING'));

  constructor() {
    effect(() => {
      const id = this.accountId();
      if (!id) return;
      this.loading.set(true);
      this.error.set(null);
      this.finance
        .transactions(id)
        .then((list) => this.transactions.set(list))
        .catch((err) => this.error.set(ApiError.from(err).message))
        .finally(() => this.loading.set(false));
    });
  }
}
