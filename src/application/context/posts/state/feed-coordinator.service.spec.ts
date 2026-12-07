// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting; the paging tests added by Sander Sirge with Claude Code
// (Claude Opus 5.5, Dec 2026). See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FeedCoordinator } from './feed-coordinator.service';
import { environment } from '../../../../environments/environment';
import { AuthActionsService } from '../../auth/state/auth-actions.service';
import type { PostDto } from '../data-access/post.dto';

describe('FeedCoordinator', () => {
  let service: FeedCoordinator;
  let httpMock: HttpTestingController;
  const postsUrl = `${environment.apiBaseUrl}/posts`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(FeedCoordinator);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectNone(postsUrl);
    httpMock
      .expectOne(`${environment.apiBaseUrl}/auth/me`)
      .flush({ detail: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
    // The service loads posts as soon as it's constructed.
    httpMock.expectOne(postsUrl).flush([]);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should start with no posts', () => {
    expect(service.posts()).toEqual([]);
  });

  const post: PostDto = {
    id: 20,
    title: 'Snapshot',
    content: 'Content',
    author: 'ada',
    upvotes: 0,
    downvotes: 0,
    image_url: null,
    user_vote: null,
    is_private: false,
    is_anonymous: false,
    is_owner: false,
  };

  it('cancels superseded snapshots and replays live updates and removals in order', () => {
    service.refresh();
    const older = httpMock.expectOne(postsUrl);
    service.refresh();
    expect(older.cancelled).toBe(true);
    const latest = httpMock.expectOne(postsUrl);
    service.applyRealtime({ type: 'post.updated', post: { ...post, upvotes: 5 } });
    service.applyRealtime({ type: 'post.removed', post_id: post.id });
    service.applyRealtime({ type: 'post.created', post: { ...post, id: 21 } });
    service.applyRealtime({ type: 'post.updated', post: { ...post, id: 21, upvotes: 7 } });
    latest.flush([post, { ...post, id: 21 }]);
    expect(service.posts().map((item) => [item.id, item.upvotes])).toEqual([[21, 7]]);
  });

  it('clears viewer data and ignores old-account create, vote and privacy responses', () => {
    const auth = TestBed.inject(AuthActionsService);
    auth.login('ada', 'Password1!');
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({ id: 1, username: 'ada' });
    httpMock
      .expectOne(postsUrl)
      .flush([{ ...post, is_owner: true, user_vote: 'up', is_private: true }]);
    service.createPost('Old', 'Content', false, null);
    const create = httpMock.expectOne(
      (request) => request.url === postsUrl && request.method === 'POST',
    );
    service.upvote(post.id);
    const vote = httpMock.expectOne(`${postsUrl}/${post.id}/upvote`);
    service.setPrivacy(21, true);
    const privacy = httpMock.expectOne(`${postsUrl}/21/privacy`);
    service.refresh();
    const oldSnapshot = httpMock.expectOne(postsUrl);
    auth.login('bob', 'Password2!');
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({ id: 2, username: 'bob' });
    expect(oldSnapshot.cancelled).toBe(true);
    expect(service.posts()).toEqual([]);
    expect(service.pendingPostIds().size).toBe(0);
    expect(service.creating()).toBe(false);
    httpMock.expectOne(postsUrl).flush([]);
    create.flush({ ...post, id: 22, is_owner: true });
    vote.flush({ ...post, user_vote: 'up', is_owner: true });
    privacy.flush({ ...post, id: 21, is_private: true, is_owner: true });
    expect(service.posts()).toEqual([]);
    expect(service.lastCreatedId()).toBeNull();
    expect(service.error()).toBeNull();
  });

  it('does not restore a removed post from a delayed mutation and journals current mutations', () => {
    service.applyRealtime({ type: 'post.created', post });
    service.upvote(post.id);
    const vote = httpMock.expectOne(`${postsUrl}/${post.id}/upvote`);
    service.applyRealtime({ type: 'post.removed', post_id: post.id });
    vote.flush({ ...post, upvotes: 1 });
    expect(service.posts()).toEqual([]);
    service.applyRealtime({ type: 'post.created', post });
    service.refresh();
    const snapshot = httpMock.expectOne(postsUrl);
    service.upvote(post.id);
    httpMock
      .expectOne(`${postsUrl}/${post.id}/upvote`)
      .flush({ ...post, upvotes: 2, user_vote: 'up' });
    snapshot.flush([post]);
    expect(service.posts()[0].upvotes).toBe(2);
    expect(service.posts()[0].userVote).toBe('up');
  });

  it('does not overwrite a newer reconnect snapshot with an earlier mutation response', () => {
    service.applyRealtime({ type: 'post.created', post });
    service.upvote(post.id);
    const oldVote = httpMock.expectOne(`${postsUrl}/${post.id}/upvote`);
    service.refresh();
    httpMock.expectOne(postsUrl).flush([{ ...post, upvotes: 8 }]);
    oldVote.flush({ ...post, upvotes: 1 });
    expect(service.posts()[0].upvotes).toBe(8);
    service.upvote(post.id);
    const removedVote = httpMock.expectOne(`${postsUrl}/${post.id}/upvote`);
    service.refresh();
    httpMock.expectOne(postsUrl).flush([]);
    removedVote.flush(post);
    expect(service.posts()).toEqual([]);
  });

  it('should load posts returned by the backend', () => {
    service.refresh();
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.method).toBe('GET');
    req.flush([
      {
        id: 1,
        title: 'Title',
        content: 'hello world',
        author: 'Alice',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);

    expect(service.posts().length).toBe(1);
    expect(service.posts()[0].author).toBe('Alice');
  });

  it('should set an error message when loading posts fails', () => {
    service.refresh();
    httpMock.expectOne(postsUrl).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not load posts');
    expect(service.loading()).toBe(false);
  });

  it('should resolve root-relative upload URLs without the production API prefix', () => {
    service.refresh();
    httpMock.expectOne(postsUrl).flush([
      {
        id: 1,
        title: 'Image',
        content: 'An uploaded image',
        author: 'Alice',
        upvotes: 0,
        downvotes: 0,
        image_url: '/uploads/posts/test.png',
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);

    expect(service.posts()[0].imageUrl).toBe(
      environment.production
        ? '/uploads/posts/test.png'
        : `${environment.apiBaseUrl}/uploads/posts/test.png`,
    );
  });

  it('should preserve absolute image URLs from the backend', () => {
    service.refresh();
    httpMock.expectOne(postsUrl).flush([
      {
        id: 1,
        title: 'Image',
        content: 'An uploaded image',
        author: 'Alice',
        upvotes: 0,
        downvotes: 0,
        image_url: 'https://belief-reddit-vm.cloud.ut.ee/uploads/posts/test.png',
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: true,
      },
    ]);

    expect(service.posts()[0].imageUrl).toBe(
      'https://belief-reddit-vm.cloud.ut.ee/uploads/posts/test.png',
    );
  });

  it('should create a post via POST /posts and prepend it', () => {
    service.createPost('Title', 'hello world', false, null);
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeInstanceOf(FormData);
    req.flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    expect(service.posts()[0].author).toBe('Alice');
    expect(service.posts()[0].title).toBe('Title');
  });

  it('should set an error message when creating a post fails', () => {
    service.createPost('Title', 'hello world', false, null);
    httpMock.expectOne(postsUrl).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not create the post');
  });

  it('should upvote via POST /posts/{id}/upvote and use the server response', () => {
    service.createPost('Title', 'hello world', false, null);
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      user_vote: null,
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    service.upvote(1);
    const req = httpMock.expectOne(`${postsUrl}/1/upvote`);
    expect(req.request.method).toBe('POST');
    req.flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 1,
      downvotes: 0,
      image_url: null,
      user_vote: 'up',
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    expect(service.posts()[0].upvotes).toBe(1);
    expect(service.posts()[0].userVote).toBe('up');
  });

  it('should downvote via POST /posts/{id}/downvote and use the server response', () => {
    service.createPost('Title', 'hello world', false, null);
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      user_vote: null,
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    service.downvote(1);
    const req = httpMock.expectOne(`${postsUrl}/1/downvote`);
    expect(req.request.method).toBe('POST');
    req.flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 1,
      image_url: null,
      user_vote: 'down',
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    expect(service.posts()[0].downvotes).toBe(1);
    expect(service.posts()[0].userVote).toBe('down');
  });

  it('should set an error message when voting fails', () => {
    service.createPost('Title', 'hello world', false, null);
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    service.upvote(1);
    httpMock.expectOne(`${postsUrl}/1/upvote`).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not register your vote');
    expect(service.pendingPostIds().size).toBe(0);
  });

  it('should clear the error when dismissError is called', () => {
    service.refresh();
    httpMock.expectOne(postsUrl).error(new ProgressEvent('error'));
    expect(service.error()).not.toBeNull();

    service.dismissError();

    expect(service.error()).toBeNull();
  });

  it('should apply live events in place and remove newly private posts from visitors', () => {
    service.applyRealtime({
      type: 'post.created',
      post: {
        id: 8,
        title: 'Live',
        content: 'Created remotely',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: false,
      },
    });
    expect(service.posts().map((post) => post.id)).toEqual([8]);

    service.applyRealtime({
      type: 'post.updated',
      post: {
        id: 8,
        title: 'Live',
        content: 'Created remotely',
        author: 'ada',
        upvotes: 2,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: true,
        is_anonymous: false,
        is_owner: false,
      },
    });
    expect(service.posts()).toEqual([]);
  });

  it('should preserve an owner private post and update its privacy from the server response', () => {
    service.applyRealtime({
      type: 'post.created',
      post: {
        id: 9,
        title: 'Private',
        content: 'Owner only',
        author: 'anonymous',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: true,
        is_owner: true,
      },
    });

    service.setPrivacy(9, true);
    const request = httpMock.expectOne(`${postsUrl}/9/privacy`);
    expect(request.request.body).toEqual({ is_private: true });
    request.flush({
      id: 9,
      title: 'Private',
      content: 'Owner only',
      author: 'anonymous',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      user_vote: null,
      is_private: true,
      is_anonymous: true,
      is_owner: true,
    });

    expect(service.posts()[0].isPrivate).toBe(true);
    expect(service.posts()[0].isOwner).toBe(true);
    expect(service.posts()[0].isAnonymous).toBe(true);
  });

  it('should surface a failed privacy request and clear its pending state', () => {
    service.setPrivacy(13, true);
    httpMock.expectOne(`${postsUrl}/13/privacy`).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not update post privacy');
    expect(service.pendingPostIds().size).toBe(0);
  });

  it('should remove a post when the server reports it is no longer visible', () => {
    service.applyRealtime({
      type: 'post.created',
      post: {
        id: 14,
        title: 'Visible',
        content: 'Public for now',
        author: 'ada',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
        user_vote: null,
        is_private: false,
        is_anonymous: false,
        is_owner: false,
      },
    });
    service.applyRealtime({ type: 'post.removed', post_id: 14 });

    expect(service.posts()).toEqual([]);
  });

  it('guards repeated actions and rejects stale create events and old-session errors', () => {
    service.applyRealtime({ type: 'post.created', post });
    service.createPost('Title', 'Content', false, null);
    const create = httpMock.expectOne(postsUrl);
    service.createPost('Duplicate', 'Content', false, null);
    httpMock.expectNone(postsUrl);
    service.applyRealtime({ type: 'post.updated', post: { ...post, upvotes: 9 } });
    create.flush(post);
    expect(service.posts()[0].upvotes).toBe(9);
    service.upvote(post.id);
    const vote = httpMock.expectOne(`${postsUrl}/${post.id}/upvote`);
    service.upvote(post.id);
    service.setPrivacy(post.id, true);
    httpMock.expectNone(`${postsUrl}/${post.id}/upvote`);
    httpMock.expectNone(`${postsUrl}/${post.id}/privacy`);
    service.createPost('New', 'Content', false, null);
    const oldCreate = httpMock.expectOne(postsUrl);
    service.setPrivacy(21, true);
    const oldPrivacy = httpMock.expectOne(`${postsUrl}/21/privacy`);
    const auth = TestBed.inject(AuthActionsService);
    auth.login('bob', 'Password2!');
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({ id: 2, username: 'bob' });
    httpMock.expectOne(postsUrl).flush([]);
    vote.error(new ProgressEvent('error'));
    oldCreate.error(new ProgressEvent('error'));
    oldPrivacy.error(new ProgressEvent('error'));
    expect(service.error()).toBeNull();
    expect(service.pendingPostIds().size).toBe(0);
  });

  describe('paging', () => {
    const page = (...ids: number[]): PostDto[] => ids.map((id) => ({ ...post, id }));
    const ids = () => service.posts().map((item) => item.id);
    const olderPage = (cursor: string) =>
      httpMock.expectOne(
        (request) => request.url === postsUrl && request.params.get('cursor') === cursor,
      );

    /** Load the first page `ids` with `cursor` as its X-Next-Cursor. */
    function loadFirstPage(cursor: string | null, ...postIds: number[]): void {
      service.refresh();
      httpMock
        .expectOne(postsUrl)
        .flush(page(...postIds), { headers: cursor ? { 'X-Next-Cursor': cursor } : {} });
    }

    it('appends older pages until the last page has no cursor', () => {
      loadFirstPage('c1', 30, 29);
      expect(service.hasMore()).toBe(true);

      service.loadMore();
      expect(service.loadingMore()).toBe(true);
      service.loadMore();
      olderPage('c1').flush(page(28, 27), { headers: { 'X-Next-Cursor': 'c2' } });
      expect(ids()).toEqual([30, 29, 28, 27]);
      expect(service.loadingMore()).toBe(false);

      service.loadMore();
      olderPage('c2').flush(page(27, 26));
      expect(ids()).toEqual([30, 29, 28, 27, 26]);
      expect(service.hasMore()).toBe(false);
      service.loadMore();
      httpMock.expectNone((request) => request.params.has('cursor'));
    });

    it('places live posts by age and leaves unloaded older posts to "load more"', () => {
      loadFirstPage('c1', 30, 20);
      service.applyRealtime({ type: 'post.created', post: { ...post, id: 31 } });
      // A post that became visible lands where it was written...
      service.applyRealtime({ type: 'post.updated', post: { ...post, id: 25 } });
      // ...unless it is older than every loaded post while older pages remain.
      service.applyRealtime({ type: 'post.updated', post: { ...post, id: 5, upvotes: 4 } });
      expect(ids()).toEqual([31, 30, 25, 20]);

      service.loadMore();
      const older = olderPage('c1');
      service.applyRealtime({ type: 'post.updated', post: { ...post, id: 10, upvotes: 6 } });
      older.flush(page(10, 5));
      expect(ids()).toEqual([31, 30, 25, 20, 10, 5]);
      expect(service.posts()[4].upvotes).toBe(6);

      // With every page loaded, an unknown older post goes to the bottom.
      service.applyRealtime({ type: 'post.updated', post: { ...post, id: 1 } });
      expect(ids()).toEqual([31, 30, 25, 20, 10, 5, 1]);
    });

    it('reloads as many posts as are shown and drops an older page it superseded', () => {
      loadFirstPage('c1', ...Array.from({ length: 20 }, (_, index) => 100 - index));
      service.loadMore();
      olderPage('c1').flush(page(...Array.from({ length: 20 }, (_, index) => 80 - index)), {
        headers: { 'X-Next-Cursor': 'c2' },
      });
      expect(service.posts().length).toBe(40);

      service.loadMore();
      const superseded = olderPage('c2');
      service.refresh();
      expect(superseded.cancelled).toBe(true);
      expect(service.loadingMore()).toBe(false);
      service.loadMore();
      httpMock.expectNone((request) => request.params.has('cursor'));
      const reload = httpMock.expectOne((request) => request.url === postsUrl);
      expect(reload.request.params.get('limit')).toBe('40');
      reload.flush(page(100, 99), { headers: { 'X-Next-Cursor': 'c3' } });
      expect(ids()).toEqual([100, 99]);
      expect(service.hasMore()).toBe(true);
    });

    it('keeps every post once by id across pages, live events and replays', () => {
      const unique = () => new Set(ids()).size === ids().length;
      loadFirstPage('c1', 30, 20);
      // A live post at the page boundary, and an update to a post already shown.
      service.applyRealtime({ type: 'post.created', post: { ...post, id: 31 } });
      service.applyRealtime({ type: 'post.updated', post: { ...post, id: 20, upvotes: 3 } });
      expect(ids()).toEqual([31, 30, 20]);

      service.loadMore();
      const older = olderPage('c1');
      // An event during the load for a post the older page also returns.
      service.applyRealtime({ type: 'post.created', post: { ...post, id: 19, upvotes: 5 } });
      // The page overlaps the loaded posts (20) and repeats the event's post (19).
      older.flush(page(20, 19, 18));
      expect(ids()).toEqual([31, 30, 20, 19, 18]);
      expect(unique()).toBe(true);
      expect(service.posts()[2].upvotes).toBe(3);
      expect(service.posts()[3].upvotes).toBe(5);

      service.applyRealtime({ type: 'post.updated', post: { ...post, id: 18, upvotes: 1 } });
      service.applyRealtime({ type: 'post.created', post: { ...post, id: 31 } });
      expect(ids()).toEqual([31, 30, 20, 19, 18]);
      expect(unique()).toBe(true);
    });

    it('surfaces a failed older page and lets the reader try again', () => {
      loadFirstPage('c1', 30);
      service.loadMore();
      olderPage('c1').error(new ProgressEvent('error'));
      expect(service.error()).toBe('Could not load more posts. Please try again.');
      expect(service.loadingMore()).toBe(false);
      expect(ids()).toEqual([30]);

      service.loadMore();
      olderPage('c1').flush(page(29));
      expect(ids()).toEqual([30, 29]);
    });

    it('forgets the cursor when the viewer changes', () => {
      loadFirstPage('c1', 30);
      service.loadMore();
      const oldViewerPage = olderPage('c1');
      const auth = TestBed.inject(AuthActionsService);
      auth.login('ada', 'Password1!');
      httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({ id: 1, username: 'ada' });
      expect(oldViewerPage.cancelled).toBe(true);
      expect(service.hasMore()).toBe(false);
      httpMock.expectOne(postsUrl).flush(page(30));
      expect(service.hasMore()).toBe(false);
    });
  });
});
