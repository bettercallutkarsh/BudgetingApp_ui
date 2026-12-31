import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PasswordResetService } from './password-reset.service';
import { AuthApiError } from './auth.models';

describe('PasswordResetService', () => {
  let httpMock: HttpTestingController;
  let service: PasswordResetService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    service = TestBed.inject(PasswordResetService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('requests a reset code with a normalized email', async () => {
    const promise = service.requestReset('  ADA@EXAMPLE.COM ');

    const req = httpMock.expectOne('/api/v1/auth/password-reset/request');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'ada@example.com' });
    req.flush({ message: 'If an account exists, a code has been sent.' });

    await expect(promise).resolves.toEqual({
      message: 'If an account exists, a code has been sent.',
    });
  });

  it('verifies the OTP and returns the reset ticket', async () => {
    const promise = service.verifyOtp('ada@example.com', '123456');

    const req = httpMock.expectOne('/api/v1/auth/password-reset/verify-otp');
    expect(req.request.body).toEqual({ email: 'ada@example.com', otp: '123456' });
    req.flush({ resetTicket: 'ticket-abc', expiresInSeconds: 900 });

    await expect(promise).resolves.toEqual({
      resetTicket: 'ticket-abc',
      expiresInSeconds: 900,
    });
  });

  it('confirms the reset with the ticket and raw passwords', async () => {
    const promise = service.confirmReset(
      'ada@example.com',
      'ticket-abc',
      '  NewPassword123!  ',
      '  NewPassword123!  ',
    );

    const req = httpMock.expectOne('/api/v1/auth/password-reset/confirm');
    expect(req.request.body).toEqual({
      email: 'ada@example.com',
      resetTicket: 'ticket-abc',
      newPassword: '  NewPassword123!  ',
      confirmPassword: '  NewPassword123!  ',
    });
    req.flush({ message: 'Password has been reset successfully. Please sign in.' });

    await expect(promise).resolves.toEqual({
      message: 'Password has been reset successfully. Please sign in.',
    });
  });

  it('maps backend errors to AuthApiError', async () => {
    const promise = service.verifyOtp('ada@example.com', '000000');

    const req = httpMock.expectOne('/api/v1/auth/password-reset/verify-otp');
    req.flush(
      {
        timestamp: '2026-01-01T00:00:00Z',
        status: 400,
        code: 'PASSWORD_RESET_INVALID',
        message: 'Invalid or expired reset request.',
        fieldErrors: [],
        traceId: 'trace-1',
      },
      { status: 400, statusText: 'Bad Request' },
    );

    await expect(promise).rejects.toBeInstanceOf(AuthApiError);
    await expect(promise).rejects.toMatchObject({
      status: 400,
      code: 'PASSWORD_RESET_INVALID',
    });
  });
});
