// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import type { NotificationKind } from '../../../shared/ui/notifications/notification-kind.model';

/** Feedback from a completed, current-generation account mutation, excluding session restoration. */
export interface AuthActionResult {
  /** Severity of the account outcome. */
  readonly kind: NotificationKind;
  /** Safe user-facing outcome text. */
  readonly message: string;
}
