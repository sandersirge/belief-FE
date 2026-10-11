import type { PostDto } from '../data-access/post.dto';

/** Authorized server event changing the visible feed. */
export type PostRealtimeEvent =
  | { type: 'post.created' | 'post.updated'; post: PostDto }
  | { type: 'post.removed'; post_id: number };
