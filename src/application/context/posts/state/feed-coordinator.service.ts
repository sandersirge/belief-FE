// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting; paging added by Sander Sirge with Claude Code (Claude
// Opus 5.5, Dec 2026). See README.md#ai-usage.
//
import { DestroyRef, Injectable, Injector, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { PostsDataAccessService } from '../data-access/posts-data-access.service';
import type { VoteDirection } from '../domain/vote-direction.model';
import type { PostRealtimeEvent } from '../realtime/post-realtime-event.model';
import { PostsRealtimeService } from '../realtime/posts-realtime.service';
import { AuthActionsService } from '../../auth/state/auth-actions.service';
import { FeedStore } from './feed-store.service';

/** The backend's default page size; a first page of this size needs no `limit` parameter. */
export const FEED_PAGE_SIZE = 20;
/** The backend's largest page. */
const MAX_FEED_PAGE_SIZE = 100;

/** Coordinates HTTP, session invalidation and route-owned realtime subscriptions. */
@Injectable({ providedIn: 'root' })
export class FeedCoordinator {
  private readonly dataAccess = inject(PostsDataAccessService);
  private readonly auth = inject(AuthActionsService);
  private readonly store = inject(FeedStore);
  private readonly realtime = inject(PostsRealtimeService);
  private readonly injector = inject(Injector);
  private snapshotRequest?: Subscription;
  private moreRequest?: Subscription;
  private mounted = false;
  private active = true;
  /** Authorized feed state. */
  readonly posts = this.store.posts;
  /** Snapshot or create activity. */
  readonly loading = this.store.loading;
  /** Latest request error. */
  readonly error = this.store.error;
  /** Creation activity. */
  readonly creating = this.store.creating;
  /** Successful creation acknowledgement. */
  readonly lastCreatedId = this.store.lastCreatedId;
  /** Busy post actions. */
  readonly pendingPostIds = this.store.pendingPostIds;
  /** Whether older posts remain to be loaded. */
  readonly hasMore = this.store.hasMore;
  /** Older-page activity. */
  readonly loadingMore = this.store.loadingMore;

  /** Invalidate private data synchronously before any replacement-viewer work. */
  constructor() {
    this.auth.sessionChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.mounted) this.realtime.stop();
      this.store.reset();
      if (this.active) this.refresh();
    });
    if (this.auth.ready()) this.refresh();
    inject(DestroyRef).onDestroy(() => {
      this.snapshotRequest?.unsubscribe();
      this.moreRequest?.unsubscribe();
      this.store.reset();
      if (this.mounted) this.realtime.stop();
    });
  }

  /** Attach exactly one route's transport lifecycle; return its complete cleanup. */
  mount(): () => void {
    if (this.mounted) return () => undefined;
    if (!this.active) {
      this.active = true;
      this.refresh();
    }
    this.mounted = true;
    const subscriptions = new Subscription();
    subscriptions.add(this.realtime.events.subscribe((event) => this.applyRealtime(event)));
    subscriptions.add(this.realtime.connected.subscribe(() => this.refresh()));
    const connection = effect(
      () => {
        if (!this.auth.ready()) return;
        this.auth.sessionRevision();
        untracked(() => {
          if (!this.snapshotRequest) this.refresh();
          this.realtime.restart();
        });
      },
      { injector: this.injector, manualCleanup: true },
    );
    return () => {
      connection.destroy();
      subscriptions.unsubscribe();
      this.mounted = false;
      this.active = false;
      this.realtime.stop();
      this.snapshotRequest?.unsubscribe();
      this.moreRequest?.unsubscribe();
      this.store.reset();
    };
  }

  /**
   * Reload the newest posts; cancel superseded GETs, while mutation subscriptions intentionally
   * remain uncancelled. After "load more" the reload asks for as many posts as are shown (up to
   * the backend's largest page), so a reconnect does not shrink the feed under the reader.
   */
  refresh(): void {
    if (!this.auth.ready()) return;
    const shown = this.store.posts().length;
    const limit = shown > FEED_PAGE_SIZE ? Math.min(shown, MAX_FEED_PAGE_SIZE) : undefined;
    const token = this.store.beginSnapshot();
    this.snapshotRequest?.unsubscribe();
    this.moreRequest?.unsubscribe();
    this.snapshotRequest = this.dataAccess.getPosts({ limit }).subscribe({
      next: (page) => this.store.completeSnapshot(token, page.posts, page.nextCursor),
      error: () => this.store.failSnapshot(token),
    });
  }

  /** Load the next older page under the loaded posts, once at a time. */
  loadMore(): void {
    const request = this.store.beginLoadMore();
    if (!request) return;
    this.moreRequest = this.dataAccess.getPosts({ cursor: request.cursor }).subscribe({
      next: (page) => this.store.completeLoadMore(request.token, page.posts, page.nextCursor),
      error: () => this.store.failLoadMore(request.token),
    });
  }

  /** Create a post once per in-flight submission. */
  createPost(title: string, content: string, isAnonymous: boolean, image: File | null): void {
    if (this.creating()) return;
    const token = this.store.beginCreate();
    this.dataAccess.createPost(title, content, isAnonymous, image).subscribe({
      next: (post) => this.store.completeCreate(token, post),
      error: () => this.store.failCreate(token),
    });
  }

  /** Dismiss the current API error. */
  dismissError(): void {
    this.store.dismissError();
  }
  /** Toggle the account's upvote. */
  upvote(id: number): void {
    this.vote(id, 'up');
  }
  /** Toggle the account's downvote. */
  downvote(id: number): void {
    this.vote(id, 'down');
  }

  /** Change visibility once per in-flight post action. */
  setPrivacy(id: number, isPrivate: boolean): void {
    if (this.pendingPostIds().has(id)) return;
    const token = this.store.beginPostAction(id);
    this.dataAccess.setPrivacy(id, isPrivate).subscribe({
      next: (post) => this.store.completePostAction(token, id, post),
      error: () =>
        this.store.failPostAction(token, id, 'Could not update post privacy. Please try again.'),
    });
  }

  /** Forward validated transport events to deterministic feed reconciliation. */
  applyRealtime(event: PostRealtimeEvent): void {
    this.store.applyRealtime(event);
  }

  private vote(id: number, direction: VoteDirection): void {
    if (this.pendingPostIds().has(id)) return;
    const token = this.store.beginPostAction(id);
    const request = direction === 'up' ? this.dataAccess.upvote(id) : this.dataAccess.downvote(id);
    request.subscribe({
      next: (post) => this.store.completePostAction(token, id, post),
      error: () =>
        this.store.failPostAction(token, id, 'Could not register your vote. Please try again.'),
    });
  }
}
