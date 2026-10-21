// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import type { NotificationKind } from './notification-kind.model';

/** One explicitly dismissable notification in the shared queue. */
export interface Notification {
  /** Unique queue identity, independent of rendered height. */
  id: number;
  /** Route/component lifecycle owner. */
  owner: object;
  /** Safe public message. */
  text: string;
  /** Alert or polite informational status. */
  kind: NotificationKind;
  /** Source message index used for dismissal. */
  index: number;
  /** Notify the source to clear its corresponding message. */
  dismiss: (index: number) => void;
}
