// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';
import type { AuthUser } from '../domain/auth-user.model';

/** Synchronous session state, independent of HTTP action and form lifecycles. */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly userState = signal<AuthUser | null>(null);
  private readonly readyState = signal(false);
  private readonly revisionState = signal(0);
  private readonly confirmedState = signal(false);
  private readonly changes = new Subject<void>();
  /** Current authenticated viewer. */
  readonly user = this.userState.asReadonly();
  /** Initial session restoration or an overriding action has completed. */
  readonly ready = this.readyState.asReadonly();
  /** Advances even when the same account signs in again. */
  readonly revision = this.revisionState.asReadonly();
  /** Synchronous privacy invalidation for feed and transport consumers. */
  readonly sessionChanges = this.changes.asObservable();
  /** Signed-out state was positively confirmed, rather than inferred from a network failure. */
  readonly confirmedSignedOut = this.confirmedState.asReadonly();

  /** Publish a confirmed session and invalidate all old-viewer work synchronously. */
  setSession(user: AuthUser | null, confirmed = true): void {
    this.userState.set(user);
    this.confirmedState.set(confirmed && user === null);
    this.readyState.set(true);
    this.revisionState.update((revision) => revision + 1);
    this.changes.next();
  }

  /** Finish restoration or an overriding failure without changing the viewer. */
  markReady(): void {
    this.readyState.set(true);
  }
}
