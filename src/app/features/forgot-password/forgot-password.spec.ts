import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideTablerIcons, IconCheck, IconEye, IconEyeOff } from '@tabler/icons-angular';
import { ForgotPasswordPageComponent } from './forgot-password';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('ForgotPasswordPageComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPasswordPageComponent],
      providers: [
        provideRouter([{ path: 'login', component: ForgotPasswordPageComponent }]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideTablerIcons({ IconEye, IconEyeOff, IconCheck }),
      ],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  function createFixture() {
    const fixture = TestBed.createComponent(ForgotPasswordPageComponent);
    fixture.detectChanges();
    return fixture;
  }

  async function requestCode(fixture: ReturnType<typeof createFixture>): Promise<void> {
    const emailInput = fixture.nativeElement.querySelector('#reset-email') as HTMLInputElement;
    emailInput.value = '  ADA@EXAMPLE.COM ';
    emailInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await settle();

    httpMock.expectOne('/api/v1/auth/password-reset/request').flush({
      message: 'If an account exists for this email, a password reset code has been sent.',
    });
    await settle();
    fixture.detectChanges();
  }

  async function verifyCode(fixture: ReturnType<typeof createFixture>): Promise<void> {
    const otpInput = fixture.nativeElement.querySelector('#reset-otp') as HTMLInputElement;
    otpInput.value = '123456';
    otpInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await settle();

    httpMock.expectOne('/api/v1/auth/password-reset/verify-otp').flush({
      resetTicket: 'ticket-abc',
      expiresInSeconds: 900,
    });
    await settle();
    fixture.detectChanges();
  }

  it('validates the email before requesting a code', async () => {
    const fixture = createFixture();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Email is required.');
  });

  it('requests a code with a normalized email and moves to the OTP step', async () => {
    const fixture = createFixture();

    const emailInput = fixture.nativeElement.querySelector('#reset-email') as HTMLInputElement;
    emailInput.value = '  ADA@EXAMPLE.COM ';
    emailInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await settle();

    const req = httpMock.expectOne('/api/v1/auth/password-reset/request');
    expect(req.request.body).toEqual({ email: 'ada@example.com' });
    req.flush({
      message: 'If an account exists for this email, a password reset code has been sent.',
    });
    await settle();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#reset-otp')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('ada@example.com');
    fixture.destroy();
  });

  it('verifies the OTP and successfully resets the password', async () => {
    const fixture = createFixture();
    await requestCode(fixture);

    const otpInput = fixture.nativeElement.querySelector('#reset-otp') as HTMLInputElement;
    otpInput.value = '123456';
    otpInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await settle();

    const verifyReq = httpMock.expectOne('/api/v1/auth/password-reset/verify-otp');
    expect(verifyReq.request.body).toEqual({ email: 'ada@example.com', otp: '123456' });
    verifyReq.flush({ resetTicket: 'ticket-abc', expiresInSeconds: 900 });
    await settle();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#reset-new-password')).toBeTruthy();

    const newPassword = fixture.nativeElement.querySelector(
      '#reset-new-password',
    ) as HTMLInputElement;
    const confirmPassword = fixture.nativeElement.querySelector(
      '#reset-confirm-password',
    ) as HTMLInputElement;
    newPassword.value = 'NewPassword123!';
    newPassword.dispatchEvent(new Event('input'));
    confirmPassword.value = 'NewPassword123!';
    confirmPassword.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await settle();

    const confirmReq = httpMock.expectOne('/api/v1/auth/password-reset/confirm');
    expect(confirmReq.request.body).toEqual({
      email: 'ada@example.com',
      resetTicket: 'ticket-abc',
      newPassword: 'NewPassword123!',
      confirmPassword: 'NewPassword123!',
    });
    confirmReq.flush({ message: 'Password has been reset successfully. Please sign in.' });
    await settle();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Password reset');
    expect(fixture.nativeElement.textContent).toContain('Back to sign in');
    fixture.destroy();
  });

  it('shows a mismatch error before confirming the reset', async () => {
    const fixture = createFixture();
    await requestCode(fixture);
    await verifyCode(fixture);

    const newPassword = fixture.nativeElement.querySelector(
      '#reset-new-password',
    ) as HTMLInputElement;
    const confirmPassword = fixture.nativeElement.querySelector(
      '#reset-confirm-password',
    ) as HTMLInputElement;
    newPassword.value = 'NewPassword123!';
    newPassword.dispatchEvent(new Event('input'));
    confirmPassword.value = 'DifferentPassword123!';
    confirmPassword.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await settle();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Passwords do not match.');
    fixture.destroy();
  });
});
