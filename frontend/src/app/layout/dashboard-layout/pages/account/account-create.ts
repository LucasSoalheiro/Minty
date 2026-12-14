import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { ApiError } from '../../../../core/api/api';
import { FinanceService } from '../../../../core/data/finance.service';
import { parseMoney } from '../../../../core/data/format';

@Component({
  imports: [RouterLink, PIcon],
  styleUrl: '../dashboard-ui.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page page--narrow">
      <a routerLink="/dashboard/accounts" class="back-link">
        <svg pIcon="chevron-left" size="12" aria-hidden="true"></svg>
        Accounts
      </a>

      <header>
        <p class="eyebrow">New account</p>
        <h2 class="large-title">Create a new account</h2>
        <p class="lead">Organize your money by purpose, everyday use, or future plans.</p>
      </header>

      <form class="card form" (submit)="$event.preventDefault(); submit(name.value, balance.value)" novalidate>
        @if (error(); as message) {
          <p class="alert alert--error" role="alert">{{ message }}</p>
        }

        <label class="field">
          <span class="field__label">Account name</span>
          <input #name class="input" [class.is-invalid]="nameError()" placeholder="E.g. Emergency fund" autocomplete="off" (input)="nameError.set(false)" />
          @if (nameError()) {
            <p class="field__error">Give the account a name.</p>
          }
        </label>

        <label class="field">
          <span class="field__label">Opening balance</span>
          <span class="input input-group" [class.is-invalid]="balanceError()">
            <span>R$</span>
            <input #balance inputmode="decimal" placeholder="0.00" aria-label="Opening balance in reais" (input)="balanceError.set(false)" />
          </span>
          @if (balanceError()) {
            <p class="field__error">Enter a valid amount, like 150.00.</p>
          } @else {
            <p class="field__hint">The opening balance can only be set when creating the account.</p>
          }
        </label>

        <div class="form-actions">
          <a routerLink="/dashboard/accounts" class="btn btn--secondary">Cancel</a>
          <button type="submit" class="btn btn--primary" [disabled]="saving()">
            @if (saving()) {
              <span class="spinner" aria-hidden="true"></span>
            }
            Create account
          </button>
        </div>
      </form>
    </div>
  `,
})
export class AccountCreate {
  private readonly finance = inject(FinanceService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly nameError = signal(false);
  protected readonly balanceError = signal(false);

  protected async submit(name: string, balanceText: string): Promise<void> {
    if (this.saving()) return;
    // An empty balance means zero; anything else must parse
    const balance = balanceText.trim() === '' ? 0 : parseMoney(balanceText);
    this.nameError.set(!name.trim());
    this.balanceError.set(balance === null);
    if (!name.trim() || balance === null) return;

    this.saving.set(true);
    this.error.set(null);
    try {
      await this.finance.createAccount(name, balance);
      await this.router.navigate(['/dashboard/accounts']);
    } catch (err) {
      this.error.set(ApiError.from(err).message);
    } finally {
      this.saving.set(false);
    }
  }
}
