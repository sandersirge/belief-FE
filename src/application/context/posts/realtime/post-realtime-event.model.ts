// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import type { PostDto } from '../data-access/post.dto';

/** Authorized server event changing the visible feed. */
export type PostRealtimeEvent =
  | { type: 'post.created' | 'post.updated'; post: PostDto }
  | { type: 'post.removed'; post_id: number };
