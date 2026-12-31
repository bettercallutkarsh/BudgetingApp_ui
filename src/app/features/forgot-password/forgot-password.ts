import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablerIconComponent } from '@tabler/icons-angular';
import { InlineNoticeComponent } from '../../shared/components/inline-notice/inline-notice';
import { AuthApiError, serverErrorMessage } from '../../core/auth/auth.models';
import { PasswordResetService } from '../../core/auth/password-reset.service';

type ResetStep = 'request' | 'verify' | 'reset' | 'done';

function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const password = group.get('newPassword')?.value;
  const confirm = group.get('confirmPassword')?.value;
  if (typeof password !== 'string' || typeof confirm !== 'string' || confirm === '') {
    return null;
  }
  return password === confirm ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, TablerIconComponent, InlineNoticeComponent],
  template: `
    <div
      class="auth-card max-w-[420px] sm:max-w-[480px] md:max-w-[520px] lg:max-w-[560px] xl:max-w-[600px]"
    >
      <div class="card relative overflow-hidden p-6 md:p-8 xl:p-10">
        <span
          class="absolute left-1/2 top-0 h-1 w-20 -translate-x-1/2 rounded-b-full bg-brand"
          aria-hidden="true"
        ></span>

        <a
          routerLink="/login"
          class="mb-6 inline-flex items-center gap-2 text-[0.8125rem] font-medium text-text-secondary transition-colors hover:text-text-primary"
        >
          <span aria-hidden="true">&larr;</span>
          Back to sign in
        </a>

        <div class="mb-6 md:mb-8">
          @switch (step()) {
            @case ('request') {
              <h1 class="text-[1.375rem] font-semibold tracking-[-0.01em] text-text-primary">
                Forgot password?
              </h1>
              <p class="mt-1 text-sm leading-6 text-text-secondary">
                Enter the email linked to your account and we&rsquo;ll send a 6-digit reset code.
              </p>
            }
            @case ('verify') {
              <h1 class="text-[1.375rem] font-semibold tracking-[-0.01em] text-text-primary">
                Enter your reset code
              </h1>
              <p class="mt-1 text-sm leading-6 text-text-secondary">
                If an account exists for <span class="font-medium text-text-primary">{{ email() }}</span>,
                a 6-digit code has been sent. It expires in 10 minutes.
              </p>
            }
            @case ('reset') {
              <h1 class="text-[1.375rem] font-semibold tracking-[-0.01em] text-text-primary">
                Choose a new password
              </h1>
              <p class="mt-1 text-sm leading-6 text-text-secondary">
                Your code is verified. Set a new password for
                <span class="font-medium text-text-primary">{{ email() }}</span>.
              </p>
            }
            @case ('done') {
              <h1 class="text-[1.375rem] font-semibold tracking-[-0.01em] text-text-primary">
                Password reset
              </h1>
              <p class="mt-1 text-sm leading-6 text-text-secondary">
                Your password has been changed. Sign in with your new password to continue.
              </p>
            }
          }
        </div>

        @if (step() !== 'done') {
          <div class="mb-6">
            <div class="flex items-center justify-between text-xs text-text-muted">
              <span>Step {{ stepNumber() }} of 3</span>
              <span>{{ stepLabel() }}</span>
            </div>
            <div class="progress-track mt-2">
              <div
                class="progress-fill bg-brand"
                [style.width.%]="stepNumber() * 33.333"
              ></div>
            </div>
          </div>
        }

        <app-inline-notice [message]="formError()" tone="danger" />
        <app-inline-notice [message]="infoMessage()" tone="success" />

        @switch (step()) {
          @case ('request') {
            <form [formGroup]="emailForm" (ngSubmit)="submitEmail()" novalidate>
              <div class="form-stack md:gap-5">
                <div>
                  <label class="label" for="reset-email">Email address</label>
                  <input
                    id="reset-email"
                    type="email"
                    class="input"
                    [class.input-invalid]="invalid(emailForm.controls.email)"
                    formControlName="email"
                    autocomplete="email"
                    inputmode="email"
                    placeholder="you@example.com"
                    [attr.aria-invalid]="invalid(emailForm.controls.email) ? 'true' : null"
                    [attr.aria-describedby]="
                      invalid(emailForm.controls.email) ? 'reset-email-error' : null
                    "
                  />
                  @if (invalid(emailForm.controls.email)) {
                    <p class="error-text" id="reset-email-error" role="alert">
                      {{ emailError() }}
                    </p>
                  }
                </div>

                <button
                  type="submit"
                  class="btn btn-primary btn-block"
                  [disabled]="submitting()"
                  [attr.aria-busy]="submitting()"
                >
                  @if (submitting()) {
                    <span class="spinner" aria-hidden="true"></span>
                    Sending code&hellip;
                  } @else {
                    Send reset code
                  }
                </button>
              </div>
            </form>
          }

          @case ('verify') {
            <form [formGroup]="otpForm" (ngSubmit)="submitOtp()" novalidate>
              <div class="form-stack md:gap-5">
                <div>
                  <label class="label" for="reset-otp">6-digit code</label>
                  <input
                    id="reset-otp"
                    type="text"
                    class="input otp-input"
                    [class.input-invalid]="invalid(otpForm.controls.otp)"
                    formControlName="otp"
                    autocomplete="one-time-code"
                    inputmode="numeric"
                    maxlength="6"
                    placeholder="000000"
                    (input)="onOtpInput($event)"
                    [attr.aria-invalid]="invalid(otpForm.controls.otp) ? 'true' : null"
                    [attr.aria-describedby]="
                      invalid(otpForm.controls.otp) ? 'reset-otp-error' : 'reset-otp-hint'
                    "
                  />
                  @if (invalid(otpForm.controls.otp)) {
                    <p class="error-text" id="reset-otp-error" role="alert">
                      {{ otpError() }}
                    </p>
                  } @else {
                    <p class="hint" id="reset-otp-hint">Enter the code exactly as received.</p>
                  }
                </div>

                <button
                  type="submit"
                  class="btn btn-primary btn-block"
                  [disabled]="submitting()"
                  [attr.aria-busy]="submitting()"
                >
                  @if (submitting()) {
                    <span class="spinner" aria-hidden="true"></span>
                    Verifying&hellip;
                  } @else {
                    Verify code
                  }
                </button>
              </div>
            </form>

            <div class="mt-5 flex flex-col items-center gap-3 text-[0.8125rem]">
              <div class="flex items-center gap-2 text-text-secondary">
                <span>Didn&rsquo;t receive it?</span>
                <button
                  type="button"
                  class="font-medium text-brand underline underline-offset-4 hover:text-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
                  [disabled]="resendCooldown() > 0 || resending()"
                  (click)="resendOtp()"
                >
                  @if (resending()) {
                    Resending&hellip;
                  } @else if (resendCooldown() > 0) {
                    Resend in {{ resendCooldown() }}s
                  } @else {
                    Resend code
                  }
                </button>
              </div>

              <button
                type="button"
                class="text-text-muted underline underline-offset-4 hover:text-text-secondary"
                (click)="changeEmail()"
              >
                Use a different email
              </button>
            </div>
          }

          @case ('reset') {
            <form [formGroup]="passwordForm" (ngSubmit)="submitPassword()" novalidate>
              <div class="form-stack md:gap-5">
                <div>
                  <label class="label" for="reset-new-password">New password</label>
                  <div class="password-field">
                    <input
                      id="reset-new-password"
                      [type]="showPassword() ? 'text' : 'password'"
                      class="input password-field__input"
                      [class.input-invalid]="invalid(passwordForm.controls.newPassword)"
                      formControlName="newPassword"
                      autocomplete="new-password"
                      placeholder="12 to 128 characters"
                      [attr.aria-invalid]="
                        invalid(passwordForm.controls.newPassword) ? 'true' : null
                      "
                      [attr.aria-describedby]="
                        invalid(passwordForm.controls.newPassword)
                          ? 'reset-new-password-error'
                          : 'reset-new-password-hint'
                      "
                    />
                    <button
                      type="button"
                      class="password-field__toggle"
                      (click)="togglePassword()"
                      [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                      [attr.aria-pressed]="showPassword()"
                    >
                      <tabler-icon
                        [icon]="showPassword() ? 'eye-off' : 'eye'"
                        [size]="18"
                        [stroke]="1.75"
                      />
                    </button>
                  </div>
                  @if (invalid(passwordForm.controls.newPassword)) {
                    <p class="error-text" id="reset-new-password-error" role="alert">
                      {{ passwordError('newPassword') }}
                    </p>
                  } @else {
                    <p class="hint" id="reset-new-password-hint">
                      Use 12&ndash;128 characters. Spaces are allowed.
                    </p>
                  }
                </div>

                <div>
                  <label class="label" for="reset-confirm-password">Confirm new password</label>
                  <div class="password-field">
                    <input
                      id="reset-confirm-password"
                      [type]="showPassword() ? 'text' : 'password'"
                      class="input password-field__input"
                      [class.input-invalid]="
                        invalid(passwordForm.controls.confirmPassword) || mismatchError()
                      "
                      formControlName="confirmPassword"
                      autocomplete="new-password"
                      placeholder="Re-enter your new password"
                      [attr.aria-invalid]="
                        invalid(passwordForm.controls.confirmPassword) || mismatchError()
                          ? 'true'
                          : null
                      "
                      [attr.aria-describedby]="
                        invalid(passwordForm.controls.confirmPassword) || mismatchError()
                          ? 'reset-confirm-password-error'
                          : null
                      "
                    />
                    <button
                      type="button"
                      class="password-field__toggle"
                      (click)="togglePassword()"
                      [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                      [attr.aria-pressed]="showPassword()"
                    >
                      <tabler-icon
                        [icon]="showPassword() ? 'eye-off' : 'eye'"
                        [size]="18"
                        [stroke]="1.75"
                      />
                    </button>
                  </div>
                  @if (invalid(passwordForm.controls.confirmPassword) || mismatchError()) {
                    <p class="error-text" id="reset-confirm-password-error" role="alert">
                      {{
                        mismatchError()
                          ? 'Passwords do not match.'
                          : passwordError('confirmPassword')
                      }}
                    </p>
                  }
                </div>

                <button
                  type="submit"
                  class="btn btn-primary btn-block"
                  [disabled]="submitting()"
                  [attr.aria-busy]="submitting()"
                >
                  @if (submitting()) {
                    <span class="spinner" aria-hidden="true"></span>
                    Resetting password&hellip;
                  } @else {
                    Reset password
                  }
                </button>
              </div>
            </form>

            <div class="mt-5 text-center text-[0.8125rem]">
              <button
                type="button"
                class="text-text-muted underline underline-offset-4 hover:text-text-secondary"
                (click)="startOver()"
              >
                Use a different email
              </button>
            </div>
          }

          @case ('done') {
            <div class="success-mark" aria-hidden="true">
              <tabler-icon icon="check" [size]="24" [stroke]="2" />
            </div>

            <a routerLink="/login" class="btn btn-primary btn-block">Back to sign in</a>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .otp-input {
      text-align: center;
      font-size: 1.125rem;
      font-weight: 600;
      letter-spacing: 0.35em;
      font-variant-numeric: tabular-nums;
      padding-left: calc(var(--space-3) + 0.35em);
    }

    .success-mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      border-radius: var(--radius-full);
      background: oklch(0.773 0.153 163.2 / 0.15);
      color: var(--state-success);
      margin-bottom: var(--space-5);
    }
  `,
})
export class ForgotPasswordPageComponent {
  private readonly fb = inject(FormBuilder);
  private readonly passwordReset = inject(PasswordResetService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly step = signal<ResetStep>('request');
  protected readonly email = signal('');
  protected readonly submitting = signal(false);
  protected readonly resending = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly infoMessage = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  protected readonly resendCooldown = signal(0);

  private readonly resetTicket = signal<string | null>(null);
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly emailForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
  });

  protected readonly otpForm = this.fb.nonNullable.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected readonly passwordForm = this.fb.nonNullable.group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: [passwordsMatch] },
  );

  protected readonly stepNumber = computed(() => {
    switch (this.step()) {
      case 'request':
        return 1;
      case 'verify':
        return 2;
      case 'reset':
        return 3;
      default:
        return 3;
    }
  });

  protected readonly stepLabel = computed(() => {
    switch (this.step()) {
      case 'request':
        return 'Your email';
      case 'verify':
        return 'Verify code';
      case 'reset':
        return 'New password';
      default:
        return 'Complete';
    }
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.stopCooldown());
  }

  protected invalid(control: AbstractControl | null): boolean {
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  protected emailError(): string {
    const errors = this.emailForm.controls.email.errors;
    if (!errors) {
      return '';
    }
    if (errors['required']) {
      return 'Email is required.';
    }
    if (errors['email']) {
      return 'Enter a valid email address.';
    }
    if (errors['maxlength']) {
      return 'Email must be at most 254 characters.';
    }
    return '';
  }

  protected otpError(): string {
    const errors = this.otpForm.controls.otp.errors;
    if (!errors) {
      return '';
    }
    if (errors['required']) {
      return 'Reset code is required.';
    }
    if (errors['pattern']) {
      return 'Enter the 6-digit code from your email.';
    }
    return '';
  }

  protected passwordError(name: 'newPassword' | 'confirmPassword'): string {
    const errors = this.passwordForm.controls[name].errors;
    if (!errors) {
      return '';
    }
    if (errors['required']) {
      return name === 'newPassword' ? 'New password is required.' : 'Confirm your new password.';
    }
    if (errors['minlength']) {
      return 'Password must be at least 12 characters.';
    }
    if (errors['maxlength']) {
      return 'Password must be at most 128 characters.';
    }
    return '';
  }

  protected mismatchError(): boolean {
    return (
      !!this.passwordForm.errors?.['passwordMismatch'] &&
      !!this.passwordForm.controls.confirmPassword.touched
    );
  }

  protected togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  protected onOtpInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '').slice(0, 6);
    input.value = digits;
    this.otpForm.controls.otp.setValue(digits);
  }

  protected submitEmail(): void {
    this.formError.set(null);
    this.infoMessage.set(null);

    if (this.submitting()) {
      return;
    }

    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    const email = this.emailForm.controls.email.value.trim().toLowerCase();
    this.submitting.set(true);

    this.passwordReset
      .requestReset(email)
      .then(() => {
        this.email.set(email);
        this.otpForm.reset();
        this.step.set('verify');
        this.startCooldown();
      })
      .catch((error: unknown) => {
        this.formError.set(serverErrorMessage(error));
      })
      .finally(() => {
        this.submitting.set(false);
      });
  }

  protected submitOtp(): void {
    this.formError.set(null);
    this.infoMessage.set(null);

    if (this.submitting()) {
      return;
    }

    if (this.otpForm.invalid) {
      this.otpForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);

    this.passwordReset
      .verifyOtp(this.email(), this.otpForm.controls.otp.value)
      .then((response) => {
        this.resetTicket.set(response.resetTicket);
        this.passwordForm.reset();
        this.showPassword.set(false);
        this.step.set('reset');
      })
      .catch((error: unknown) => {
        this.formError.set(this.resetErrorMessage(error));
      })
      .finally(() => {
        this.submitting.set(false);
      });
  }

  protected submitPassword(): void {
    this.formError.set(null);
    this.infoMessage.set(null);

    if (this.submitting()) {
      return;
    }

    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const ticket = this.resetTicket();
    if (!ticket) {
      this.formError.set('Your reset session has expired. Please request a new code.');
      this.step.set('request');
      return;
    }

    this.submitting.set(true);

    this.passwordReset
      .confirmReset(
        this.email(),
        ticket,
        this.passwordForm.controls.newPassword.value,
        this.passwordForm.controls.confirmPassword.value,
      )
      .then(() => {
        this.resetTicket.set(null);
        this.stopCooldown();
        this.formError.set(null);
        this.infoMessage.set(null);
        this.step.set('done');
      })
      .catch((error: unknown) => {
        this.formError.set(this.resetErrorMessage(error));
      })
      .finally(() => {
        this.submitting.set(false);
      });
  }

  protected resendOtp(): void {
    if (this.resendCooldown() > 0 || this.resending() || this.submitting()) {
      return;
    }

    this.formError.set(null);
    this.infoMessage.set(null);
    this.resending.set(true);

    this.passwordReset
      .requestReset(this.email())
      .then(() => {
        this.otpForm.reset();
        this.infoMessage.set('A new reset code has been sent.');
        this.startCooldown();
      })
      .catch((error: unknown) => {
        this.formError.set(serverErrorMessage(error));
      })
      .finally(() => {
        this.resending.set(false);
      });
  }

  protected changeEmail(): void {
    this.emailForm.controls.email.setValue(this.email());
    this.otpForm.reset();
    this.formError.set(null);
    this.infoMessage.set(null);
    this.stopCooldown();
    this.step.set('request');
  }

  protected startOver(): void {
    this.emailForm.reset();
    this.otpForm.reset();
    this.passwordForm.reset();
    this.email.set('');
    this.resetTicket.set(null);
    this.formError.set(null);
    this.infoMessage.set(null);
    this.showPassword.set(false);
    this.stopCooldown();
    this.step.set('request');
  }

  private resetErrorMessage(error: unknown): string {
    if (error instanceof AuthApiError && error.code === 'PASSWORD_RESET_INVALID') {
      return 'That code or reset session is invalid or has expired. Request a new code and try again.';
    }
    return serverErrorMessage(error);
  }

  private startCooldown(): void {
    this.stopCooldown();
    this.resendCooldown.set(60);
    this.cooldownTimer = setInterval(() => {
      const remaining = this.resendCooldown() - 1;
      if (remaining <= 0) {
        this.stopCooldown();
        return;
      }
      this.resendCooldown.set(remaining);
    }, 1000);
  }

  private stopCooldown(): void {
    if (this.cooldownTimer !== null) {
      clearInterval(this.cooldownTimer);
      this.cooldownTimer = null;
    }
    this.resendCooldown.set(0);
  }
}
