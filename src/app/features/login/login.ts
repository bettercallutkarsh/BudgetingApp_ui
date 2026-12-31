import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService, safeReturnUrl } from '../../core/auth/auth.service';
import { serverErrorMessage } from '../../core/auth/auth.models';
import { ToastService } from '../../core/feedback/toast.service';
import { LoginCardComponent, LoginCredentials, SocialProvider } from './login-card';

@Component({
  selector: 'app-login',
  imports: [LoginCardComponent],
  template: `
    <div
      class="auth-card max-w-[420px] sm:max-w-[480px] md:max-w-[520px] lg:max-w-[560px] xl:max-w-[600px]"
    >
      <app-login-card
        class="block"
        [appName]="appName"
        [submitting]="submitting()"
        [formError]="formError()"
        [sessionExpired]="sessionExpired()"
        (loginSubmit)="onLoginSubmit($event)"
        (socialLogin)="onSocialLogin($event)"
        (forgotPassword)="onForgotPassword()"
        (signUpClick)="onSignUpClick()"
      />
    </div>
  `,
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);

  protected readonly appName = 'Money Planner';
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly sessionExpired = signal(false);

  constructor() {
    this.sessionExpired.set(
      this.route.snapshot.queryParamMap.get('reason') === 'expired' ||
        this.auth.sessionExpired(),
    );
  }

  protected onLoginSubmit(credentials: LoginCredentials): void {
    this.formError.set(null);
    if (this.submitting()) {
      return;
    }

    this.submitting.set(true);
    const email = credentials.email.trim().toLowerCase();
    const password = credentials.password;

    this.auth
      .login(email, password)
      .then(() => {
        const returnUrl = safeReturnUrl(
          this.route.snapshot.queryParamMap.get('returnUrl'),
        );
        void this.router.navigateByUrl(returnUrl);
      })
      .catch((error: unknown) => {
        this.formError.set(serverErrorMessage(error));
      })
      .finally(() => {
        this.submitting.set(false);
      });
  }

  protected onForgotPassword(): void {
    void this.router.navigateByUrl('/forgot-password');
  }

  protected onSocialLogin(provider: SocialProvider): void {
    const providerNames: Record<SocialProvider, string> = {
      facebook: 'Facebook',
      google: 'Google',
      apple: 'Apple',
    };
    this.toasts.show(`${providerNames[provider]} sign-in is not available yet.`);
  }

  protected onSignUpClick(): void {
    void this.router.navigateByUrl('/register');
  }
}
