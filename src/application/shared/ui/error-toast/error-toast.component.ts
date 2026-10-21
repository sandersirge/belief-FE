// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { Component, DestroyRef, effect, inject, input, output, untracked } from '@angular/core';
import { NotificationQueue } from '../notifications/notification-queue.service';
import type { NotificationKind } from '../notifications/notification-kind.model';

/** Lifecycle adapter publishing component feedback to the one shared notification viewport. */
@Component({ selector: 'app-error-toast', template: '' })
export class ErrorToast {
  private readonly queue = inject(NotificationQueue);
  /** Source messages, including all simultaneous validation failures. */
  readonly messages = input<readonly string[]>([]);
  /** Accessible severity; error feedback is the default. */
  readonly kind = input<NotificationKind>('error');
  /** Source index of a dismissed queue entry. */
  readonly dismissed = output<number>();

  /** Own message registration and remove it when the source leaves the page. */
  constructor() {
    effect(() => {
      const messages = this.messages();
      const kind = this.kind();
      untracked(() =>
        this.queue.replace(this, messages, kind, (index) => this.dismissed.emit(index)),
      );
    });
    inject(DestroyRef).onDestroy(() => this.queue.clear(this));
  }
}
