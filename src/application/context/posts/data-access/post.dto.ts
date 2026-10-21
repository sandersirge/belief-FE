// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import type { VoteDirection } from '../domain/vote-direction.model';

/** Authorized post representation returned by the HTTP and realtime transports. */
export interface PostDto {
  /** Server-assigned identifier. */
  id: number;
  /** Post heading. */
  title: string;
  /** Post body. */
  content: string;
  /** Public display name. */
  author: string;
  /** Upvote count. */
  upvotes: number;
  /** Downvote count. */
  downvotes: number;
  /** Optional uploaded image URL. */
  image_url: string | null;
  /** Current viewer's recorded vote. */
  user_vote: VoteDirection | null;
  /** Owner-only visibility. */
  is_private: boolean;
  /** Anonymous display preference. */
  is_anonymous: boolean;
  /** Whether the authorized viewer owns the post. */
  is_owner: boolean;
}
