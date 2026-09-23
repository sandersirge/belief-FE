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

  it('should not submit and show a dismissable error when title is blank', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    setValue(content, 'hello world');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(service.posts().length).toBe(0);
    const alert: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Title is required.');

    const dismissButton: HTMLButtonElement = alert.querySelector('button')!;
    dismissButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('should not submit and show a dismissable error when title exceeds 75 characters', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    setValue(title, 'a'.repeat(76));
    setValue(content, 'hello world');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(service.posts().length).toBe(0);
    const alert: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Title must be at most 75 characters.');
  });

  it('should not submit and show a dismissable error when both content and image are missing', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    setValue(title, 'My title');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(service.posts().length).toBe(0);
    const alert: HTMLElement = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert.textContent).toContain('Either content or an image is required.');
  });

  it('should allow submitting with only an image and no content', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsStateService);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    setValue(title, 'My title');

    const imageInput: HTMLInputElement = fixture.nativeElement.querySelector('#image');
    const file = new File(['fake-image-bytes'], 'test.png', { type: 'image/png' });
    Object.defineProperty(imageInput, 'files', { value: [file] });
    imageInput.dispatchEvent(new Event('change'));

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'My title',
      content: '',
      author: 'anonymous',
      upvotes: 0,
      downvotes: 0,
      image_url: '/uploads/posts/test.png',
    });

    expect(service.posts().length).toBe(1);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('should clear the image input after a successful submit', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    setValue(title, 'My title');
    setValue(content, 'hello world');

    const imageInput: HTMLInputElement = fixture.nativeElement.querySelector('#image');
    const file = new File(['fake-image-bytes'], 'test.png', { type: 'image/png' });
    Object.defineProperty(imageInput, 'files', { value: [file], configurable: true });
    imageInput.dispatchEvent(new Event('change'));

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'My title',
      content: 'hello world',
      author: 'anonymous',
      upvotes: 0,
      downvotes: 0,
      image_url: '/uploads/posts/test.png',
    });

    expect(imageInput.value).toBe('');
  });
});
