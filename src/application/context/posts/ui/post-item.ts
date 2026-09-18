import { Component, input, output } from '@angular/core';
import type { Post } from '../domain/post.model';

/**
 * Renders a single post together with its upvote and downvote controls.
 *
 * Presentational only: it holds no state and performs no mutation. Votes are
 * emitted upwards as post ids and applied by {@link PostsStateService} via
 * `PostList`, which keeps all vote rules in one place.
 *
 * The buttons use `aria-pressed` rather than a colour change alone so that the
 * user's current vote is conveyed to assistive technology as well as visually.
 */
@Component({
  selector: 'app-post-item',
  styleUrl: './post-item.scss',
  templateUrl: './post-item.html',
})
export class PostItem {
  /** The post to render. Required — the component has nothing to show without it. */
  readonly post = input.required<Post>();

  /** Emits the post's id when the user activates the upvote button. */
  readonly upvote = output<number>();

  /** Emits the post's id when the user activates the downvote button. */
  readonly downvote = output<number>();
}
