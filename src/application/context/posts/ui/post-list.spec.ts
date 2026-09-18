import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostList } from './post-list';
import { PostsStateService } from '../state/posts-state.service';
import { environment } from '../../../../environments/environment';

describe('PostList', () => {
  let httpMock: HttpTestingController;
  const postsUrl = `${environment.apiBaseUrl}/posts`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => {
    httpMock.verify();
  });

  /** Create the service, flush its initial load with `posts`, and return it. */
  function createServiceWithPosts(
    posts: { id: number; content: string; author: string; upvotes: number; downvotes: number }[],
  ): PostsStateService {
    const service = TestBed.inject(PostsStateService);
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

  it('should render nothing when there are no posts', () => {
    const fixture = TestBed.createComponent(PostList);
    createServiceWithPosts([]);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('app-post-item');
    expect(items.length).toBe(0);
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

    const service = TestBed.inject(PostsStateService);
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

    const service = TestBed.inject(PostsStateService);
    expect(service.posts()[0].downvotes).toBe(1);
  });
});
