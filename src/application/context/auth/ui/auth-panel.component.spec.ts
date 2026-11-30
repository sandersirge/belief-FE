// AI assistance: developed by the team: Sander Sirge's changes made with Claude (Anthropic) and
// those by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6) assisting, then reviewed
// and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthPanel } from './auth-panel.component';
import { environment } from '../../../../environments/environment';
import { AuthActionsService } from '../state/auth-actions.service';

describe('AuthPanel', () => {
  let httpMock: HttpTestingController;
  const authUrl = `${environment.apiBaseUrl}/auth`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => httpMock.verify());

  it('renders a script-like username as text', () => {
    const fixture = TestBed.createComponent(AuthPanel);
    httpMock = TestBed.inject(HttpTestingController);
    const payload = '<script>alert(1)</script><img src=x onerror=alert(1)>';
    httpMock.expectOne(`${authUrl}/me`).flush({ id: 9, username: payload });
    fixture.detectChanges();

    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('script, img')).toBeNull();
    expect(
      Array.from(root.querySelectorAll('*')).some((element) =>
        Array.from(element.attributes).some((attribute) => attribute.name.startsWith('on')),
      ),
    ).toBe(false);
    expect(root.querySelector('.account-row strong')?.textContent).toBe(payload);
  });

  it('validates new passwords, registers, and changes the password with the current password', () => {
    const fixture = TestBed.createComponent(AuthPanel);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock
      .expectOne(`${authUrl}/me`)
      .flush({ detail: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.auth-actions button:nth-of-type(2)').click();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('#auth-username').value = 'ada';
    fixture.nativeElement.querySelector('#auth-username').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('#auth-password').value = 'short';
    fixture.nativeElement.querySelector('#auth-password').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain(
      'Password does not meet the requirements above.',
    );
    httpMock.expectNone(`${authUrl}/register`);

    fixture.nativeElement.querySelector('#auth-password').value = 'Strong-passphrase1';
    fixture.nativeElement.querySelector('#auth-password').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    const registration = httpMock.expectOne(`${authUrl}/register`);
    expect(registration.request.body).toEqual({
      username: 'ada',
      password: 'Strong-passphrase1', // gitleaks:allow (fake test password)
    });
    registration.flush({ id: 9, username: 'ada' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Signed in as');

    const root: HTMLElement = fixture.nativeElement;
    const changeButton = root.querySelector<HTMLButtonElement>('.account-row button');
    expect(changeButton).not.toBeNull();
    changeButton?.click();
    fixture.detectChanges();
    expect(root.textContent).not.toContain('Log out');
    const actions = Array.from(root.querySelectorAll('.form-actions button'));
    expect(actions.map((button) => button.textContent?.trim())).toEqual([
      'Cancel password change',
      'Change password',
    ]);
    expect(actions[0].classList).toContain('danger');
    expect(root.querySelector('label[for="new-password"]')?.classList).toContain('required');
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('New password is required.');
    fixture.nativeElement.querySelector('#current-password').value = 'Strong-passphrase1';
    fixture.nativeElement.querySelector('#current-password').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('#new-password').value = 'Strong-passphrase1';
    fixture.nativeElement.querySelector('#new-password').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('must differ from the current password');

    fixture.nativeElement.querySelector('#new-password').value = 'New-passphrase2';
    fixture.nativeElement.querySelector('#new-password').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    const passwordRequest = httpMock.expectOne(`${authUrl}/password`);
    expect(passwordRequest.request.body).toEqual({
      current_password: 'Strong-passphrase1', // gitleaks:allow (fake test password)
      new_password: 'New-passphrase2', // gitleaks:allow (fake test password)
    });
    passwordRequest.flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(TestBed.inject(AuthActionsService).message()).toBe('Your password has been changed.');

    root.querySelector<HTMLButtonElement>('.form-actions button.danger')?.click();
    fixture.detectChanges();
    expect(root.textContent).toContain('Log out');
    expect(root.querySelector('.account-row button.danger')?.textContent).toContain('Log out');
    const logoutButton = root.querySelector<HTMLButtonElement>('.account-row button:last-of-type');
    logoutButton?.click();
    httpMock.expectOne(`${authUrl}/logout`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Register');
  });

  it('shows required-field errors and reports a rejected login', () => {
    const fixture = TestBed.createComponent(AuthPanel);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock
      .expectOne(`${authUrl}/me`)
      .flush({ detail: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Username is required.');
    expect(fixture.nativeElement.textContent).toContain('Password is required.');

    fixture.nativeElement.querySelector('#auth-username').value = 'ada';
    fixture.nativeElement.querySelector('#auth-username').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('#auth-password').value = 'invalid';
    fixture.nativeElement.querySelector('#auth-password').dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    httpMock
      .expectOne(`${authUrl}/login`)
      .flush({ detail: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    expect(TestBed.inject(AuthActionsService).error()).toBe('Username or password is incorrect.');
  });

  it('enforces registration policy and removes it when switching back to login', () => {
    const fixture = TestBed.createComponent(AuthPanel);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock
      .expectOne(`${authUrl}/me`)
      .flush({ detail: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.auth-actions button:nth-of-type(2)').click();
    fixture.detectChanges();
    const setCredentials = (username: string, password: string): void => {
      for (const [id, value] of [
        ['auth-username', username],
        ['auth-password', password],
      ]) {
        const input = fixture.nativeElement.querySelector(`#${id}`);
        input.value = value;
        input.dispatchEvent(new Event('input'));
      }
      fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    };
    for (const username of ['ab', 'a'.repeat(33), 'ada-name', 'ädä']) {
      setCredentials(username, 'Strong1!');
      httpMock.expectNone(`${authUrl}/register`);
    }
    for (const password of [
      'short1!',
      'LOWERCASE1!',
      'uppercase1!',
      'NoDigits!!',
      'NoSymbol12',
      `Aa1!${'x'.repeat(125)}`,
    ]) {
      setCredentials('ada', password);
      httpMock.expectNone(`${authUrl}/register`);
    }
    setCredentials('ada_123', `Aa1!${'x'.repeat(124)}`);
    httpMock
      .expectOne(`${authUrl}/register`)
      .flush({ detail: 'Conflict' }, { status: 409, statusText: 'Conflict' });
    setCredentials('a'.repeat(32), `Aa1!${'😀'.repeat(124)}`);
    httpMock
      .expectOne(`${authUrl}/register`)
      .flush({ detail: 'Conflict' }, { status: 409, statusText: 'Conflict' });
    fixture.nativeElement.querySelector('.auth-actions button:first-of-type').click();
    fixture.detectChanges();
    setCredentials('x', 'short');
    httpMock
      .expectOne(`${authUrl}/login`)
      .flush({ detail: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });
  });

  it('shows a taken username next to its field until the name is edited', () => {
    const fixture = TestBed.createComponent(AuthPanel);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock
      .expectOne(`${authUrl}/me`)
      .flush({ detail: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.auth-actions button:nth-of-type(2)').click();
    fixture.detectChanges();
    const username: HTMLInputElement = fixture.nativeElement.querySelector('#auth-username');
    const password: HTMLInputElement = fixture.nativeElement.querySelector('#auth-password');
    username.value = 'ada_123';
    username.dispatchEvent(new Event('input'));
    password.value = 'Strong1!pass';
    password.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    httpMock
      .expectOne(`${authUrl}/register`)
      .flush({ detail: 'Conflict' }, { status: 409, statusText: 'Conflict' });
    fixture.detectChanges();

    const error: HTMLElement = fixture.nativeElement.querySelector('#username-taken');
    expect(error.textContent).toContain('already taken');
    expect(error.getAttribute('role')).toBe('alert');
    expect(username.getAttribute('aria-invalid')).toBe('true');
    expect(username.getAttribute('aria-describedby')).toContain('username-taken');

    username.value = 'ada_124';
    username.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#username-taken')).toBeNull();
    expect(username.getAttribute('aria-invalid')).toBeNull();
  });

  it('applies the same password policy to replacement passwords, not current passwords', () => {
    const fixture = TestBed.createComponent(AuthPanel);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(`${authUrl}/me`).flush({ id: 1, username: 'ada' });
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.account-row button').click();
    fixture.detectChanges();
    const current = fixture.nativeElement.querySelector('#current-password');
    current.value = 'legacy';
    current.dispatchEvent(new Event('input'));
    const replacement = fixture.nativeElement.querySelector('#new-password');
    for (const password of [
      'short1!',
      'lowercase1!',
      'UPPERCASE1!',
      'NoDigits!!',
      'NoSymbol12',
      `Aa1!${'x'.repeat(125)}`,
    ]) {
      replacement.value = password;
      replacement.dispatchEvent(new Event('input'));
      fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
      httpMock.expectNone(`${authUrl}/password`);
    }
    replacement.value = 'Strong1!';
    replacement.dispatchEvent(new Event('input'));
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    const request = httpMock.expectOne(`${authUrl}/password`);
    expect(request.request.body.current_password).toBe('legacy');
    request.flush(null, { status: 204, statusText: 'No Content' });
  });
});
