/** Ordering captured when a snapshot or mutation starts. */
export interface FeedRequestToken {
  /** Viewer epoch; invalidated synchronously on session changes or unmount. */
  session: number;
  /** Snapshot generation at request start. */
  generation: number;
  /** Latest event revision at request start. */
  revision: number;
  /** Per-post revision when a mutation targets an existing item. */
  postRevision: number | undefined;
}
