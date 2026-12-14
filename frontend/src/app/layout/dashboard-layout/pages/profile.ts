import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PIcon } from '@primeicons/angular/p-icon';
import { ApiError } from '../../../core/api/api';
import { AuthService } from '../../../core/auth/auth.service';
import { FinanceService } from '../../../core/data/finance.service';
import { initials } from '../../../core/data/format';

/** Same rules as the backend (Domain/ValueObject/Password.php). */
const PASSWORD_RULES = [
  { id: 'length', label: '8+ characters', test: (v: string) => v.length >= 8 },
  { id: 'letter', label: 'A letter', test: (v: string) => /[A-Za-z]/.test(v) },
  { id: 'number', label: 'A number', test: (v: string) => /\d/.test(v) },
];

type Status = { kind: 'success' | 'error'; text: string } | null;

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
        <div class="flex flex-col gap-6">
          <!-- Name -->
          <form class="card form" (submit)="$event.preventDefault(); saveName(name.value)" novalidate>
            <div class="profile-card">
              <span class="avatar-lg">{{ userInitials() }}</span>
              <div>
                <h3 class="section-title">Personal details</h3>
                <p class="field__hint">{{ user()?.email }}</p>
              </div>
            </div>
            @if (nameStatus(); as s) {
              <p class="alert" [class.alert--success]="s.kind === 'success'" [class.alert--error]="s.kind === 'error'" role="status">{{ s.text }}</p>
            }
            <label class="field">
              <span class="field__label">Name</span>
              <input #name class="input" [value]="user()?.name ?? ''" autocomplete="name" />
            </label>
            <div class="form-actions">
              <button type="submit" class="btn btn--primary" [disabled]="busy() === 'name'">Save name</button>
            </div>
          </form>

          <!-- Email -->
          <form class="card form" (submit)="$event.preventDefault(); saveEmail(email.value, emailPassword.value)" novalidate>
            <div>
              <h3 class="section-title">Email</h3>
              <p class="field__hint">Confirm with your password to change it.</p>
            </div>
            @if (emailStatus(); as s) {
              <p class="alert" [class.alert--success]="s.kind === 'success'" [class.alert--error]="s.kind === 'error'" role="status">{{ s.text }}</p>
            }
            <label class="field">
              <span class="field__label">New email</span>
              <input #email class="input" type="email" [value]="user()?.email ?? ''" autocomplete="email" />
            </label>
            <label class="field">
              <span class="field__label">Password</span>
              <input #emailPassword class="input" type="password" autocomplete="current-password" />
            </label>
            <div class="form-actions">
              <button type="submit" class="btn btn--secondary" [disabled]="busy() === 'email'">Change email</button>
            </div>
          </form>
        </div>

        <!-- Password -->
        <form class="card form" (submit)="$event.preventDefault(); savePassword(current.value, next.value, confirm.value)" novalidate>
          <div>
            <h3 class="section-title">Security</h3>
            <p class="field__hint">Update your sign-in password.</p>
          </div>
          @if (passwordStatus(); as s) {
            <p class="alert" [class.alert--success]="s.kind === 'success'" [class.alert--error]="s.kind === 'error'" role="status">{{ s.text }}</p>
          }
          <label class="field">
            <span class="field__label">Current password</span>
            <input #current class="input" type="password" autocomplete="current-password" />
          </label>
          <label class="field">
            <span class="field__label">New password</span>
            <input #next class="input" type="password" autocomplete="new-password" (input)="newPassword.set(next.value)" />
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
            <input #confirm class="input" type="password" autocomplete="new-password" />
          </label>
          <div class="form-actions">
            <button type="submit" class="btn btn--secondary" [disabled]="busy() === 'password'">Change password</button>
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
  private readonly finance = inject(FinanceService);

  protected readonly user = this.auth.user;
  protected readonly userInitials = computed(() => initials(this.user()?.name));

  protected readonly newPassword = signal('');
  protected readonly rules = computed(() => PASSWORD_RULES.map((r) => ({ ...r, met: r.test(this.newPassword()) })));

  protected readonly busy = signal<'name' | 'email' | 'password' | null>(null);
  protected readonly nameStatus = signal<Status>(null);
  protected readonly emailStatus = signal<Status>(null);
  protected readonly passwordStatus = signal<Status>(null);

  protected saveName(name: string): Promise<void> {
    return this.run('name', this.nameStatus, async () => {
      if (!name.trim()) throw new ApiError(400, 'LOCAL', 'Enter your name.');
      await this.finance.updateName(this.user()!.email, name);
      await this.auth.loadMe();
      return 'Name updated.';
    });
  }

  protected saveEmail(email: string, password: string): Promise<void> {
    return this.run('email', this.emailStatus, async () => {
      if (!password) throw new ApiError(400, 'LOCAL', 'Enter your password to confirm.');
      await this.finance.updateEmail(email, password);
      await this.auth.loadMe();
      return 'Email updated.';
    });
  }

  protected savePassword(current: string, next: string, confirm: string): Promise<void> {
    return this.run('password', this.passwordStatus, async () => {
      if (!current) throw new ApiError(400, 'LOCAL', 'Enter your current password.');
      if (!PASSWORD_RULES.every((r) => r.test(next))) {
        throw new ApiError(400, 'LOCAL', 'Use at least 8 characters, with a letter and a number.');
      }
      if (next !== confirm) throw new ApiError(400, 'LOCAL', 'The new passwords don’t match.');
      await this.finance.updatePassword(this.user()!.email, current, next);
      return 'Password changed.';
    });
  }

  private async run(
    kind: 'name' | 'email' | 'password',
    status: ReturnType<typeof signal<Status>>,
    task: () => Promise<string>,
  ): Promise<void> {
    if (this.busy()) return;
    this.busy.set(kind);
    status.set(null);
    try {
      status.set({ kind: 'success', text: await task() });
    } catch (err) {
      status.set({ kind: 'error', text: ApiError.from(err).message });
    } finally {
      this.busy.set(null);
    }
  }
}
