import { Component, inject } from '@angular/core';
import { PostsStateService } from '../state/posts-state.service';
import { PostItem } from './post-item';
import { PostForm } from './post-form';
import { ErrorToast } from '../../../shared/ui/error-toast/error-toast';

/**
 * Routed container for the posts feature.
 *
 * Composes the post creation form with the list of existing posts, and wires
 * the vote events emitted by each {@link PostItem} to {@link PostsStateService}.
 * It holds no state of its own — the service is the single source of truth, so
 * the template re-renders automatically when the posts signal changes.
 */
@Component({
  selector: 'app-post-list',
  imports: [PostItem, PostForm, ErrorToast],
  styleUrl: './post-list.scss',
  templateUrl: './post-list.html',
})
export class PostList {
  /** Source of truth for the posts shown and the target for vote actions. */
  protected readonly postsState = inject(PostsStateService);
}
