import { ChangeDetectionStrategy, Component, inject, isDevMode, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthError, AuthService } from '../../../../core/auth/auth.service';
import { DEV_USERS } from '../../../../core/auth/dev-users';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: '../auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
    remember: [true],
  });

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly shake = signal(false);
  protected readonly showPassword = signal(false);
  /** Success notice coming from the register screen (?registered=1). */
  protected readonly justRegistered = this.route.snapshot.queryParamMap.has('registered');
  /** Shortcut that fills in the test account, only available in `ng serve`. */
  protected readonly devMode = isDevMode() && DEV_USERS.length > 0;

  constructor() {
    const email = this.router.currentNavigation()?.extras.state?.['email'];
    if (typeof email === 'string') this.form.controls.email.setValue(email);
  }

  protected showError(name: 'email' | 'password'): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  protected useTestAccount(): void {
    const [user] = DEV_USERS;
    this.form.patchValue({ email: user.email, password: user.password });
    this.error.set(null);
  }

  protected async submit(): Promise<void> {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const { email, password, remember } = this.form.getRawValue();

    try {
      await this.auth.login(email, password, remember);
      const redirect = this.route.snapshot.queryParamMap.get('redirect');
      await this.router.navigateByUrl(redirect?.startsWith('/') ? redirect : '/dashboard');
    } catch (err) {
      this.error.set(err instanceof AuthError ? err.message : 'Something went wrong. Please try again.');
      this.form.controls.password.reset('');
      this.triggerShake();
    } finally {
      this.loading.set(false);
    }
  }

  private triggerShake(): void {
    this.shake.set(false);
    requestAnimationFrame(() => this.shake.set(true));
  }
}
