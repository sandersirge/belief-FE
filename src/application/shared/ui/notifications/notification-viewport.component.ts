// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting; Sander Sirge's slide animations made with Claude (Anthropic). Reviewed and tested by
// the team. See README.md#ai-usage.
//
import { Component, inject } from '@angular/core';
import { NotificationQueue } from './notification-queue.service';

/** Equal-width alert/status messages fixed to the viewport's bottom-right corner. */
@Component({
  selector: 'app-notification-viewport',
  template: `
    <section class="notification-stack" aria-label="Notifications">
      @for (message of queue.messages(); track message.id) {
        <div
          class="notification"
          animate.enter="notification-enter"
          animate.leave="notification-leave"
          [class.info]="message.kind === 'info'"
          [attr.role]="message.kind === 'error' ? 'alert' : 'status'"
        >
          <svg class="notification-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="12" r="10" />
            @if (message.kind === 'info') {
              <path d="M12 11v6" />
              <circle class="icon-dot" cx="12" cy="7" r="1" />
            } @else {
              <path d="M12 6v7" />
              <circle class="icon-dot" cx="12" cy="17" r="1" />
            }
          </svg>
          <p>{{ message.text }}</p>
          <button
            type="button"
            (click)="queue.dismiss(message.id)"
            [attr.aria-label]="'Dismiss notification: ' + message.text"
          >
            Dismiss
          </button>
        </div>
      }
    </section>
  `,
  styleUrl: './notification-viewport.component.scss',
})
export class NotificationViewport {
  /** Shared queue; no second stack owns or duplicates messages. */
  protected readonly queue = inject(NotificationQueue);
}
