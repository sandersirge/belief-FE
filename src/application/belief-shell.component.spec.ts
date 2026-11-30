// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting; Sander Sirge's loading-screen and in-dialog feedback tests made with Claude
// (Anthropic). Reviewed and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { BeliefShell, SPLASH_MIN_DURATION_MS } from './belief-shell.component';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthActionsService } from './context/auth/state/auth-actions.service';
import { NotificationQueue } from './shared/ui/notifications/notification-queue.service';
import { environment } from '../environments/environment';
import { vi } from 'vitest';

describe('BeliefShell', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [BeliefShell],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the loading screen until the session is known and the minimum time has passed', () => {
    const fixture = TestBed.createComponent(BeliefShell);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const splash = () => root.querySelector('app-splash-screen');
    const content = root.querySelector<HTMLElement>('.app-content')!;
    expect(splash()?.textContent).toContain('Your beliefs, voted on.');
    expect(content.inert).toBe(true);
    expect(content.getAttribute('aria-busy')).toBe('true');
    http.expectOne(`${environment.apiBaseUrl}/auth/me`).flush({ id: 1, username: 'ada' });
    fixture.detectChanges();
    expect(splash()).not.toBeNull();
    vi.advanceTimersByTime(SPLASH_MIN_DURATION_MS);
    fixture.detectChanges();
    expect(splash()).toBeNull();
    expect(content.inert).toBe(false);
    expect(content.getAttribute('aria-busy')).toBe('false');
    expect(content.classList).toContain('revealed');
    http.verify();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(BeliefShell);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', () => {
    const fixture = TestBed.createComponent(BeliefShell);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('nav h1')?.textContent).toBe('Belief Reddit');
  });

  it('shows notices inside the open dialog and closes it on a successful action', () => {
    const fixture = TestBed.createComponent(BeliefShell);
    const http = TestBed.inject(HttpTestingController);
    const url = `${environment.apiBaseUrl}/auth`;
    http.expectOne(`${url}/me`).flush({ id: 1, username: 'ada' });
    vi.advanceTimersByTime(SPLASH_MIN_DURATION_MS);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.account-initial')?.textContent).toBe('A');
    expect(root.querySelector('.account-button')?.getAttribute('aria-label')).toBe(
      'Open Account: settings and sign out (signed in as ada)',
    );
    const dialog = root.querySelector('dialog')!;
    Object.defineProperty(dialog, 'showModal', { value: vi.fn() });
    Object.defineProperty(dialog, 'close', { value: vi.fn() });
    const open = root.querySelector<HTMLButtonElement>('.account-button')!;
    open.click();
    fixture.detectChanges();
    const queue = TestBed.inject(NotificationQueue);
    const owner = {};
    queue.replace(owner, ['Feed update failed.'], 'error', () => undefined);
    fixture.detectChanges();
    expect(root.querySelectorAll('app-notification-viewport')).toHaveLength(1);
    expect(root.querySelector('dialog app-notification-viewport')?.textContent).toContain(
      'Feed update failed.',
    );
    expect(root.querySelector('app-auth-panel')).not.toBeNull();
    TestBed.inject(AuthActionsService).logout();
    http.expectOne(`${url}/logout`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(root.querySelector('app-auth-panel')).toBeNull();
    expect(root.querySelector('.account-initial')).toBeNull();
    expect(root.querySelector('.account-button circle')).not.toBeNull();
    expect(root.querySelector('.account-button')?.getAttribute('aria-label')).toBe(
      'Open Account to sign in or create an account',
    );
    expect(root.querySelector('dialog app-notification-viewport')).toBeNull();
    expect(root.querySelector('app-notification-viewport')?.textContent).toContain(
      'You are logged out.',
    );
    expect(root.querySelector('app-notification-viewport')?.textContent).toContain(
      'Feed update failed.',
    );
    expect(root.querySelectorAll('.notification-icon')).toHaveLength(2);
    http.verify();
  });
});
