import { Component, inject } from '@angular/core';
import { PostsService } from './posts.service';
import { PostItem } from './post-item';
import { NewPostForm } from './new-post-form';

/**
 * Routed container for the posts feature.
 *
 * Composes the post creation form with the list of existing posts, and wires
 * the vote events emitted by each {@link PostItem} to {@link PostsService}.
 * It holds no state of its own — the service is the single source of truth, so
 * the template re-renders automatically when the posts signal changes.
 */
@Component({
  selector: 'app-post-list',
  imports: [PostItem, NewPostForm],
  templateUrl: './post-list.html',
})
export class PostList {
  /** Source of truth for the posts shown and the target for vote actions. */
  protected readonly postsService = inject(PostsService);
}
