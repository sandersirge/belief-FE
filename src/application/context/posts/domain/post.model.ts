/**
 * Which way the current user has voted on a post, or `null` when they have not
 * voted on it at all.
 */
export type VoteDirection = 'up' | 'down';

/**
 * A single post as the frontend models it.
 *
 * This shape matches the backend's post payload exactly (see
 * `docs/design.md`), with one frontend-only addition: `userVote`, a
 * purely cosmetic, client-side record of this browser's own vote so the UI
 * can render a pressed state. The backend has no per-user vote tracking (no
 * auth yet), so `userVote` is never sent back to it and does not support
 * "undo by clicking again" — each click always registers one vote.
 */
export interface Post {
  /** Unique identifier, assigned by the backend. */
  id: number;
  /** The post's title, exactly as the author typed it. */
  title: string;
  /** The post's body text, exactly as the author typed it. */
  content: string;
  /** URL of the post's attached image, or `null` if none was uploaded. */
  imageUrl: string | null;
  /** Display name of the author, or `'anonymous'` when none was supplied. */
  author: string;
  /** Number of upvotes the post has received. */
  upvotes: number;
  /** Number of downvotes the post has received. */
  downvotes: number;
  /** This browser's vote on the post, or `null` if it has not voted. */
  userVote: VoteDirection | null;
}
