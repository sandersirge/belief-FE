import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostsStateService } from './posts-state.service';
import { environment } from '../../../../environments/environment';

describe('PostsStateService', () => {
  let service: PostsStateService;
  let httpMock: HttpTestingController;
  const postsUrl = `${environment.apiBaseUrl}/posts`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    // The service loads posts as soon as it's constructed.
    httpMock.expectOne(postsUrl).flush([]);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should start with no posts', () => {
    expect(service.posts()).toEqual([]);
  });

  it('should load posts returned by the backend', () => {
    service.refresh();
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.method).toBe('GET');
    req.flush([{ id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 }]);

    expect(service.posts().length).toBe(1);
    expect(service.posts()[0].author).toBe('Alice');
  });

  it('should set an error message when loading posts fails', () => {
    service.refresh();
    httpMock.expectOne(postsUrl).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not load posts');
    expect(service.loading()).toBe(false);
  });

  it('should create a post via POST /posts and prepend it', () => {
    service.createPost('hello world', 'Alice');
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ content: 'hello world', author: 'Alice' });
    req.flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 });

    expect(service.posts()[0].author).toBe('Alice');
  });

  it('should set an error message when creating a post fails', () => {
    service.createPost('hello world', 'Alice');
    httpMock.expectOne(postsUrl).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not create the post');
  });

  it('should upvote via POST /posts/{id}/upvote and use the server response', () => {
    service.createPost('hello world', 'Alice');
    httpMock
      .expectOne(postsUrl)
      .flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 });

    service.upvote(1);
    const req = httpMock.expectOne(`${postsUrl}/1/upvote`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 1, downvotes: 0 });

    expect(service.posts()[0].upvotes).toBe(1);
    expect(service.posts()[0].userVote).toBe('up');
  });

  it('should downvote via POST /posts/{id}/downvote and use the server response', () => {
    service.createPost('hello world', 'Alice');
    httpMock
      .expectOne(postsUrl)
      .flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 });

    service.downvote(1);
    const req = httpMock.expectOne(`${postsUrl}/1/downvote`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 1 });

    expect(service.posts()[0].downvotes).toBe(1);
    expect(service.posts()[0].userVote).toBe('down');
  });

  it('should set an error message when voting fails', () => {
    service.createPost('hello world', 'Alice');
    httpMock
      .expectOne(postsUrl)
      .flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 0, downvotes: 0 });

    service.upvote(1);
    httpMock.expectOne(`${postsUrl}/1/upvote`).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not register your vote');
  });
});
