// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { HttpErrorResponse } from '@angular/common/http';
import type { AuthAction } from './auth-action.model';

/** Map untrusted credential failures to safe, action-specific public messages. */
export function credentialError(failure: unknown, action: AuthAction, fallback: string): string {
  if (!(failure instanceof HttpErrorResponse) || failure.status === 0 || failure.status >= 500) {
    return 'Could not reach the account service. Please try again later.';
  }
  if (failure.status === 409 && action === 'register') {
    return 'That username is already taken. Please choose another.';
  }
  if (failure.status === 422) {
    return action === 'register'
      ? 'Use a username of 3–32 ASCII letters, numbers, or underscores and a password of 8–128 characters with lowercase, uppercase, a number, and a symbol.'
      : 'Check your username and password lengths and try again.';
  }
  return fallback;
}

/** Distinguish incorrect current-password feedback from an expired cookie session. */
export function incorrectCurrentPassword(error: HttpErrorResponse): boolean {
  const body: unknown = error.error;
  return (
    typeof body === 'object' &&
    body !== null &&
    'detail' in body &&
    body.detail === 'Current password is incorrect'
  );
}
