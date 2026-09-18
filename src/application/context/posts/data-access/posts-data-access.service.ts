import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';

/** Shape of a post exactly as the backend sends and receives it. */
export interface PostDto {
  /** Unique identifier, assigned by the backend. */
  id: number;
  /** The post's body text, exactly as the author typed it. */
  content: string;
  /** Display name of the author, or `'anonymous'` when none was supplied. */
  author: string;
  /** Number of upvotes the post has received. */
  upvotes: number;
  /** Number of downvotes the post has received. */
  downvotes: number;
}

/**
 * Raw HTTP access to the backend's posts REST API (see `docs/design.md`).
 *
 * Contains no signals and no derived state — it only issues requests and
 * returns their responses as observables. {@link PostsStateService} is the
 * sole consumer; it owns all application-visible state and orchestration.
 */
@Injectable({ providedIn: 'root' })
export class PostsDataAccessService {
  /** HTTP client used to call the backend's posts endpoints. */
  private readonly http = inject(HttpClient);

  /** Base URL for the posts endpoints, e.g. `http://127.0.0.1:8000/posts`. */
  private readonly postsUrl = `${environment.apiBaseUrl}/posts`;

  /** `GET /posts` — all posts, newest first. */
  getPosts() {
    return this.http.get<PostDto[]>(this.postsUrl);
  }

  /**
   * `POST /posts` — create a post.
   *
   * @param content - The body text of the post.
   * @param author - Display name of the author. Blank or whitespace-only
   *   values are defaulted to `'anonymous'` by the backend, not here.
   */
  createPost(content: string, author: string) {
    return this.http.post<PostDto>(this.postsUrl, { content, author });
  }

  /**
   * `POST /posts/{id}/upvote` — register an upvote on a post.
   *
   * @param id - The id of the post to upvote.
   */
  upvote(id: number) {
    return this.http.post<PostDto>(`${this.postsUrl}/${id}/upvote`, {});
  }

  /**
   * `POST /posts/{id}/downvote` — register a downvote on a post.
   *
   * @param id - The id of the post to downvote.
   */
  downvote(id: number) {
    return this.http.post<PostDto>(`${this.postsUrl}/${id}/downvote`, {});
  }
}
