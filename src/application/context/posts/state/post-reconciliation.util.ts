// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. Paged placement of unknown posts added by Sander
// Sirge with Claude Code (Claude Opus 5.5, Dec 2026). See README.md#ai-usage.
//
import type { PostDto } from '../data-access/post.dto';
import type { Post } from '../domain/post.model';
import type { PostRealtimeEvent } from '../realtime/post-realtime-event.model';
import { environment } from '../../../../environments/environment';

/** Convert an authorized payload to UI state, resolving development upload URLs. */
export function toPost(dto: PostDto): Post {
  const imageUrl =
    dto.image_url?.startsWith('/uploads/') && !environment.production
      ? `${environment.apiBaseUrl}${dto.image_url}`
      : dto.image_url;
  return {
    ...dto,
    imageUrl,
    userVote: dto.user_vote,
    isOwner: dto.is_owner,
    isPrivate: dto.is_private,
    isAnonymous: dto.is_anonymous,
  };
}

/**
 * Reconcile one authorized event without mutating the previous feed or order.
 *
 * A post the feed does not hold yet is placed by id, highest first. This is the same key the
 * backend orders and pages `GET /posts` by, so a live post lands exactly where a reload would put
 * it: a new post goes to the top, a post that became visible goes to where it was written. When older pages are not loaded yet
 * (`hasOlder`) and the post belongs below the last loaded one, it is left for "load more".
 */
export function reconcilePostEvent(
  posts: Post[],
  event: PostRealtimeEvent,
  hasOlder = false,
): Post[] {
  if (event.type === 'post.removed') return posts.filter((post) => post.id !== event.post_id);
  const updated = toPost(event.post);
  if (updated.isPrivate && !updated.isOwner) return posts.filter((post) => post.id !== updated.id);
  if (posts.some((post) => post.id === updated.id)) {
    return posts.map((post) => (post.id === updated.id ? updated : post));
  }
  const index = posts.findIndex((post) => post.id < updated.id);
  if (index === -1) return hasOlder ? posts : [...posts, updated];
  return [...posts.slice(0, index), updated, ...posts.slice(index)];
}
