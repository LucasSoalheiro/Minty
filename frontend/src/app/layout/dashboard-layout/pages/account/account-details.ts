import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { map } from 'rxjs';
import { ApiError, TransactionDto } from '../../../../core/api/api';
import { FinanceService } from '../../../../core/data/finance.service';
import { formatDate, money, parseMoney, statusLabel } from '../../../../core/data/format';
import { Sheet } from '../../../../shared/ui/sheet';

type Movement = 'deposit' | 'withdraw';

@Component({
  imports: [RouterLink, PIcon, Sheet],
  styleUrls: ['../dashboard-ui.scss', './account-details.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './account-details.html',
})
export class AccountDetails {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly finance = inject(FinanceService);

  protected readonly money = money;
  protected readonly statusLabel = statusLabel;
  protected readonly formatDate = formatDate;

  private readonly accountId = toSignal(this.route.paramMap.pipe(map((p) => p.get('accountId') ?? '')), {
    initialValue: '',
  });
  protected readonly account = computed(() => this.finance.accounts().find((a) => a.id === this.accountId()) ?? null);
  protected readonly latest = signal<TransactionDto[]>([]);
  protected readonly loadingLatest = signal(true);
  protected readonly copied = signal(false);
  protected readonly notice = signal<string | null>(null);

  /* ---------- Sheets ---------- */
  protected readonly movement = signal<Movement | null>(null);
  protected readonly renameOpen = signal(false);
  protected readonly deactivateOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly sheetError = signal<string | null>(null);
  protected readonly amountError = signal(false);
  protected readonly movementOpen = computed(() => this.movement() !== null);
  private readonly movementForm = viewChild<ElementRef<HTMLFormElement>>('movementForm');

  constructor() {
    effect(() => {
      const id = this.accountId();
      if (!id || !this.finance.loaded()) return;
      this.loadLatest(id);
    });

    // Quick actions from the Overview open a sheet directly (?action=deposit|withdraw)
    effect(() => {
      const action = this.route.snapshot.queryParamMap.get('action');
      if ((action === 'deposit' || action === 'withdraw') && this.account()?.isActive) {
        this.openMovement(action);
        this.router.navigate([], { queryParams: {}, replaceUrl: true });
      }
    });
  }

  protected openMovement(kind: Movement): void {
    this.sheetError.set(null);
    this.amountError.set(false);
    this.movementForm()?.nativeElement.reset();
    this.movement.set(kind);
  }

  protected closeSheets(): void {
    this.movement.set(null);
    this.renameOpen.set(false);
    this.deactivateOpen.set(false);
  }

  protected async submitMovement(amountText: string, categoryId: string, description: string): Promise<void> {
    const account = this.account();
    const kind = this.movement();
    const amount = parseMoney(amountText);
    this.amountError.set(amount === null);
    if (!account || !kind || amount === null || this.saving()) return;

    await this.run(async () => {
      const input = { amount, categoryId, description };
      if (kind === 'deposit') await this.finance.deposit(account.id, input);
      else await this.finance.withdraw(account.id, input);
      this.notice.set(`${kind === 'deposit' ? 'Deposit' : 'Withdrawal'} of ${money(amount)} recorded.`);
      await this.loadLatest(account.id);
    });
  }

  protected async submitRename(name: string): Promise<void> {
    const account = this.account();
    if (!account || !name.trim() || this.saving()) return;
    await this.run(async () => {
      await this.finance.renameAccount(account.id, name);
      this.notice.set('Account renamed.');
    });
  }

  protected async confirmDeactivate(): Promise<void> {
    const account = this.account();
    if (!account || this.saving()) return;
    await this.run(async () => {
      await this.finance.deactivateAccount(account.id);
      this.notice.set('Account deactivated. Its history stays available in Archived.');
    });
  }

  protected async copyId(): Promise<void> {
    const account = this.account();
    if (!account) return;
    try {
      await navigator.clipboard.writeText(account.id);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1600);
    } catch {
      // Clipboard unavailable (e.g. insecure context): nothing to do
    }
  }

  private async run(task: () => Promise<void>): Promise<void> {
    this.saving.set(true);
    this.sheetError.set(null);
    try {
      await task();
      this.closeSheets();
    } catch (err) {
      this.sheetError.set(ApiError.from(err).message);
    } finally {
      this.saving.set(false);
    }
  }

  private async loadLatest(id: string): Promise<void> {
    this.loadingLatest.set(true);
    try {
      this.latest.set((await this.finance.transactions(id)).slice(0, 5));
    } catch {
      this.latest.set([]);
    } finally {
      this.loadingLatest.set(false);
    }
  }
}
