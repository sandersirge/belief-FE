// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila and Ralf Andreas Vendel
// made with GitHub Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type { PostDto } from './post.dto';

/**
 * Raw HTTP access to the backend's posts REST API (see `docs/design.md`).
 *
 * Contains no signals and no derived state — it only issues requests and
 * returns their responses as observables. {@link FeedCoordinator} is the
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
   * `POST /posts` — create a post owned by the authenticated account.
   *
   * @param title - The title of the post.
   * @param content - The body text of the post.
   * @param isAnonymous - Whether the post should display the anonymous author label.
   * @param image - An optional image file to attach to the post.
   */
  createPost(title: string, content: string, isAnonymous: boolean, image: File | null) {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('content', content);
    formData.append('is_anonymous', String(isAnonymous));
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

  /**
   * `PATCH /posts/{id}/privacy` — set the owner's post visibility.
   *
   * @param id - The id of the post to update.
   * @param isPrivate - Whether only the owner should see the post.
   */
  setPrivacy(id: number, isPrivate: boolean) {
    return this.http.patch<PostDto>(
      `${this.postsUrl}/${id}/privacy`,
      { is_private: isPrivate },
      { withCredentials: true },
    );
  }
}
