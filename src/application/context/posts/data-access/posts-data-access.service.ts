import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';

/** Shape of a post exactly as the backend sends and receives it. */
export interface PostDto {
  /** Unique identifier, assigned by the backend. */
  id: number;
  /** The post's title, exactly as the author typed it. */
  title: string;
  /** The post's body text, exactly as the author typed it. */
  content: string;
  /** Display name of the author, or `'anonymous'` when none was supplied. */
  author: string;
  /** Number of upvotes the post has received. */
  upvotes: number;
  /** Number of downvotes the post has received. */
  downvotes: number;
  /** URL of the post's attached image, or `null` if none was uploaded. */
  image_url: string | null;
  /** The current voter's vote on this post, or `null` if they haven't voted. */
  user_vote: 'up' | 'down' | null;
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
    return this.http.get<PostDto[]>(this.postsUrl, { withCredentials: true });
  }

  /**
   * `POST /posts` — create a post.
   *
   * @param title - The title of the post.
   * @param content - The body text of the post.
   * @param author - Display name of the author. Blank or whitespace-only
   *   values are defaulted to `'anonymous'` by the backend, not here.
   * @param image - An optional image file to attach to the post.
   */
  createPost(title: string, content: string, author: string, image: File | null) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('content', content);
    formData.append('author', author);
    if (image) {
      formData.append('image', image);
    }
    return this.http.post<PostDto>(this.postsUrl, formData, { withCredentials: true });
  }

  /**
   * `POST /posts/{id}/upvote` — register an upvote on a post.
   *
   * @param id - The id of the post to upvote.
   */
  upvote(id: number) {
    return this.http.post<PostDto>(`${this.postsUrl}/${id}/upvote`, {}, { withCredentials: true });
  }

  /**
   * `POST /posts/{id}/downvote` — register a downvote on a post.
   *
   * @param id - The id of the post to downvote.
   */
  downvote(id: number) {
    return this.http.post<PostDto>(
      `${this.postsUrl}/${id}/downvote`,
      {},
      { withCredentials: true },
    );
  }
}
