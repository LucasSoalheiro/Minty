import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { PIcon } from '@primeicons/angular/p-icon';
import { accounts, categories, money } from '../mock/mock-data';

type Target = 'own' | 'other';

@Component({
  imports: [PIcon],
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
    .steps .is-current .dot {
      background: var(--p-primary-600);
      color: #fff;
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
        @for (step of steps; track step; let i = $index) {
          <li [class.is-current]="i === 0" [attr.aria-current]="i === 0 ? 'step' : null">
            <span class="dot">{{ i + 1 }}</span>{{ step }}
          </li>
        }
      </ol>

      <form class="card form" (submit)="$event.preventDefault()">
        <div class="field">
          <span class="field__label" id="target-label">Send to</span>
          <div class="segmented" role="tablist" aria-labelledby="target-label" style="align-self: stretch">
            <button type="button" role="tab" class="segment flex-1" [class.is-active]="target() === 'own'" [attr.aria-selected]="target() === 'own'" (click)="target.set('own')">
              My account
            </button>
            <button type="button" role="tab" class="segment flex-1" [class.is-active]="target() === 'other'" [attr.aria-selected]="target() === 'other'" (click)="target.set('other')">
              Someone else
            </button>
          </div>
        </div>

        <label class="field">
          <span class="field__label">From</span>
          <select class="input" (change)="from.set($any($event.target).value)">
            @for (account of accounts; track account.id) {
              <option [value]="account.id">{{ account.name }} · {{ money(account.balance) }}</option>
            }
          </select>
        </label>

        @if (target() === 'own') {
          <label class="field">
            <span class="field__label">To</span>
            <select class="input">
              <option value="" disabled selected>Select an account</option>
              @for (account of destinations(); track account.id) {
                <option [value]="account.id">{{ account.name }}</option>
              }
            </select>
          </label>
        } @else {
          <label class="field">
            <span class="field__label">Recipient</span>
            <input class="input" placeholder="Email or account ID" autocomplete="off" autocapitalize="off" spellcheck="false" />
            <p class="field__hint">Search by the person’s email, or paste the exact account ID they shared with you.</p>
          </label>
        }

        <div class="form-row">
          <label class="field">
            <span class="field__label">Amount</span>
            <span class="input input-group">
              <span>R$</span>
              <input inputmode="decimal" placeholder="0.00" aria-label="Amount in reais" />
            </span>
          </label>
          <label class="field">
            <span class="field__label">Category</span>
            <select class="input">
              @for (category of activeCategories; track category.id) {
                <option [selected]="category.id === 'cat-transfers'">{{ category.name }}</option>
              }
            </select>
          </label>
        </div>

        <label class="field">
          <span class="field__label">Description <span class="text-surface-400">(optional)</span></span>
          <input class="input" placeholder="What is this transfer for?" />
        </label>

        <button type="submit" class="btn btn--primary btn--block">
          Continue to review
          <svg pIcon="chevron-right" size="12" aria-hidden="true"></svg>
        </button>
      </form>
    </div>
  `,
})
export class Transfer {
  protected readonly money = money;
  protected readonly accounts = accounts;
  protected readonly activeCategories = categories.filter((c) => c.active);
  protected readonly steps = ['Details', 'Review', 'Done'];

  protected readonly target = signal<Target>('own');
  protected readonly from = signal(accounts[0].id);
  /** Own accounts other than the source. */
  protected readonly destinations = computed(() => accounts.filter((a) => a.id !== this.from()));
}
