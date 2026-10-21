// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { Component, DestroyRef, effect, inject, untracked } from '@angular/core';
import { AuthActionsService } from '../../../context/auth/state/auth-actions.service';
import { NotificationQueue } from './notification-queue.service';

/** One dismissable informational notice per confirmed signed-out feed entry/session transition. */
@Component({ selector: 'app-signed-out-notice', template: '' })
export class SignedOutNotice {
  private readonly auth = inject(AuthActionsService);
  private readonly queue = inject(NotificationQueue);
  private lastRevision = -1;

  /** Loading/render/reconnect changes cannot re-enqueue a dismissed notice. */
  constructor() {
    effect(() => {
      if (!this.auth.ready()) return;
      const revision = this.auth.sessionRevision();
      if (this.auth.user() || !this.auth.confirmedSignedOut()) {
        untracked(() => this.queue.clear(this));
        return;
      }
      if (revision === this.lastRevision) return;
      this.lastRevision = revision;
      untracked(() =>
        this.queue.replace(
          this,
          ['Log in to vote. Each account can vote once per post and change or remove its vote.'],
          'info',
          () => undefined,
        ),
      );
    });
    inject(DestroyRef).onDestroy(() => this.queue.clear(this));
  }
}
