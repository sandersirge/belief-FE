import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostsDataAccessService } from './posts-data-access.service';
import { environment } from '../../../../environments/environment';

describe('PostsDataAccessService', () => {
  let service: PostsDataAccessService;
  let httpMock: HttpTestingController;
  const postsUrl = `${environment.apiBaseUrl}/posts`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PostsDataAccessService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should GET /posts', () => {
    service.getPosts().subscribe();
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.method).toBe('GET');
    req.flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 1, downvotes: 0 });
  });

  it('should POST /posts to create a post', () => {
    service.createPost('Title', 'hello world', 'Alice', null).subscribe();
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeInstanceOf(FormData);
    expect((req.request.body as FormData).get('title')).toBe('Title');
    expect((req.request.body as FormData).get('content')).toBe('hello world');
    expect((req.request.body as FormData).get('author')).toBe('Alice');
    req.flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
    });
  });

  it('should include the image in the FormData when provided', () => {
    const file = new File(['fake-bytes'], 'test.png', { type: 'image/png' });
    service.createPost('Title', 'hello world', 'Alice', file).subscribe();
    const req = httpMock.expectOne(postsUrl);
    expect((req.request.body as FormData).get('image')).toBe(file);
    req.flush({
      id: 1,
      title: 'Title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: '/uploads/posts/test.png',
    });
  });

  it('should POST /posts/{id}/upvote', () => {
    service.upvote(1).subscribe();
    const req = httpMock.expectOne(`${postsUrl}/1/upvote`);
    expect(req.request.method).toBe('POST');
    req.flush({ id: 1, content: 'hello world', author: 'Alice', upvotes: 1, downvotes: 0 });
  });

  it('should POST /posts/{id}/downvote', () => {
    service.downvote(1).subscribe();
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
    });
  });
});
