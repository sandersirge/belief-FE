// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import type { AuthUser } from '../../../context/auth/domain/auth-user.model';
import { AuthActionsService } from '../../../context/auth/state/auth-actions.service';
import { NotificationQueue } from './notification-queue.service';
import { SignedOutNotice } from './signed-out-notice.component';

describe('signed-out feed notice', () => {
  it('waits for confirmation, persists dismissal, reappears only on eligible transition or entry', () => {
    const auth = {
      ready: signal(false),
      user: signal<AuthUser | null>(null),
      sessionRevision: signal(0),
      confirmedSignedOut: signal(false),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: AuthActionsService, useValue: auth }],
    });
    const fixture = TestBed.createComponent(SignedOutNotice);
    const queue = TestBed.inject(NotificationQueue);
    fixture.detectChanges();
    expect(queue.messages()).toEqual([]);
    auth.ready.set(true);
    fixture.detectChanges();
    expect(queue.messages()).toEqual([]);
    auth.confirmedSignedOut.set(true);
    fixture.detectChanges();
    expect(queue.messages()).toHaveLength(1);
    queue.dismiss(queue.messages()[0].id);
    fixture.detectChanges();
    expect(queue.messages()).toEqual([]);
    auth.ready.set(false);
    fixture.detectChanges();
    auth.ready.set(true);
    fixture.detectChanges();
    expect(queue.messages()).toEqual([]);
    auth.user.set({ id: 7, username: 'ada' });
    auth.sessionRevision.update((revision) => revision + 1);
    fixture.detectChanges();
    expect(queue.messages()).toEqual([]);
    auth.user.set(null);
    auth.sessionRevision.update((revision) => revision + 1);
    fixture.detectChanges();
    expect(queue.messages()).toHaveLength(1);
    fixture.destroy();
    expect(queue.messages()).toEqual([]);
    const reentry = TestBed.createComponent(SignedOutNotice);
    reentry.detectChanges();
    expect(queue.messages()).toHaveLength(1);
  });
});
