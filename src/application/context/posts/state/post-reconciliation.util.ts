// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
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

/** Reconcile one authorized event without mutating the previous feed or order. */
export function reconcilePostEvent(posts: Post[], event: PostRealtimeEvent): Post[] {
  if (event.type === 'post.removed') return posts.filter((post) => post.id !== event.post_id);
  const updated = toPost(event.post);
  if (updated.isPrivate && !updated.isOwner) return posts.filter((post) => post.id !== updated.id);
  return posts.some((post) => post.id === updated.id)
    ? posts.map((post) => (post.id === updated.id ? updated : post))
    : [updated, ...posts];
}
