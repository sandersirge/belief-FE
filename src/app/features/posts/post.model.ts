/**
 * Which way the current user has voted on a post, or `null` when they have not
 * voted on it at all.
 */
export type VoteDirection = 'up' | 'down';

/**
 * A single post as the frontend models it.
 *
 * This shape is intentionally close to the backend's post payload (see
 * `docs/design.md`), with two frontend-only additions: `createdAt`, used for
 * ordering while posts are held client-side, and `userVote`, which tracks this
 * browser's own vote so the UI can render a pressed state and support undo.
 */
export interface Post {
  /** Unique identifier. Generated client-side today; will come from the backend once the API is wired up. */
  id: string;
  /** The post's body text, exactly as the author typed it. */
  content: string;
  /** Display name of the author, or `'anonymous'` when none was supplied. */
  author: string;
  /** Number of upvotes the post has received. */
  upvotes: number;
  /** Number of downvotes the post has received. */
  downvotes: number;
  /** When the post was created, used to show newest posts first. */
  createdAt: Date;
  /** This browser's vote on the post, or `null` if it has not voted. */
  userVote: VoteDirection | null;
}
