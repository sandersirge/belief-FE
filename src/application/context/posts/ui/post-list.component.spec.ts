// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting; the "load more" tests added by Sander Sirge with Claude
// Code (Claude Opus 5.5, Dec 2026). See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { EMPTY, Subject } from 'rxjs';
import { vi } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostList } from './post-list.component';
import { FeedCoordinator } from '../state/feed-coordinator.service';
import { environment } from '../../../../environments/environment';
import { AuthActionsService } from '../../auth/state/auth-actions.service';
import type { AuthUser } from '../../auth/domain/auth-user.model';
import { PostsRealtimeService } from '../realtime/posts-realtime.service';
import type { RealtimeConnectionState } from '../realtime/realtime-connection-state.model';

describe('PostList', () => {
  let httpMock: HttpTestingController;
  const postsUrl = `${environment.apiBaseUrl}/posts`;
  const sessions = new Subject<void>();
  const connected = new Subject<void>();
  const authStub = {
    user: signal<AuthUser | null>({ id: 7, username: 'Alice' }),
    ready: signal(true),
    confirmedSignedOut: signal(true),
    sessionRevision: signal(0),
    sessionChanges: sessions,
  };
  const realtimeStub = {
    events: EMPTY,
    connected,
    connectionState: signal<RealtimeConnectionState>('offline'),
    restart: vi.fn(),
    stop: () => undefined,
  };

  beforeEach(() => {
    authStub.user.set({ id: 7, username: 'Alice' });
    authStub.ready.set(true);
    authStub.confirmedSignedOut.set(true);
    authStub.sessionRevision.set(0);
    realtimeStub.restart.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthActionsService, useValue: authStub },
        { provide: PostsRealtimeService, useValue: realtimeStub },
      ],
    });
  });

  afterEach(() => {
    httpMock.verify();
  });

  /** Create the service, flush its initial load with `posts`, and return it. */
  function createServiceWithPosts(
    posts: { id: number; content: string; author: string; upvotes: number; downvotes: number }[],
  ): FeedCoordinator {
    const service = TestBed.inject(FeedCoordinator);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush(posts);
    return service;
  }

  it('should render one app-post-item per post in the service', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([
      { id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 },
    ]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('app-post-item');
    expect(items.length).toBe(1);
  });

  it('titles the feed for every viewer, even when it is empty', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.feed h2')?.textContent).toBe('Your Feed');
  });

  it('should render nothing when there are no posts', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('app-post-item');
    expect(items.length).toBe(0);
  });

  it('keeps realtime diagnostics out of the rendered feed', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([]);
    realtimeStub.connectionState.set('reconnecting');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toContain('Live updates');
  });

  it('waits for readiness and loads an initial snapshot even without a socket handshake', () => {
    authStub.ready.set(false);
    const fixture = TestBed.createComponent(PostList);
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    httpMock.expectNone(postsUrl);
    expect(realtimeStub.restart).not.toHaveBeenCalled();
    authStub.ready.set(true);
    fixture.detectChanges();
    httpMock.expectOne(postsUrl).flush([]);
    expect(TestBed.inject(FeedCoordinator).loading()).toBe(false);
    fixture.destroy();
  });

  it('unmounts all route subscriptions and cancels GETs without cancelling server mutations', () => {
    const fixture = TestBed.createComponent(PostList);
    const coordinator = createServiceWithPosts([]);
    fixture.detectChanges();
    const duplicateCleanup = coordinator.mount();
    duplicateCleanup();
    coordinator.createPost('Draft', 'Content', false, null);
    const create = httpMock.expectOne(postsUrl);
    connected.next();
    const snapshot = httpMock.expectOne(postsUrl);
    fixture.destroy();
    expect(snapshot.cancelled).toBe(true);
    expect(create.cancelled).toBe(false);
    connected.next();
    sessions.next();
    httpMock.expectNone(postsUrl);
    create.error(new ProgressEvent('error'));
    expect(coordinator.error()).toBeNull();
    const newEntry = TestBed.createComponent(PostList);
    httpMock.expectOne(postsUrl).flush([]);
    newEntry.detectChanges();
    connected.next();
    httpMock.expectOne(postsUrl).flush([]);
    newEntry.destroy();
  });

  it('should refresh the authorized feed when the account changes', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([]);
    fixture.detectChanges();

    authStub.user.set(null);
    authStub.sessionRevision.update((revision) => revision + 1);
    sessions.next();
    fixture.detectChanges();
    const refresh = httpMock.expectOne(postsUrl);
    refresh.flush([]);
    expect(TestBed.inject(FeedCoordinator).loading()).toBe(false);
  });

  it('reconciles missed privacy changes on reconnect without restarting on feed updates', () => {
    const scroll = vi.spyOn(window, 'scrollTo');
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([
      { id: 1, content: 'Public before disconnect', author: 'ada', upvotes: 0, downvotes: 0 },
      { id: 2, content: 'Still visible', author: 'bob', upvotes: 0, downvotes: 0 },
    ]);
    fixture.detectChanges();
    const retained = fixture.nativeElement.querySelectorAll('app-post-item')[1];
    const restarts = realtimeStub.restart.mock.calls.length;
    connected.next();
    httpMock
      .expectOne(postsUrl)
      .flush([{ id: 2, content: 'Still visible', author: 'bob', upvotes: 3, downvotes: 0 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('app-post-item')).toHaveLength(1);
    expect(fixture.nativeElement.querySelector('app-post-item')).toBe(retained);
    expect(realtimeStub.restart).toHaveBeenCalledTimes(restarts);
    expect(scroll).not.toHaveBeenCalled();
    scroll.mockRestore();
    connected.next();
    httpMock.expectOne(postsUrl).flush([]);
  });

  it('should upvote through the service when a child emits upvote', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([
      { id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 },
    ]);
    fixture.detectChanges();

    const postItem = fixture.nativeElement.querySelector('app-post-item');
    const [upButton] = postItem.querySelectorAll('button');
    upButton.click();
    httpMock
      .expectOne(`${postsUrl}/1/upvote`)
      .flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 1, downvotes: 0 });
    fixture.detectChanges();

    const service = TestBed.inject(FeedCoordinator);
    expect(service.posts()[0].upvotes).toBe(1);
  });

  it('should downvote through the service when a child emits downvote', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([
      { id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 },
    ]);
    fixture.detectChanges();

    const postItem = fixture.nativeElement.querySelector('app-post-item');
    const [, downButton] = postItem.querySelectorAll('button');
    downButton.click();
    httpMock
      .expectOne(`${postsUrl}/1/downvote`)
      .flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 1 });
    fixture.detectChanges();

    const service = TestBed.inject(FeedCoordinator);
    expect(service.posts()[0].downvotes).toBe(1);
  });

  it('offers "load more" only while older posts remain and appends the next page', () => {
    const fixture = TestBed.createComponent(PostList);
    TestBed.inject(FeedCoordinator);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock
      .expectOne(postsUrl)
      .flush([{ id: 2, content: 'newer', author: 'Alice', upvotes: 0, downvotes: 0 }], {
        headers: { 'X-Next-Cursor': 'c1' },
      });
    fixture.detectChanges();

    const button = (): HTMLButtonElement | null =>
      fixture.nativeElement.querySelector('.load-more-button');
    expect(button()?.textContent?.trim()).toBe('Load more posts');
    button()!.click();
    fixture.detectChanges();
    expect(button()?.disabled).toBe(true);
    expect(button()?.textContent?.trim()).toBe('Loading more posts…');

    httpMock
      .expectOne((request) => request.params.get('cursor') === 'c1')
      .flush([{ id: 1, content: 'older', author: 'Alice', upvotes: 0, downvotes: 0 }]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('app-post-item').length).toBe(2);
    expect(button()).toBeNull();
  });
});
