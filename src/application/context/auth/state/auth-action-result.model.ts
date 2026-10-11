import type { NotificationKind } from '../../../shared/ui/notifications/notification-kind.model';

/** Feedback from a completed, current-generation account mutation, excluding session restoration. */
export interface AuthActionResult {
  /** Severity of the account outcome. */
  readonly kind: NotificationKind;
  /** Safe user-facing outcome text. */
  readonly message: string;
}
