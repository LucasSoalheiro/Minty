import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { AuthService } from '../../../core/auth/auth.service';

/** Same rules as the backend (Domain/ValueObject/Password.php). */
const PASSWORD_RULES = [
  { id: 'length', label: '8+ characters', test: (v: string) => v.length >= 8 },
  { id: 'letter', label: 'A letter', test: (v: string) => /[A-Za-z]/.test(v) },
  { id: 'number', label: 'A number', test: (v: string) => /\d/.test(v) },
];

@Component({
  imports: [RouterLink, PIcon],
  styleUrl: './dashboard-ui.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .profile-card {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .avatar-lg {
      display: grid;
      flex: none;
      place-items: center;
      width: 4rem;
      height: 4rem;
      border-radius: 50%;
      background: linear-gradient(160deg, var(--p-primary-400), var(--p-primary-600));
      font-size: 1.375rem;
      font-weight: 600;
      color: #fff;
    }
    .reqs {
      display: flex;
      flex-wrap: wrap;
      gap: 0.375rem;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .req {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      padding: 0.1875rem 0.5rem;
      border-radius: 999px;
      background: var(--p-surface-100);
      font-size: 0.75rem;
      color: var(--p-surface-500);
      transition: background-color 200ms ease-out, color 200ms ease-out;
    }
    .req.is-met {
      background: var(--p-primary-50);
      color: var(--p-primary-700);
    }
  `,
  template: `
    <div class="page">
      <header>
        <p class="eyebrow">Settings</p>
        <h2 class="large-title">My profile</h2>
        <p class="lead">Manage your personal details and security.</p>
      </header>

      <div class="grid gap-6 xl:grid-cols-2 xl:items-start">
        <form class="card form" (submit)="$event.preventDefault()">
          <div class="profile-card">
            <span class="avatar-lg">{{ initials() }}</span>
            <div>
              <h3 class="section-title">Personal details</h3>
              <p class="field__hint">Your account information.</p>
            </div>
          </div>
          <label class="field">
            <span class="field__label">Name</span>
            <input class="input" [value]="user()?.name ?? ''" autocomplete="name" />
          </label>
          <label class="field">
            <span class="field__label">Email</span>
            <input class="input" type="email" [value]="user()?.email ?? ''" autocomplete="email" />
          </label>
          <div class="form-actions">
            <button type="submit" class="btn btn--primary">Save changes</button>
          </div>
        </form>

        <form class="card form" (submit)="$event.preventDefault()">
          <div>
            <h3 class="section-title">Security</h3>
            <p class="field__hint">Update your sign-in password.</p>
          </div>
          <label class="field">
            <span class="field__label">Current password</span>
            <input class="input" type="password" autocomplete="current-password" />
          </label>
          <label class="field">
            <span class="field__label">New password</span>
            <input class="input" type="password" autocomplete="new-password" (input)="newPassword.set($any($event.target).value)" />
            <ul class="reqs" aria-label="Password requirements">
              @for (rule of rules(); track rule.id) {
                <li class="req" [class.is-met]="rule.met">
                  <svg [pIcon]="rule.met ? 'check' : 'circle'" size="10" aria-hidden="true"></svg>
                  {{ rule.label }}
                </li>
              }
            </ul>
          </label>
          <label class="field">
            <span class="field__label">Confirm new password</span>
            <input class="input" type="password" autocomplete="new-password" />
          </label>
          <div class="form-actions">
            <button type="submit" class="btn btn--secondary">Change password</button>
          </div>
        </form>
      </div>

      <div class="list">
        <a routerLink="/logout" class="row justify-center font-medium" style="color: rgb(220 38 38)">
          <svg pIcon="sign-out" size="16" aria-hidden="true"></svg>
          Sign out
        </a>
      </div>
    </div>
  `,
})
export class Profile {
  private readonly auth = inject(AuthService);

  protected readonly user = this.auth.user;
  protected readonly initials = computed(() => {
    const parts = (this.user()?.name ?? '').trim().split(/\s+/).filter(Boolean);
    return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || 'M';
  });

  protected readonly newPassword = signal('');
  protected readonly rules = computed(() => PASSWORD_RULES.map((r) => ({ ...r, met: r.test(this.newPassword()) })));
}
