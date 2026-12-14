import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { AuthService } from '../../../core/auth/auth.service';
import { accounts, money, transactions } from '../mock/mock-data';

const STATUS_LABEL: Record<string, string> = {
  DONE: 'Completed',
  PENDING: 'Pending',
  CANCELLED: 'Cancelled',
};

@Component({
  imports: [RouterLink, PIcon],
  templateUrl: './dashboard-home.html',
  styleUrl: './dashboard-home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardHome {
  private readonly auth = inject(AuthService);

  protected readonly accounts = accounts;
  protected readonly recent = transactions.slice(0, 5);
  protected readonly money = money;
  protected readonly statusLabel = (status: string) => STATUS_LABEL[status] ?? status;

  protected readonly firstName = computed(() => this.auth.user()?.name.split(' ')[0] ?? 'there');
  protected readonly today = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
  protected readonly greeting = greetingFor(new Date().getHours());

  protected readonly totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
  protected readonly pendingCount = transactions.filter((t) => t.status === 'PENDING').length;
  protected readonly incoming = transactions
    .filter((t) => t.type === 'INFLOW' && t.status === 'DONE')
    .reduce((sum, t) => sum + t.amount, 0);
  protected readonly outgoing = transactions
    .filter((t) => t.type === 'OUTFLOW' && t.status === 'DONE')
    .reduce((sum, t) => sum + t.amount, 0);

  protected readonly quickActions = [
    { label: 'Deposit', icon: 'arrow-down', route: '/dashboard/accounts/acc-carteira' },
    { label: 'Withdraw', icon: 'arrow-up', route: '/dashboard/accounts/acc-carteira' },
    { label: 'Transfer', icon: 'send', route: '/dashboard/transfer' },
    { label: 'New account', icon: 'plus', route: '/dashboard/accounts/new' },
  ];
}

function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
