// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila and Ralf Andreas Vendel
// made with GitHub Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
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
   * Request a privacy value from the Public/Private segmented control.
   *
   * The pressed segment is bound to the confirmed `isPrivate`, so it only moves once the server
   * response updates the post; a failed request leaves the previous segment pressed.
   *
   * @param isPrivate - The visibility the owner selected.
   */
  protected requestPrivacy(isPrivate: boolean): void {
    if (isPrivate === this.post().isPrivate) return;
    this.privacyChanged.emit({ id: this.post().id, isPrivate });
  }
}
