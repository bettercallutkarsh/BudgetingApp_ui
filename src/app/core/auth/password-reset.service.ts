import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { toAuthApiError } from './auth.models';

const API_BASE = '/api/v1';

export interface PasswordResetMessageResponse {
  message: string;
}

export interface PasswordResetTicketResponse {
  resetTicket: string;
  expiresInSeconds: number;
}

@Injectable({ providedIn: 'root' })
export class PasswordResetService {
  private readonly http = inject(HttpClient);

  async requestReset(email: string): Promise<PasswordResetMessageResponse> {
    try {
      return await firstValueFrom(
        this.http.post<PasswordResetMessageResponse>(
          `${API_BASE}/auth/password-reset/request`,
          { email: normalizeEmail(email) },
        ),
      );
    } catch (error) {
      throw toAuthApiError(error);
    }
  }

  async verifyOtp(email: string, otp: string): Promise<PasswordResetTicketResponse> {
    try {
      return await firstValueFrom(
        this.http.post<PasswordResetTicketResponse>(
          `${API_BASE}/auth/password-reset/verify-otp`,
          { email: normalizeEmail(email), otp },
        ),
      );
    } catch (error) {
      throw toAuthApiError(error);
    }
  }

  async confirmReset(
    email: string,
    resetTicket: string,
    newPassword: string,
    confirmPassword: string,
  ): Promise<PasswordResetMessageResponse> {
    try {
      return await firstValueFrom(
        this.http.post<PasswordResetMessageResponse>(
          `${API_BASE}/auth/password-reset/confirm`,
          {
            email: normalizeEmail(email),
            resetTicket,
            newPassword,
            confirmPassword,
          },
        ),
      );
    } catch (error) {
      throw toAuthApiError(error);
    }
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
