/**
 * Which way the current user has voted on a post, or `null` when they have not
 * voted on it at all.
 */
export type VoteDirection = 'up' | 'down';

/**
 * A single post as the frontend models it.
 *
 * This shape matches the backend's post payload (see `docs/design.md`),
 * including `userVote`: the backend derives this from an HTTP-only
 * `voter_id` cookie (set automatically on the first posts request) and
 * returns it on every post so the UI can render a pressed state. Voting is a
 * per-voter toggle on the backend — clicking the same direction again undoes
 * it, and clicking the opposite direction switches it — not "one vote per
 * click"; see `docs/design.md#api-endpoints` in the backend repo.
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
