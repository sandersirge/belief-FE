// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { Component, computed, DestroyRef, inject } from '@angular/core';
import { FeedIntro } from './feed-intro.component';
import { FeedTitle } from './feed-title.component';
import { FeedCoordinator } from '../state/feed-coordinator.service';
import { PostItem } from './post-item.component';
import { PostForm } from './post-form.component';
import { ErrorToast } from '../../../shared/ui/error-toast/error-toast.component';
import { AuthActionsService } from '../../auth/state/auth-actions.service';
import { SignedOutNotice } from '../../../shared/ui/notifications/signed-out-notice.component';

/** Heading typed over the first parallax scene. */
const INTRO_HEADING = "What's on your mind?";

/**
 * Routed container for the posts feature.
 *
 * Composes the post creation form with the list of existing posts, and wires
 * the vote events emitted by each {@link PostItem} to {@link FeedCoordinator}.
 * It holds no state of its own — the service is the single source of truth, so
 * the template re-renders automatically when the posts signal changes.
 */
@Component({
  selector: 'app-post-list',
  imports: [FeedIntro, FeedTitle, PostItem, PostForm, ErrorToast, SignedOutNotice],
  styleUrl: './post-list.component.scss',
  templateUrl: './post-list.component.html',
})
export class PostList {
  /** Source of truth for the posts shown and the target for vote actions. */
  protected readonly postsState = inject(FeedCoordinator);
  /** Current account, used to gate vote and privacy controls. */
  protected readonly auth = inject(AuthActionsService);
  /** Text shown over the first parallax scene; visitors also get the sign-in hint. */
  protected readonly introRows = computed(() =>
    this.auth.user()
      ? [INTRO_HEADING, 'Scroll down to share & explore further']
      : [
          INTRO_HEADING,
          'Open Account in the navigation bar to log in or register and create a post.',
          'Scroll down to explore further',
        ],
  );

  /** Subscribe to authorized live updates and stop the socket when the feed closes. */
  constructor() {
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(this.postsState.mount());
  }
}
