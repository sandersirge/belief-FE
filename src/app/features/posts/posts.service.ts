import { Injectable, signal } from '@angular/core';
import type { Post, VoteDirection } from './post.model';

/**
 * Holds the posts currently shown in the UI and the rules for creating and
 * voting on them.
 *
 * State lives in a private signal so that only this service can write to it;
 * components read the exposed read-only {@link PostsService.posts} signal and
 * call the mutating methods below. Posts are kept **in memory only** and are
 * lost on reload — this service is the seam where the backend's posts API will
 * be called once HTTP integration begins (see `docs/design.md`).
 */
@Injectable({ providedIn: 'root' })
export class PostsService {
  /** Writable backing store. Private so state can only change through this service's methods. */
  private readonly postsState = signal<Post[]>([]);

  /** The current posts, newest first. Read-only for consumers. */
  readonly posts = this.postsState.asReadonly();

  /**
   * Create a post and prepend it to the list so the newest appears first.
   *
   * @param content - The body text of the post.
   * @param author - Display name of the author. Blank or whitespace-only values
   *   fall back to `'anonymous'`, matching the backend's behaviour.
   */
  createPost(content: string, author: string): void {
    const trimmedAuthor = author.trim();
    const newPost: Post = {
      id: crypto.randomUUID(),
      content,
      author: trimmedAuthor.length > 0 ? trimmedAuthor : 'anonymous',
      upvotes: 0,
      downvotes: 0,
      createdAt: new Date(),
      userVote: null,
    };
    this.postsState.update((posts) => [newPost, ...posts]);
  }

  /**
   * Register an upvote on a post. Upvoting a post that is already upvoted
   * removes the vote.
   *
   * @param id - The id of the post to upvote. Unknown ids are ignored.
   */
  upvote(id: string): void {
    this.postsState.update((posts) =>
      posts.map((post) => (post.id === id ? this.applyVote(post, 'up') : post)),
    );
  }

  /**
   * Register a downvote on a post. Downvoting a post that is already downvoted
   * removes the vote.
   *
   * @param id - The id of the post to downvote. Unknown ids are ignored.
   */
  downvote(id: string): void {
    this.postsState.update((posts) =>
      posts.map((post) => (post.id === id ? this.applyVote(post, 'down') : post)),
    );
  }

  /**
   * Work out the vote counts a post should have after the user votes on it.
   *
   * Returns a new object rather than mutating, so the signal sees a changed
   * reference and dependent computations re-run. Three cases are handled:
   * re-clicking the active vote clears it, switching sides moves the vote
   * across, and voting for the first time simply adds one.
   *
   * @param post - The post being voted on.
   * @param direction - The vote the user just cast.
   * @returns A new post with updated counts and {@link Post.userVote}.
   */
  private applyVote(post: Post, direction: VoteDirection): Post {
    // Clicking the same vote again removes it.
    if (post.userVote === direction) {
      return {
        ...post,
        upvotes: direction === 'up' ? post.upvotes - 1 : post.upvotes,
        downvotes: direction === 'down' ? post.downvotes - 1 : post.downvotes,
        userVote: null,
      };
    }

    // Otherwise add the new vote and, if the user had voted the other way,
    // take that previous vote back off its counter.
    const wasOppositeVote = post.userVote !== null;
    return {
      ...post,
      upvotes:
        post.upvotes +
        (direction === 'up' ? 1 : 0) -
        (wasOppositeVote && post.userVote === 'up' ? 1 : 0),
      downvotes:
        post.downvotes +
        (direction === 'down' ? 1 : 0) -
        (wasOppositeVote && post.userVote === 'down' ? 1 : 0),
      userVote: direction,
    };
  }
}
