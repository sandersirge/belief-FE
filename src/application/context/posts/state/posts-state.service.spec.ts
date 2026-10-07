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
    req.flush([
      {
        id: 1,
        title: 'Title',
        content: 'hello world',
        author: 'Alice',
        upvotes: 0,
        downvotes: 0,
        image_url: null,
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
      },
    ]);

    expect(service.posts()[0].imageUrl).toBe(
      'https://belief-reddit-vm.cloud.ut.ee/uploads/posts/test.png',
    );
  });

  it('should create a post via POST /posts and prepend it', () => {
    service.createPost('Title', 'hello world', 'Alice', null);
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
    });

    expect(service.posts()[0].author).toBe('Alice');
    expect(service.posts()[0].title).toBe('Title');
  });

  it('should set an error message when creating a post fails', () => {
    service.createPost('Title', 'hello world', 'Alice', null);
    httpMock.expectOne(postsUrl).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not create the post');
  });

  it('should upvote via POST /posts/{id}/upvote and use the server response', () => {
    service.createPost('Title', 'hello world', 'Alice', null);
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      user_vote: null,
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
    });

    expect(service.posts()[0].upvotes).toBe(1);
    expect(service.posts()[0].userVote).toBe('up');
  });

  it('should downvote via POST /posts/{id}/downvote and use the server response', () => {
    service.createPost('Title', 'hello world', 'Alice', null);
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      user_vote: null,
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
    });

    expect(service.posts()[0].downvotes).toBe(1);
    expect(service.posts()[0].userVote).toBe('down');
  });

  it('should set an error message when voting fails', () => {
    service.createPost('Title', 'hello world', 'Alice', null);
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
    });

    service.upvote(1);
    httpMock.expectOne(`${postsUrl}/1/upvote`).error(new ProgressEvent('error'));

    expect(service.error()).toContain('Could not register your vote');
  });

  it('should clear the error when dismissError is called', () => {
    service.refresh();
    httpMock.expectOne(postsUrl).error(new ProgressEvent('error'));
    expect(service.error()).not.toBeNull();

    service.dismissError();

    expect(service.error()).toBeNull();
  });
});
