import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { TransactionDto } from '../../../core/api/api';
import { AuthService } from '../../../core/auth/auth.service';
import { FinanceService } from '../../../core/data/finance.service';
import { formatDate, money, statusLabel } from '../../../core/data/format';

@Component({
  imports: [RouterLink, PIcon],
  templateUrl: './dashboard-home.html',
  styleUrl: './dashboard-home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardHome {
  private readonly auth = inject(AuthService);
  protected readonly finance = inject(FinanceService);

  protected readonly money = money;
  protected readonly statusLabel = statusLabel;
  protected readonly formatDate = formatDate;

  protected readonly accounts = this.finance.activeAccounts;
  protected readonly transactions = signal<TransactionDto[]>([]);
  protected readonly loadingActivity = signal(true);
  protected readonly recent = computed(() => this.transactions().slice(0, 5));

  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] ?? 'there');
  protected readonly today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
  protected readonly greeting = greetingFor(new Date().getHours());

  protected readonly totalBalance = computed(() => this.accounts().reduce((sum, a) => sum + a.balance, 0));
  /** Movements of the current month, excluding cancelled ones. */
  private readonly thisMonth = computed(() => {
    const now = new Date();
    return this.transactions().filter((t) => {
      const d = new Date(t.createdAt);
      return t.status !== 'CANCELLED' && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  });
  protected readonly incoming = computed(() => sum(this.thisMonth().filter((t) => t.type === 'INFLOW')));
  protected readonly outgoing = computed(() => sum(this.thisMonth().filter((t) => t.type === 'OUTFLOW')));
  protected readonly pendingCount = computed(() => this.transactions().filter((t) => t.status === 'PENDING').length);

  /** Name of the account a transaction belongs to (shown in the merged activity list). */
  protected readonly accountName = computed(() => {
    const map = new Map(this.finance.accounts().map((a) => [a.id, a.name]));
    return (id: string) => map.get(id) ?? '';
  });

  protected readonly quickActions = computed(() => {
    const first = this.accounts()[0]?.id;
    return [
      { label: 'Deposit', icon: 'arrow-down', route: first ? ['/dashboard/accounts', first] : null, action: 'deposit' },
      { label: 'Withdraw', icon: 'arrow-up', route: first ? ['/dashboard/accounts', first] : null, action: 'withdraw' },
      { label: 'Transfer', icon: 'send', route: ['/dashboard/transfer'], action: null },
      { label: 'New account', icon: 'plus', route: ['/dashboard/accounts/new'], action: null },
    ];
  });

  constructor() {
    // Load the activity of every active account once the accounts are known
    effect(() => {
      if (!this.finance.loaded()) return;
      const ids = this.accounts().map((a) => a.id);
      this.loadingActivity.set(true);
      this.finance
        .allTransactions(ids)
        .then((list) => this.transactions.set(list))
        .catch(() => this.transactions.set([]))
        .finally(() => this.loadingActivity.set(false));
    });
  }
}

function sum(list: TransactionDto[]): number {
  return list.reduce((total, t) => total + t.amount, 0);
}

function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
