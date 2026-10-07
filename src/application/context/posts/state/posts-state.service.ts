import { Injectable, inject, signal } from '@angular/core';
import { PostsDataAccessService, type PostDto } from '../data-access/posts-data-access.service';
import type { Post, VoteDirection } from '../domain/post.model';
import { environment } from '../../../../environments/environment';

/**
 * Holds the posts feature's application state and exposes it to the UI.
 *
 * State lives in private signals so that only this service can write to it;
 * components read the exposed read-only {@link PostsStateService.posts},
 * {@link PostsStateService.loading}, and {@link PostsStateService.error}
 * signals and call the mutating methods below. All mutations are delegated to
 * {@link PostsDataAccessService}, which is the only part of the feature that
 * talks to the backend — this service owns no `HttpClient` of its own.
 */
@Injectable({ providedIn: 'root' })
export class PostsStateService {
  /** The only collaborator that talks to the backend. */
  private readonly dataAccess = inject(PostsDataAccessService);

  /** Backing signal for {@link posts}; only this service may write to it. */
  private readonly postsState = signal<Post[]>([]);
  /** The current posts, newest first. Read-only for consumers. */
  readonly posts = this.postsState.asReadonly();

  private readonly loadingState = signal(false);
  /** Whether a load, create, or vote request is currently in flight. */
  readonly loading = this.loadingState.asReadonly();

  private readonly errorState = signal<string | null>(null);
  /** A user-facing message for the most recent failed request, or `null`. */
  readonly error = this.errorState.asReadonly();

  /** Triggers the initial {@link refresh} as soon as the service is constructed. */
  constructor() {
    this.refresh();
  }

  /** (Re-)load all posts from the backend, newest first. */
  refresh(): void {
    this.loadingState.set(true);
    this.errorState.set(null);
    this.dataAccess.getPosts().subscribe({
      next: (posts) => {
        this.postsState.set(posts.map((post) => this.toPost(post)));
        this.loadingState.set(false);
      },
      error: () => {
        this.errorState.set('Could not load posts. Please try again later.');
        this.loadingState.set(false);
      },
    });
  }

  /**
   * Create a post on the backend and prepend it to the list once it responds,
   * so the newest post appears first.
   *
   * @param title - The title of the post.
   * @param content - The body text of the post.
   * @param author - Display name of the author. Blank or whitespace-only
   *   values are defaulted to `'anonymous'` by the backend, not here.
   * @param image - An optional image file to attach to the post.
   */
  createPost(title: string, content: string, author: string, image: File | null): void {
    this.loadingState.set(true);
    this.errorState.set(null);
    this.dataAccess.createPost(title, content, author, image).subscribe({
      next: (created) => {
        this.postsState.update((posts) => [this.toPost(created), ...posts]);
        this.loadingState.set(false);
      },
      error: () => {
        this.errorState.set('Could not create the post. Please try again.');
        this.loadingState.set(false);
      },
    });
  }

  /**
   * Clear the current error message.
   *
   * Called when the user dismisses the error banner — errors are never
   * auto-dismissed, so this is the only way one goes away without a new
   * request overwriting it.
   */
  dismissError(): void {
    this.errorState.set(null);
  }

  /**
   * Register an upvote on a post via the backend.
   *
   * @param id - The id of the post to upvote.
   */
  upvote(id: number): void {
    this.vote(id, 'up');
  }

  downvote(id: number): void {
    this.vote(id, 'down');
  }

  /**
   * Call the backend's vote endpoint for `direction` and replace the local
   * post with the server's response, so counts and `userVote` never drift
   * from the source of truth. Voting is a per-voter toggle on the backend
   * (identified by a `voter_id` cookie): voting the same direction again
   * undoes it, voting the other direction switches it — the resulting
   * `userVote` always reflects what the server actually recorded, not a
   * client-side guess.
   *
   * @param id - The id of the post being voted on.
   * @param direction - Which vote endpoint to call.
   */
  private vote(id: number, direction: VoteDirection): void {
    this.errorState.set(null);
    const request = direction === 'up' ? this.dataAccess.upvote(id) : this.dataAccess.downvote(id);
    request.subscribe({
      next: (updated) => {
        this.postsState.update((posts) =>
          posts.map((post) => (post.id === id ? this.toPost(updated) : post)),
        );
      },
      error: () => {
        this.errorState.set('Could not register your vote. Please try again.');
      },
    });
  }

  /** Convert a backend post payload into the frontend's {@link Post} shape. */
  private toPost(dto: PostDto): Post {
    const imageUrl =
      dto.image_url?.startsWith('/uploads/') && !environment.production
        ? `${environment.apiBaseUrl}${dto.image_url}`
        : dto.image_url;
    return { ...dto, imageUrl, userVote: dto.user_vote };
  }
}
