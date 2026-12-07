// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting; paging added by Sander Sirge with Claude Code (Claude
// Opus 5.5, Dec 2026). See README.md#ai-usage.
//
import { Injectable, computed, signal } from '@angular/core';
import type { Post } from '../domain/post.model';
import type { PostDto } from '../data-access/post.dto';
import type { PostRealtimeEvent } from '../realtime/post-realtime-event.model';
import type { FeedRequestToken } from './feed-request-token.model';
import { reconcilePostEvent, toPost } from './post-reconciliation.util';

/** Feed signals and deterministic reconciliation; no transport or lifecycle dependencies. */
@Injectable({ providedIn: 'root' })
export class FeedStore {
  private readonly items = signal<Post[]>([]);
  private readonly snapshotLoading = signal(false);
  private readonly createLoading = signal(false);
  private readonly failure = signal<string | null>(null);
  private readonly createdId = signal<number | null>(null);
  private readonly pendingIds = signal<ReadonlySet<number>>(new Set());
  private session = 0;
  private generation = 0;
  private appliedGeneration = 0;
  private eventRevision = 0;
  private readonly postRevisions = new Map<number, number>();
  private snapshotEvents: PostRealtimeEvent[] | null = null;
  private readonly cursor = signal<string | null>(null);
  private readonly moreLoading = signal(false);
  private moreEvents: PostRealtimeEvent[] | null = null;
  /** Visible authorized posts. */
  readonly posts = this.items.asReadonly();
  /** Snapshot or creation activity. */
  readonly loading = computed(() => this.snapshotLoading() || this.createLoading());
  /** Post creation activity. */
  readonly creating = this.createLoading.asReadonly();
  /** Latest public request failure. */
  readonly error = this.failure.asReadonly();
  /** Last successful creation; reconnects never change this value. */
  readonly lastCreatedId = this.createdId.asReadonly();
  /** Busy vote/privacy targets. */
  readonly pendingPostIds = this.pendingIds.asReadonly();
  /** Where the next, older page starts; null when every older post is loaded. */
  readonly nextCursor = this.cursor.asReadonly();
  /** Whether older posts remain to be loaded. */
  readonly hasMore = computed(() => this.cursor() !== null);
  /** Whether an older page is being loaded. */
  readonly loadingMore = this.moreLoading.asReadonly();

  /** Capture ordering before starting transport work. */
  capture(id?: number): FeedRequestToken {
    return {
      session: this.session,
      generation: this.generation,
      revision: this.eventRevision,
      postRevision: id === undefined ? undefined : this.postRevisions.get(id),
    };
  }

  /** Whether a response still belongs to the current viewer epoch. */
  isCurrent(token: FeedRequestToken): boolean {
    return token.session === this.session;
  }

  /** Invalidate old work and discard viewer-specific state before a new snapshot. */
  reset(): void {
    this.session += 1;
    this.items.set([]);
    this.pendingIds.set(new Set());
    this.createLoading.set(false);
    this.createdId.set(null);
    this.snapshotLoading.set(false);
    this.snapshotEvents = null;
    this.cursor.set(null);
    this.abandonMore();
    this.postRevisions.clear();
    this.failure.set(null);
  }

  /** Start a superseding snapshot and journal events until it completes. */
  beginSnapshot(): FeedRequestToken {
    this.generation += 1;
    this.snapshotEvents = [];
    // A new first page replaces the loaded pages, so a pending older page would not fit after it.
    this.abandonMore();
    this.snapshotLoading.set(true);
    this.dismissError();
    return this.capture();
  }

  /** Apply the latest snapshot with all intervening events replayed in arrival order. */
  completeSnapshot(
    token: FeedRequestToken,
    posts: PostDto[],
    nextCursor: string | null = null,
  ): void {
    if (!this.isCurrent(token) || token.generation !== this.generation) return;
    const snapshot = posts.map(toPost).filter((post) => !post.isPrivate || post.isOwner);
    this.items.set(replay(snapshot, this.snapshotEvents, nextCursor !== null));
    this.cursor.set(nextCursor);
    this.snapshotEvents = null;
    this.appliedGeneration = token.generation;
    this.snapshotLoading.set(false);
  }

  /** Complete a failed snapshot only if it has not been superseded. */
  failSnapshot(token: FeedRequestToken): void {
    if (!this.isCurrent(token) || token.generation !== this.generation) return;
    this.snapshotEvents = null;
    this.snapshotLoading.set(false);
    this.fail('Could not load posts. Please try again later.');
  }

  /** Record a validated event and reconcile it into the visible feed and pending snapshot. */
  applyRealtime(event: PostRealtimeEvent): void {
    const id = event.type === 'post.removed' ? event.post_id : event.post.id;
    this.postRevisions.set(id, ++this.eventRevision);
    this.snapshotEvents?.push(event);
    this.moreEvents?.push(event);
    this.items.update((posts) => reconcilePostEvent(posts, event, this.cursor() !== null));
  }

  /** Start loading the next older page; null when there is none or a snapshot is in flight. */
  beginLoadMore(): { token: FeedRequestToken; cursor: string } | null {
    const cursor = this.cursor();
    if (cursor === null || this.moreLoading() || this.snapshotEvents !== null) return null;
    this.moreEvents = [];
    this.moreLoading.set(true);
    this.dismissError();
    return { token: this.capture(), cursor };
  }

  /** Append an older page under the loaded posts, then replay the events that arrived meanwhile. */
  completeLoadMore(token: FeedRequestToken, posts: PostDto[], nextCursor: string | null): void {
    if (!this.isCurrent(token) || token.generation !== this.generation || !this.moreLoading()) {
      return;
    }
    const loaded = new Set(this.items().map((post) => post.id));
    const page = posts
      .map(toPost)
      .filter((post) => (!post.isPrivate || post.isOwner) && !loaded.has(post.id));
    this.items.set(replay([...this.items(), ...page], this.moreEvents, nextCursor !== null));
    this.cursor.set(nextCursor);
    this.abandonMore();
  }

  /** Release a failed older-page request that has not been superseded. */
  failLoadMore(token: FeedRequestToken): void {
    if (!this.isCurrent(token) || token.generation !== this.generation || !this.moreLoading()) {
      return;
    }
    this.abandonMore();
    this.fail('Could not load more posts. Please try again.');
  }

  /** Begin a creation without disturbing the current feed or draft. */
  beginCreate(): FeedRequestToken {
    this.createLoading.set(true);
    this.dismissError();
    return this.capture();
  }

  /** Ignore stale creation data while acknowledging a current successful submission. */
  completeCreate(token: FeedRequestToken, created: PostDto): void {
    if (!this.isCurrent(token)) return;
    if (
      token.generation >= this.appliedGeneration &&
      (this.postRevisions.get(created.id) ?? 0) <= token.revision
    ) {
      this.applyRealtime({ type: 'post.created', post: created });
    }
    this.createdId.set(created.id);
    this.createLoading.set(false);
  }

  /** Release a failed current creation. */
  failCreate(token: FeedRequestToken): void {
    if (!this.isCurrent(token)) return;
    this.createLoading.set(false);
    this.fail('Could not create the post. Please try again.');
  }

  /** Mark a post action busy and capture its ordering. */
  beginPostAction(id: number): FeedRequestToken {
    this.dismissError();
    this.setPending(id, true);
    return this.capture(id);
  }

  /** Apply a mutation only if no newer snapshot/event or removal superseded it. */
  completePostAction(token: FeedRequestToken, id: number, updated: PostDto): void {
    if (!this.isCurrent(token)) return;
    if (
      token.generation >= this.appliedGeneration &&
      this.postRevisions.get(id) === token.postRevision &&
      this.items().some((post) => post.id === updated.id)
    ) {
      this.applyRealtime({ type: 'post.updated', post: updated });
    }
    this.setPending(id, false);
  }

  /** Release a failed current post action and publish safe feedback. */
  failPostAction(token: FeedRequestToken, id: number, message: string): void {
    if (!this.isCurrent(token)) return;
    this.setPending(id, false);
    this.fail(message);
  }

  /** Dismiss the latest request failure. */
  dismissError(): void {
    this.failure.set(null);
  }

  private abandonMore(): void {
    this.moreEvents = null;
    this.moreLoading.set(false);
  }

  private fail(message: string): void {
    this.failure.set(message);
  }

  private setPending(id: number, pending: boolean): void {
    this.pendingIds.update((ids) => {
      const next = new Set(ids);
      if (pending) next.add(id);
      else next.delete(id);
      return next;
    });
  }
}

/** Re-apply journaled events in arrival order onto freshly loaded posts. */
function replay(posts: Post[], events: PostRealtimeEvent[] | null, hasOlder: boolean): Post[] {
  return (events ?? []).reduce((feed, event) => reconcilePostEvent(feed, event, hasOlder), posts);
}
