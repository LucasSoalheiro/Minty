import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { ApiError } from '../../../core/api/api';
import { FinanceService } from '../../../core/data/finance.service';
import { UUID_PATTERN, money, parseMoney } from '../../../core/data/format';

type Target = 'own' | 'other';
type Step = 0 | 1 | 2;

interface Draft {
  fromId: string;
  toId: string;
  toLabel: string;
  amount: number;
  categoryId: string;
  description: string;
}

@Component({
  imports: [PIcon, RouterLink],
  styleUrls: ['./dashboard-ui.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .steps {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      margin: 0;
      padding: 0;
      list-style: none;
      font-size: 0.8125rem;
      color: var(--p-surface-400);
    }
    .steps li {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }
    .steps li + li::before {
      content: '';
      width: 1.5rem;
      height: 1px;
      background: var(--p-surface-300);
    }
    .steps .is-current {
      font-weight: 600;
      color: var(--p-surface-900);
    }
    .steps .dot {
      display: grid;
      place-items: center;
      width: 1.375rem;
      height: 1.375rem;
      border-radius: 50%;
      background: var(--p-surface-200);
      font-size: 0.6875rem;
      font-weight: 600;
      color: var(--p-surface-600);
    }
    .steps .is-current .dot,
    .steps .is-done .dot {
      background: var(--p-primary-600);
      color: #fff;
    }
    .summary {
      margin: 0;
    }
    .summary div {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.75rem 0;
      font-size: 0.9375rem;
    }
    .summary div + div {
      border-top: 1px solid var(--p-surface-100);
    }
    .summary dt {
      color: var(--p-surface-500);
    }
    .summary dd {
      margin: 0;
      font-weight: 500;
      text-align: right;
      word-break: break-all;
      color: var(--p-surface-900);
    }
    .big-amount {
      margin: 0.25rem 0 0.5rem;
      font-size: 2.5rem;
      font-weight: 700;
      letter-spacing: -0.03em;
      font-variant-numeric: tabular-nums;
      text-align: center;
    }
    .done-icon {
      display: grid;
      place-items: center;
      width: 4rem;
      height: 4rem;
      margin: 0 auto 1rem;
      border-radius: 50%;
      background: var(--p-primary-50);
      color: var(--p-primary-600);
    }
  `,
  template: `
    <div class="page page--narrow">
      <header>
        <p class="eyebrow">Transaction</p>
        <h2 class="large-title">New transfer</h2>
        <p class="lead">Send money between your accounts or to someone else.</p>
      </header>

      <ol class="steps" aria-label="Progress">
        @for (label of stepLabels; track label; let i = $index) {
          <li [class.is-current]="i === step()" [class.is-done]="i < step()" [attr.aria-current]="i === step() ? 'step' : null">
            <span class="dot">
              @if (i < step()) {
                <svg pIcon="check" size="10" aria-hidden="true"></svg>
              } @else {
                {{ i + 1 }}
              }
            </span>
            {{ label }}
          </li>
        }
      </ol>

      @switch (step()) {
        @case (0) {
          <form class="card form" (submit)="$event.preventDefault(); review(amount.value, category.value, description.value)" novalidate>
            @if (!finance.activeAccounts().length && finance.loaded()) {
              <p class="alert alert--error">You need an active account to send money. <a routerLink="/dashboard/accounts/new" class="underline">Create one</a>.</p>
            }

            <div class="field">
              <span class="field__label" id="target-label">Send to</span>
              <div class="segmented" role="tablist" aria-labelledby="target-label" style="align-self: stretch">
                <button type="button" role="tab" class="segment flex-1" [class.is-active]="target() === 'own'" [attr.aria-selected]="target() === 'own'" (click)="switchTarget('own')">
                  My account
                </button>
                <button type="button" role="tab" class="segment flex-1" [class.is-active]="target() === 'other'" [attr.aria-selected]="target() === 'other'" (click)="switchTarget('other')">
                  Someone else
                </button>
              </div>
            </div>

            <label class="field">
              <span class="field__label">From</span>
              <select class="input" (change)="from.set($any($event.target).value)">
                @for (account of finance.activeAccounts(); track account.id) {
                  <option [value]="account.id" [selected]="account.id === from()">{{ account.name }} · {{ money(account.balance) }}</option>
                }
              </select>
            </label>

            @if (target() === 'own') {
              <label class="field">
                <span class="field__label">To</span>
                <select class="input" [class.is-invalid]="errors().to" (change)="toValue.set($any($event.target).value)">
                  <option value="" disabled [selected]="!toValue()">Select an account</option>
                  @for (account of destinations(); track account.id) {
                    <option [value]="account.id" [selected]="toValue() === account.id">{{ account.name }}</option>
                  }
                </select>
                @if (errors().to) {
                  <p class="field__error">{{ destinations().length ? 'Choose the destination account.' : 'You need a second active account for this.' }}</p>
                }
              </label>
            } @else {
              <label class="field">
                <span class="field__label">Recipient account ID</span>
                <input class="input" [class.is-invalid]="errors().to" [value]="toValue()" (input)="toValue.set($any($event.target).value)" placeholder="e.g. 5dbefdeb-f9cd-4edb-8718-915abc47f3f2" autocomplete="off" autocapitalize="off" spellcheck="false" />
                @if (errors().to) {
                  <p class="field__error">Paste the full account ID the person shared with you.</p>
                } @else {
                  <p class="field__hint">Ask the person for their account ID. They can copy it on their account’s page.</p>
                }
              </label>
            }

            <div class="form-row">
              <label class="field">
                <span class="field__label">Amount</span>
                <span class="input input-group" [class.is-invalid]="errors().amount">
                  <span>R$</span>
                  <input #amount inputmode="decimal" placeholder="0.00" aria-label="Amount in reais" [value]="draft() ? (draft()!.amount / 100).toFixed(2) : ''" />
                </span>
                @if (errors().amount) {
                  <p class="field__error">Enter an amount greater than zero.</p>
                }
              </label>
              <label class="field">
                <span class="field__label">Category</span>
                <select #category class="input">
                  @for (c of finance.activeCategories(); track c.id) {
                    <option [value]="c.id" [selected]="draft()?.categoryId === c.id">{{ c.name }}</option>
                  }
                </select>
                @if (!finance.activeCategories().length && finance.loaded()) {
                  <p class="field__error">Create a category first.</p>
                }
              </label>
            </div>

            <label class="field">
              <span class="field__label">Description <span class="text-surface-400">(optional)</span></span>
              <input #description class="input" placeholder="What is this transfer for?" [value]="draft()?.description ?? ''" />
            </label>

            <button type="submit" class="btn btn--primary btn--block" [disabled]="!finance.activeAccounts().length || !finance.activeCategories().length">
              Continue to review
              <svg pIcon="chevron-right" size="12" aria-hidden="true"></svg>
            </button>
          </form>
        }

        @case (1) {
          @if (draft(); as d) {
            <section class="card form" aria-label="Review transfer">
              @if (error(); as message) {
                <p class="alert alert--error" role="alert">{{ message }}</p>
              }
              <p class="big-amount">{{ money(d.amount) }}</p>
              <dl class="summary">
                <div><dt>From</dt><dd>{{ accountName(d.fromId) }}</dd></div>
                <div><dt>To</dt><dd>{{ d.toLabel }}</dd></div>
                <div><dt>Category</dt><dd>{{ finance.categoryName()(d.categoryId) }}</dd></div>
                @if (d.description) {
                  <div><dt>Description</dt><dd>{{ d.description }}</dd></div>
                }
              </dl>
              <div class="sheet-actions">
                <button type="button" class="btn btn--secondary" (click)="step.set(0)">Back</button>
                <button type="button" class="btn btn--primary" [disabled]="sending()" (click)="send()">
                  @if (sending()) {
                    <span class="spinner" aria-hidden="true"></span>
                  }
                  Send {{ money(d.amount) }}
                </button>
              </div>
            </section>
          }
        }

        @case (2) {
          <section class="card form text-center" role="status">
            <span class="done-icon"><svg pIcon="check" size="26" aria-hidden="true"></svg></span>
            <h3 class="section-title">Transfer sent</h3>
            <p class="lead" style="margin-top: 0">{{ money(draft()?.amount ?? 0) }} to {{ draft()?.toLabel }}.</p>
            <div class="sheet-actions">
              <button type="button" class="btn btn--secondary" (click)="restart()">New transfer</button>
              <a class="btn btn--primary" [routerLink]="['/dashboard/accounts', draft()?.fromId, 'transactions']">View statement</a>
            </div>
          </section>
        }
      }
    </div>
  `,
})
export class Transfer {
  protected readonly finance = inject(FinanceService);
  private readonly route = inject(ActivatedRoute);

  protected readonly money = money;
  protected readonly stepLabels = ['Details', 'Review', 'Done'];

  protected readonly step = signal<Step>(0);
  protected readonly target = signal<Target>('own');
  protected readonly from = signal<string>(this.route.snapshot.queryParamMap.get('from') ?? '');
  protected readonly draft = signal<Draft | null>(null);
  /** Destination: selected own account or typed account ID. */
  protected readonly toValue = signal('');
  protected readonly errors = signal<{ to?: boolean; amount?: boolean }>({});
  protected readonly sending = signal(false);
  protected readonly error = signal<string | null>(null);

  /** Own active accounts other than the source. */
  protected readonly destinations = computed(() => this.finance.activeAccounts().filter((a) => a.id !== this.from()));

  constructor() {
    // Default source: the requested account, or the first active one
    effect(() => {
      const active = this.finance.activeAccounts();
      if (active.length && !active.some((a) => a.id === this.from())) this.from.set(active[0].id);
    });
  }

  protected accountName(id: string): string {
    return this.finance.accounts().find((a) => a.id === id)?.name ?? id;
  }

  protected switchTarget(target: Target): void {
    this.target.set(target);
    this.toValue.set('');
    this.errors.set({});
  }

  protected review(amountText: string, categoryId: string, description: string): void {
    const amount = parseMoney(amountText);
    const own = this.target() === 'own';
    const toId = this.toValue().trim();
    const toValid = own ? !!toId : UUID_PATTERN.test(toId) && toId !== this.from();
    this.errors.set({ to: !toValid, amount: amount === null });
    if (!toValid || amount === null) return;

    const mine = this.finance.accounts().find((a) => a.id === toId);
    this.draft.set({
      fromId: this.from(),
      toId,
      toLabel: mine ? mine.name : `Account ${toId.slice(0, 8)}…`,
      amount,
      categoryId,
      description: description.trim(),
    });
    this.error.set(null);
    this.step.set(1);
  }

  protected async send(): Promise<void> {
    const d = this.draft();
    if (!d || this.sending()) return;
    this.sending.set(true);
    this.error.set(null);
    try {
      await this.finance.transfer(d.fromId, {
        toAccountId: d.toId,
        amount: d.amount,
        categoryId: d.categoryId,
        description: d.description,
      });
      this.step.set(2);
    } catch (err) {
      this.error.set(ApiError.from(err).message);
    } finally {
      this.sending.set(false);
    }
  }

  protected restart(): void {
    this.draft.set(null);
    this.toValue.set('');
    this.errors.set({});
    this.step.set(0);
  }
}
