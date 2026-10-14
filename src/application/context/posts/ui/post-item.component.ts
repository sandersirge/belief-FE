import { Component, input, output } from '@angular/core';
import type { Post } from '../domain/post.model';

/**
 * Renders a single post together with its upvote and downvote controls.
 *
 * Presentational only: it holds no state and performs no mutation. Votes are
 * emitted upwards as post ids and applied by {@link FeedCoordinator} via
 * `PostList`, which keeps all vote rules in one place.
 *
 * The buttons use `aria-pressed` rather than a colour change alone so that the
 * user's current vote is conveyed to assistive technology as well as visually.
 */
@Component({
  selector: 'app-post-item',
  styleUrl: './post-item.component.scss',
  templateUrl: './post-item.component.html',
})
export class PostItem {
  /** The post to render. Required — the component has nothing to show without it. */
  readonly post = input.required<Post>();

  /** Emits the post's id when the user activates the upvote button. */
  readonly upvote = output<number>();

  /** Emits the post's id when the user activates the downvote button. */
  readonly downvote = output<number>();

  /** Whether the current visitor is allowed to vote. */
  readonly canVote = input(false);

  /** Whether a vote or privacy update for this post is being saved. */
  readonly pending = input(false);

  /** Emits the requested privacy state for the post owner. */
  readonly privacyChanged = output<{ id: number; isPrivate: boolean }>();

  /**
   * Request the selected privacy value without letting the native control drift from the server.
   *
   * @param event - The native checkbox change event.
   */
  protected onPrivacyChange(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    const requested = event.target.checked;
    // A failed request leaves `isPrivate` unchanged, so the `[checked]` binding would never reset
    // the native box. Show the confirmed state until the server response updates the post.
    event.target.checked = this.post().isPrivate;
    this.privacyChanged.emit({ id: this.post().id, isPrivate: requested });
  }
}
