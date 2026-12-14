import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthError, AuthService } from '../../../../core/auth/auth.service';

/** Same rules as the backend (Domain/ValueObject/Password.php). */
const PASSWORD_RULES = [
  { id: 'length', label: '8+ characters', test: (v: string) => v.length >= 8 },
  { id: 'letter', label: 'A letter', test: (v: string) => /[A-Za-z]/.test(v) },
  { id: 'number', label: 'A number', test: (v: string) => /\d/.test(v) },
] as const;

function strongPassword(control: AbstractControl<string>): ValidationErrors | null {
  return PASSWORD_RULES.every((r) => r.test(control.value ?? '')) ? null : { weak: true };
}

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { password, confirm } = group.value as { password: string; confirm: string };
  return confirm && password !== confirm ? { mismatch: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: '../auth-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, strongPassword]],
      confirm: ['', [Validators.required]],
      terms: [false, [Validators.requiredTrue]],
    },
    { validators: passwordsMatch },
  );

  private readonly password = toSignal(this.form.controls.password.valueChanges, { initialValue: '' });
  protected readonly rules = computed(() =>
    PASSWORD_RULES.map((r) => ({ ...r, met: r.test(this.password()) })),
  );

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly shake = signal(false);
  protected readonly showPassword = signal(false);

  protected showError(name: 'name' | 'email' | 'password' | 'confirm' | 'terms'): boolean {
    const control = this.form.controls[name];
    if (name === 'confirm') {
      return control.touched && (control.invalid || this.form.hasError('mismatch'));
    }
    return control.invalid && control.touched;
  }

  protected async submit(): Promise<void> {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.triggerShake();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const { name, email, password } = this.form.getRawValue();

    try {
      await this.auth.register(name, email, password);
      // Pass the email through navigation state, not the URL
      await this.router.navigate(['/login'], { queryParams: { registered: 1 }, state: { email: email.trim() } });
    } catch (err) {
      this.error.set(err instanceof AuthError ? err.message : 'Something went wrong. Please try again.');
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
