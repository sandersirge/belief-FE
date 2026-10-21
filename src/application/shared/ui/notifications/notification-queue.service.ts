// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { Injectable, signal } from '@angular/core';
import type { Notification } from './notification.model';
import type { NotificationKind } from './notification-kind.model';

/** A single lifecycle-owned queue, shared by feed, form and account feedback. */
@Injectable({ providedIn: 'root' })
export class NotificationQueue {
  private readonly entries = signal<readonly Notification[]>([]);
  private nextId = 0;
  /** Ordered messages rendered by exactly one viewport. */
  readonly messages = this.entries.asReadonly();

  /** Replace one owner's messages without disturbing other owners or stable identities. */
  replace(
    owner: object,
    texts: readonly string[],
    kind: NotificationKind,
    dismiss: (index: number) => void,
  ): void {
    const existing = this.entries().filter((entry) => entry.owner === owner);
    const replacements = texts.map((text, index) => ({
      id:
        existing.find((entry) => entry.text === text && entry.index === index)?.id ?? ++this.nextId,
      owner,
      text,
      kind,
      index,
      dismiss,
    }));
    this.entries.update((entries) => [
      ...entries.filter((entry) => entry.owner !== owner),
      ...replacements,
    ]);
  }

  /** Remove a dismissed message and update its originating state. */
  dismiss(id: number): void {
    const entry = this.entries().find((message) => message.id === id);
    if (!entry) return;
    this.entries.update((entries) => entries.filter((message) => message.id !== id));
    entry.dismiss(entry.index);
  }

  /** Remove all messages belonging to a component leaving the page. */
  clear(owner: object): void {
    this.entries.update((entries) => entries.filter((entry) => entry.owner !== owner));
  }
}
