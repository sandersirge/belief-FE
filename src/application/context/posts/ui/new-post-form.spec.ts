import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NewPostForm } from './new-post-form';
import { PostsStateService } from '../state/posts-state.service';
import { environment } from '../../../../environments/environment';

describe('NewPostForm', () => {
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

  function setValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
    el.value = value;
    el.dispatchEvent(new Event('input'));
  }

  it('should create a post via the service on submit', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]); // initial load, no posts yet
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    const author: HTMLInputElement = fixture.nativeElement.querySelector('#author');
    setValue(title, 'My title');
    setValue(content, 'hello world');
    setValue(author, 'Alice');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'My title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
    });

    expect(service.posts().length).toBe(1);
    expect(service.posts()[0].content).toBe('hello world');
    expect(service.posts()[0].title).toBe('My title');
  });

  it('should default author to anonymous when left blank', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    setValue(title, 'My title');
    setValue(content, 'hello world');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.body).toBeInstanceOf(FormData);
    expect((req.request.body as FormData).get('author')).toBe('');
    req.flush({
      id: 1,
      title: 'My title',
      content: 'hello world',
      author: 'anonymous',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
    });

    expect(service.posts()[0].author).toBe('anonymous');
  });

  it('should not submit when content is blank', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const author: HTMLInputElement = fixture.nativeElement.querySelector('#author');
    setValue(author, 'Alice');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    expect(service.posts().length).toBe(0);
  });
  it('should not submit when title is blank', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    setValue(content, 'hello world');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    expect(service.posts().length).toBe(0);
  });
});
