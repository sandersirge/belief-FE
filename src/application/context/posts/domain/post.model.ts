// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila and Ralf Andreas Vendel
// made with GitHub Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import type { VoteDirection } from './vote-direction.model';

/**
 * A single post as the frontend models it.
 *
 * This shape matches the backend's post payload (see `docs/design.md`),
 * including `userVote`: the backend derives this from the authenticated
 * account's session and returns it on every post so the UI can render a
 * pressed state. Voting is one vote per account and post; clicking the same
 * direction removes it and clicking the opposite direction switches it.
 * Ownership and visibility must be enforced by the backend.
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
  /** True when the authenticated account owns this post. */
  isOwner: boolean;
  /** Whether this post is visible only to its owner. */
  isPrivate: boolean;
  /** Whether the post's displayed author is anonymous. */
  isAnonymous: boolean;
}
