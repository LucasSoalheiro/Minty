import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';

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

      <form class="card form" (submit)="$event.preventDefault()">
        <label class="field">
          <span class="field__label">Account name</span>
          <input class="input" placeholder="E.g. Emergency fund" autocomplete="off" />
        </label>

        <label class="field">
          <span class="field__label">Opening balance</span>
          <span class="input input-group">
            <span>R$</span>
            <input inputmode="decimal" placeholder="0.00" aria-label="Opening balance in reais" />
          </span>
          <p class="field__hint">The opening balance can only be set when creating the account.</p>
        </label>

        <div class="form-actions">
          <a routerLink="/dashboard/accounts" class="btn btn--secondary">Cancel</a>
          <button type="submit" class="btn btn--primary">Create account</button>
        </div>
      </form>
    </div>
  `,
})
export class AccountCreate {}
