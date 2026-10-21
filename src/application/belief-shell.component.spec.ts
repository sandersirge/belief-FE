// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { BeliefShell } from './belief-shell.component';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthActionsService } from './context/auth/state/auth-actions.service';
import { NotificationQueue } from './shared/ui/notifications/notification-queue.service';
import { environment } from '../environments/environment';
import { vi } from 'vitest';

describe('BeliefShell', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BeliefShell],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(BeliefShell);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(BeliefShell);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toBe('Belief Reddit');
  });

  it('closes on action outcomes, keeps feedback outside the dialog, and defers notices while open', () => {
    const fixture = TestBed.createComponent(BeliefShell);
    const http = TestBed.inject(HttpTestingController);
    const url = `${environment.apiBaseUrl}/auth`;
    http.expectOne(`${url}/me`).flush({ id: 1, username: 'ada' });
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.signed-in-tick')).not.toBeNull();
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
    expect(root.querySelector('app-notification-viewport')).toBeNull();
    expect(root.querySelector('app-auth-panel')).not.toBeNull();
    TestBed.inject(AuthActionsService).logout();
    http.expectOne(`${url}/logout`).flush(null, { status: 204, statusText: 'No Content' });
    fixture.detectChanges();
    expect(root.querySelector('app-auth-panel')).toBeNull();
    expect(root.querySelector('.signed-in-tick')).toBeNull();
    expect(root.querySelector('.account-button circle')).not.toBeNull();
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
