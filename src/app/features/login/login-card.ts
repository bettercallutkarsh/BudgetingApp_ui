import {
  Component,
  ElementRef,
  EventEmitter,
  inject,
  input,
  Output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TablerIconComponent } from '@tabler/icons-angular';
import { InlineNoticeComponent } from '../../shared/components/inline-notice/inline-notice';

export type SocialProvider = 'facebook' | 'google' | 'apple';

export interface LoginCredentials {
  email: string;
  password: string;
}

@Component({
  selector: 'app-login-card',
  imports: [ReactiveFormsModule, TablerIconComponent, InlineNoticeComponent],
  template: `
    <div class="card relative overflow-hidden p-6 md:p-8 xl:p-10">
      <span
        class="absolute left-1/2 top-0 h-1 w-20 -translate-x-1/2 rounded-b-full bg-brand"
        aria-hidden="true"
      ></span>

      <div class="mb-6 md:mb-8">
        <h1 class="text-[1.375rem] font-semibold tracking-[-0.01em] text-text-primary">
          Login <span class="font-normal text-text-secondary">to {{ appName() }}</span>
        </h1>
        <p class="mt-1 text-sm text-text-secondary">
          Don't have an account yet?
          <button
            type="button"
            class="text-[0.8125rem] font-medium text-brand underline underline-offset-4 hover:text-brand-hover"
            (click)="signUpClick.emit()"
          >
            Sign Up here!
          </button>
        </p>
      </div>

      <app-inline-notice
        [message]="sessionExpired() ? 'Your session expired. Please sign in again.' : null"
        tone="info"
      />

      <app-inline-notice [message]="formError()" tone="danger" />

      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-stack md:gap-5">
          <div>
            <label class="label" for="login-email">E-mail address</label>
            <input
              id="login-email"
              type="email"
              class="input"
              [class.input-invalid]="isInvalid('email')"
              formControlName="email"
              autocomplete="email"
              inputmode="email"
              placeholder="E-mail address"
              [attr.aria-invalid]="isInvalid('email') ? 'true' : null"
              [attr.aria-describedby]="isInvalid('email') ? 'login-email-error' : null"
            />
            @if (isInvalid('email')) {
              <p class="error-text" id="login-email-error" role="alert">{{ fieldError('email') }}</p>
            }
          </div>

          <div>
            <div class="mb-1 flex items-center gap-3">
              <label class="label mb-0" for="login-password">Password</label>

            </div>
            <div class="password-field">
              <input
                id="login-password"
                [type]="showPassword() ? 'text' : 'password'"
                class="input password-field__input"
                [class.input-invalid]="isInvalid('password')"
                formControlName="password"
                autocomplete="current-password"
                placeholder="Password"
                [attr.aria-invalid]="isInvalid('password') ? 'true' : null"
                [attr.aria-describedby]="isInvalid('password') ? 'login-password-error' : null"
              />
              <button
                type="button"
                class="password-field__toggle"
                (click)="togglePassword()"
                [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                [attr.aria-pressed]="showPassword()"
              >
                <tabler-icon [icon]="showPassword() ? 'eye-off' : 'eye'" [size]="18" [stroke]="1.75" />
              </button>
            </div>
            @if (isInvalid('password')) {
              <p class="error-text" id="login-password-error" role="alert">{{ fieldError('password') }}</p>
            }
          </div>

          <button
            type="button"
            class="ml-auto shrink-0 text-[0.8125rem] font-medium text-brand underline underline-offset-4 hover:text-brand-hover"
            (click)="$event.stopPropagation(); forgotPassword.emit()"
          >
            Forgot password?
          </button>

          <button
            type="submit"
            class="btn btn-primary btn-block"
            [disabled]="submitting()"
            [attr.aria-busy]="submitting()"
          >
            @if (submitting()) {
              <span class="spinner" aria-hidden="true"></span>
              Signing in…
            } @else {
              Login to {{ appName() }}
            }
          </button>
        </div>
      </form>

      <div class="my-6 flex items-center gap-3 md:my-8">
        <span class="h-px flex-1 bg-border-subtle" aria-hidden="true"></span>
        <span class="text-xs text-text-muted">…or login via</span>
        <span class="h-px flex-1 bg-border-subtle" aria-hidden="true"></span>
      </div>

      <div class="space-y-3">
        <button
          type="button"
          class="btn btn-secondary relative w-full"
          [disabled]="submitting()"
          (click)="$event.stopPropagation(); socialLogin.emit('facebook')"
        >
          <svg
            class="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"
            />
          </svg>
          <span>Sign In with Facebook</span>
        </button>

        <button
          type="button"
          class="btn btn-secondary relative w-full"
          [disabled]="submitting()"
          (click)="$event.stopPropagation(); socialLogin.emit('google')"
        >
          <svg
            class="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>Sign In with Google</span>
        </button>

        <button
          type="button"
          class="btn btn-secondary relative w-full"
          [disabled]="submitting()"
          (click)="$event.stopPropagation(); socialLogin.emit('apple')"
        >
          <svg
            class="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"
            />
          </svg>
          <span>Sign In with Apple</span>
        </button>
      </div>
    </div>

    <p class="mt-4 text-center text-xs leading-5 text-text-muted md:mt-5">
      By using {{ appName() }} you agree with {{ appName() }}'s
      <a
        href="#"
        class="underline underline-offset-2 hover:text-text-secondary"
        (click)="$event.preventDefault()"
      >Terms of Use</a>,
      <a
        href="#"
        class="underline underline-offset-2 hover:text-text-secondary"
        (click)="$event.preventDefault()"
      >Privacy Policy</a>
      and
      <a
        href="#"
        class="underline underline-offset-2 hover:text-text-secondary"
        (click)="$event.preventDefault()"
      >Pre-contractual Terms</a>
    </p>
  `,
})
export class LoginCardComponent {
  private readonly fb = inject(FormBuilder);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly appName = input('Money Planner');
  readonly submitting = input(false);
  readonly formError = input<string | null>(null);
  readonly sessionExpired = input(false);

  @Output() readonly loginSubmit = new EventEmitter<LoginCredentials>();
  @Output() readonly socialLogin = new EventEmitter<SocialProvider>();
  @Output() readonly forgotPassword = new EventEmitter<void>();
  @Output() readonly signUpClick = new EventEmitter<void>();

  protected readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.maxLength(128)]],
  });

  protected readonly showPassword = signal(false);

  protected isInvalid(name: 'email' | 'password'): boolean {
    const control = this.form.get(name);
    return !!control && control.invalid && (control.touched || control.dirty);
  }

  protected fieldError(name: 'email' | 'password'): string {
    const errors = this.form.get(name)?.errors;
    if (!errors) {
      return '';
    }
    if (errors['required']) {
      return name === 'email' ? 'Email is required.' : 'Password is required.';
    }
    if (errors['email']) {
      return 'Enter a valid email address.';
    }
    if (errors['maxLength']) {
      return name === 'email' ? 'Email must be at most 254 characters.' : 'Password must be at most 128 characters.';
    }
    return '';
  }

  protected togglePassword(): void {
    this.showPassword.update((value) => !value);
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.focusFirstInvalid();
      return;
    }

    const raw = this.form.getRawValue();
    this.loginSubmit.emit({
      email: String(raw.email),
      password: String(raw.password),
    });
  }

  private focusFirstInvalid(): void {
    const firstInvalid = Object.keys(this.form.controls).find((name) => {
      const control = this.form.get(name);
      return control && control.invalid;
    });
    if (!firstInvalid) {
      return;
    }
    const root: HTMLElement = this.host.nativeElement;
    const field = root.querySelector<HTMLElement>(`#login-${firstInvalid}`);
    field?.focus();
  }
}
