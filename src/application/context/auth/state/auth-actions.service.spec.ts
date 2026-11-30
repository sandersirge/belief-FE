// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthActionsService } from './auth-actions.service';
import { environment } from '../../../../environments/environment';
import type { AuthActionResult } from './auth-action-result.model';

describe('AuthActionsService', () => {
  let service: AuthActionsService;
  let httpMock: HttpTestingController;
  const authUrl = `${environment.apiBaseUrl}/auth`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthActionsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function finishSignedOutLookup(): void {
    httpMock
      .expectOne(`${authUrl}/me`)
      .flush({ detail: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
  }

  it('emits one completion for current server outcomes, not restoration, clearFeedback or stale responses', () => {
    const results: AuthActionResult[] = [];
    service.actionCompleted.subscribe((result) => results.push(result));
    finishSignedOutLookup();
    service.clearFeedback();
    expect(results).toEqual([]);
    service.login('ada', 'Strong1!');
    const stale = httpMock.expectOne(`${authUrl}/login`);
    service.register('bob', 'Strong2!');
    httpMock.expectOne(`${authUrl}/register`).flush({ id: 2, username: 'bob' });
    stale.flush({ detail: 'Rejected' }, { status: 401, statusText: 'Unauthorized' });
    expect(results).toEqual([{ kind: 'info', message: 'Your account is ready.' }]);
    service.logout();
    httpMock
      .expectOne(`${authUrl}/logout`)
      .flush({ detail: 'Failed' }, { status: 500, statusText: 'Internal Server Error' });
    expect(results.at(-1)).toEqual({
      kind: 'error',
      message: 'Could not log out. Please try again.',
    });
    expect(results).toHaveLength(2);
  });

  it('restores a session from the HttpOnly-cookie account endpoint', () => {
    httpMock.expectOne(`${authUrl}/me`).flush({ id: 3, username: 'ada' });

    expect(service.user()).toEqual({ id: 3, username: 'ada' });
    expect(service.ready()).toBe(true);
  });

  it('surfaces session lookup failures other than an expired session', () => {
    httpMock
      .expectOne(`${authUrl}/me`)
      .flush({ detail: 'Service unavailable' }, { status: 503, statusText: 'Service Unavailable' });

    expect(service.ready()).toBe(true);
    expect(service.user()).toBeNull();
    expect(service.error()).toContain('Could not verify your session');
  });

  it('registers, logs in, changes password, and logs out without persisting credentials', () => {
    finishSignedOutLookup();

    service.register('ada', 'a-secret-passphrase');
    const registration = httpMock.expectOne(`${authUrl}/register`);
    expect(registration.request.body).toEqual({ username: 'ada', password: 'a-secret-passphrase' });
    expect(registration.request.withCredentials).toBe(true);
    registration.flush({ id: 3, username: 'ada' });
    expect(service.user()?.username).toBe('ada');

    service.login('ada', 'another-passphrase');
    const login = httpMock.expectOne(`${authUrl}/login`);
    expect(login.request.body).toEqual({ username: 'ada', password: 'another-passphrase' });
    login.flush({ id: 3, username: 'ada' });

    service.changePassword('another-passphrase', 'updated-passphrase');
    const password = httpMock.expectOne(`${authUrl}/password`);
    expect(password.request.body).toEqual({
      current_password: 'another-passphrase',
      new_password: 'updated-passphrase',
    });
    password.flush(null, { status: 204, statusText: 'No Content' });
    expect(service.message()).toContain('password has been changed');

    service.logout();
    httpMock.expectOne(`${authUrl}/logout`).flush(null, { status: 204, statusText: 'No Content' });
    expect(service.user()).toBeNull();
  });

  it('treats an absent session as signed out and surfaces rejected credentials', () => {
    finishSignedOutLookup();
    expect(service.user()).toBeNull();
    expect(service.ready()).toBe(true);

    service.login('ada', 'incorrect');
    httpMock
      .expectOne(`${authUrl}/login`)
      .flush({ detail: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });
    expect(service.error()).toContain('Username or password is incorrect');
    expect(service.loading()).toBe(false);

    service.clearFeedback();
    expect(service.error()).toBeNull();
    expect(service.message()).toBeNull();
  });

  it('retains the signed-in state when logout or password change fails', () => {
    finishSignedOutLookup();
    service.login('ada', 'correct-passphrase');
    httpMock.expectOne(`${authUrl}/login`).flush({ id: 3, username: 'ada' });

    service.changePassword('wrong', 'updated-passphrase');
    httpMock
      .expectOne(`${authUrl}/password`)
      .flush(
        { detail: 'Current password is incorrect' },
        { status: 401, statusText: 'Unauthorized' },
      );
    expect(service.user()?.username).toBe('ada');
    expect(service.error()).toContain('Check your current password');

    service.logout();
    httpMock
      .expectOne(`${authUrl}/logout`)
      .flush({ detail: 'Server error' }, { status: 500, statusText: 'Internal Server Error' });
    expect(service.user()?.username).toBe('ada');
    expect(service.error()).toContain('Could not log out');
  });

  it('ignores a delayed initial session lookup after a newer login', () => {
    const lookup = httpMock.expectOne(`${authUrl}/me`);
    service.login('bob', 'Password1!');
    httpMock.expectOne(`${authUrl}/login`).flush({ id: 2, username: 'bob' });
    lookup.flush({ id: 1, username: 'ada' });
    expect(service.user()?.username).toBe('bob');
  });

  it('invalidates the viewer session on repeated logins to the same account, not password changes', () => {
    httpMock.expectOne(`${authUrl}/me`).flush({ id: 1, username: 'ada' });
    const initialRevision = service.sessionRevision();
    service.login('ada', 'Password1!');
    httpMock.expectOne(`${authUrl}/login`).flush({ id: 1, username: 'ada' });
    expect(service.sessionRevision()).toBe(initialRevision + 1);
    service.changePassword('Password1!', 'Password2!');
    httpMock
      .expectOne(`${authUrl}/password`)
      .flush(null, { status: 204, statusText: 'No Content' });
    expect(service.sessionRevision()).toBe(initialRevision + 1);
  });

  it('distinguishes conflicts, validation and network errors without rendering backend markup', () => {
    finishSignedOutLookup();
    service.register('ada', 'Password1!');
    httpMock
      .expectOne(`${authUrl}/register`)
      .flush({ detail: '<script>unsafe()</script>' }, { status: 409, statusText: 'Conflict' });
    // A taken name is a field error shown on the username input, not a general error.
    expect(service.takenUsername()).toBe('ada');
    expect(service.error()).toBeNull();
    expect(service.loading()).toBe(false);
    service.register('ada', 'weak');
    httpMock
      .expectOne(`${authUrl}/register`)
      .flush(
        { detail: [{ loc: ['body', 'password'], msg: '<img onerror=unsafe()>' }] },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    expect(service.error()).toContain('8–128');
    expect(service.error()).not.toContain('<');
    service.login('ada', 'Password1!');
    httpMock.expectOne(`${authUrl}/login`).error(new ProgressEvent('error'));
    expect(service.error()).toContain('Could not reach');
    expect(service.error()).not.toContain('incorrect');
  });

  it('handles new-password validation and network failures separately from expired sessions', () => {
    httpMock.expectOne(`${authUrl}/me`).flush({ id: 1, username: 'ada' });
    service.changePassword('current', 'weak');
    httpMock
      .expectOne(`${authUrl}/password`)
      .flush(
        { detail: 'Invalid new password' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    expect(service.error()).toContain('New password must');
    expect(service.user()?.id).toBe(1);
    service.changePassword('current', 'Password1!');
    httpMock.expectOne(`${authUrl}/password`).error(new ProgressEvent('error'));
    expect(service.error()).toContain('try again later');
    service.changePassword('current', 'Password1!');
    httpMock
      .expectOne(`${authUrl}/password`)
      .flush({ detail: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
    expect(service.user()).toBeNull();
    expect(service.error()).toContain('session has expired');
  });

  it('ignores older concurrent mutation feedback without cancelling server mutations', () => {
    finishSignedOutLookup();
    service.login('ada', 'Password1!');
    const oldLogin = httpMock.expectOne(`${authUrl}/login`);
    service.register('bob', 'Password2!');
    httpMock.expectOne(`${authUrl}/register`).flush({ id: 2, username: 'bob' });
    expect(oldLogin.cancelled).toBe(false);
    oldLogin.flush({ detail: 'Rejected' }, { status: 401, statusText: 'Unauthorized' });
    expect(service.user()?.username).toBe('bob');
    expect(service.error()).toBeNull();
    service.logout();
    const logout = httpMock.expectOne(`${authUrl}/logout`);
    service.login('bob', 'Password2!');
    httpMock.expectOne(`${authUrl}/login`).flush({ id: 2, username: 'bob' });
    logout.flush(null);
    expect(service.user()?.username).toBe('bob');
    service.changePassword('Password2!', 'Password3!');
    const password = httpMock.expectOne(`${authUrl}/password`);
    service.login('ada', 'Password1!');
    httpMock.expectOne(`${authUrl}/login`).flush({ id: 1, username: 'ada' });
    password.flush({ detail: 'Expired' }, { status: 401, statusText: 'Unauthorized' });
    expect(service.user()?.username).toBe('ada');
  });
});
