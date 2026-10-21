// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { HttpErrorResponse } from '@angular/common/http';
import { credentialError, incorrectCurrentPassword } from './auth-error.util';

describe('safe auth error mapping', () => {
  it('maps failures without trusting arbitrary backend detail', () => {
    for (const failure of [
      undefined,
      new HttpErrorResponse({ status: 0 }),
      new HttpErrorResponse({ status: 503 }),
    ]) {
      expect(credentialError(failure, 'login', 'fallback')).toContain('Could not reach');
    }
    expect(credentialError(new HttpErrorResponse({ status: 409 }), 'login', 'fallback')).toBe(
      'fallback',
    );
    expect(
      credentialError(new HttpErrorResponse({ status: 409 }), 'register', 'fallback'),
    ).toContain('taken');
    expect(credentialError(new HttpErrorResponse({ status: 422 }), 'login', 'fallback')).toContain(
      'lengths',
    );
    expect(
      credentialError(new HttpErrorResponse({ status: 422 }), 'register', 'fallback'),
    ).toContain('ASCII');
    expect(credentialError(new HttpErrorResponse({ status: 401 }), 'login', 'fallback')).toBe(
      'fallback',
    );
  });
  it('recognizes only the explicit current-password rejection', () => {
    for (const error of [null, 'Current password is incorrect', {}, { detail: 'Expired' }]) {
      expect(incorrectCurrentPassword(new HttpErrorResponse({ error }))).toBe(false);
    }
    expect(
      incorrectCurrentPassword(
        new HttpErrorResponse({
          error: { detail: 'Current password is incorrect' },
        }),
      ),
    ).toBe(true);
  });
});
