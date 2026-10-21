// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila and Ralf Andreas Vendel
// made with GitHub Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { EMPTY } from 'rxjs';
import type { AuthUser } from '../../auth/domain/auth-user.model';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PostForm } from './post-form.component';
import { FeedCoordinator } from '../state/feed-coordinator.service';
import { environment } from '../../../../environments/environment';
import { AuthActionsService } from '../../auth/state/auth-actions.service';
import { NotificationViewport } from '../../../shared/ui/notifications/notification-viewport.component';

@Component({
  imports: [PostForm, NotificationViewport],
  template: '<app-post-form /><app-notification-viewport />',
})
class FormHost {}

describe('PostForm', () => {
  let httpMock: HttpTestingController;
  const postsUrl = `${environment.apiBaseUrl}/posts`;
  const authStub = {
    user: signal<AuthUser | null>({ id: 7, username: 'Alice' }),
    sessionChanges: EMPTY,
    ready: signal(true),
  };

  beforeEach(() => {
    authStub.user.set({ id: 7, username: 'Alice' });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthActionsService, useValue: authStub },
      ],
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
    const fixture = TestBed.createComponent(FormHost);
    const service = TestBed.inject(FeedCoordinator);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]); // initial load, no posts yet
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    setValue(title, 'My title');
    setValue(content, 'hello world');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    httpMock.expectOne(postsUrl).flush({
      id: 1,
      title: 'My title',
      content: 'hello world',
      author: 'Alice',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    expect(service.posts().length).toBe(1);
    expect(service.posts()[0].content).toBe('hello world');
    expect(service.posts()[0].title).toBe('My title');
  });

  it('should send the anonymous display choice without a user-editable author', () => {
    const fixture = TestBed.createComponent(FormHost);
    const service = TestBed.inject(FeedCoordinator);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const title: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    const anonymous: HTMLInputElement = fixture.nativeElement.querySelector('#anonymous');
    setValue(title, 'My title');
    setValue(content, 'hello world');
    anonymous.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Posting as anonymous');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    const req = httpMock.expectOne(postsUrl);
    expect(req.request.body).toBeInstanceOf(FormData);
    expect((req.request.body as FormData).get('is_anonymous')).toBe('true');
    expect((req.request.body as FormData).has('author')).toBe(false);
    req.flush({
      id: 1,
      title: 'My title',
      content: 'hello world',
      author: 'anonymous',
      upvotes: 0,
      downvotes: 0,
      image_url: null,
      is_private: false,
      is_anonymous: false,
      is_owner: true,
    });

    expect(service.posts()[0].author).toBe('anonymous');
  });

  it('should not submit and show a dismissable error when title is blank', () => {
    const fixture = TestBed.createComponent(FormHost);
    const service = TestBed.inject(FeedCoordinator);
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

    const titleInput: HTMLInputElement = fixture.nativeElement.querySelector('#title');
    expect(titleInput.classList.contains('invalid')).toBe(true);
    expect(fixture.nativeElement.querySelector('#title-error').textContent).toContain(
      'Title is required.',
    );

    const dismissButton: HTMLButtonElement = alert.querySelector('button')!;
    dismissButton.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('should not submit and show a dismissable error when title exceeds 75 characters', () => {
    const fixture = TestBed.createComponent(FormHost);
    const service = TestBed.inject(FeedCoordinator);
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
    const fixture = TestBed.createComponent(FormHost);
    const service = TestBed.inject(FeedCoordinator);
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

    const contentField: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    const imageField: HTMLInputElement = fixture.nativeElement.querySelector('#image');
    expect(contentField.classList.contains('invalid')).toBe(true);
    expect(imageField.classList.contains('invalid')).toBe(true);
    expect(fixture.nativeElement.querySelector('#image-error').textContent).toContain(
      'Content or image is required.',
    );
  });

  it('should show one stacked, independently dismissable toast per failing validation rule', () => {
    const fixture = TestBed.createComponent(FormHost);
    const service = TestBed.inject(FeedCoordinator);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    // Title and content/image are both left blank, so both rules fail at once.
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(service.posts().length).toBe(0);
    const alerts: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts.length).toBe(2);
    expect(alerts[0].textContent).toContain('Title is required.');
    expect(alerts[1].textContent).toContain('Either content or an image is required.');

    alerts[0].querySelector('button')!.click();
    fixture.detectChanges();

    const remaining: NodeListOf<HTMLElement> =
      fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(remaining.length).toBe(1);
    expect(remaining[0].textContent).toContain('Either content or an image is required.');
  });

  it('should always render a required asterisk next to title, content, and image', () => {
    const fixture = TestBed.createComponent(FormHost);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    const requiredMarkers = fixture.nativeElement.querySelectorAll('.required');
    expect(requiredMarkers.length).toBe(3);
  });

  it('should allow submitting with only an image and no content', () => {
    const fixture = TestBed.createComponent(FormHost);
    const service = TestBed.inject(FeedCoordinator);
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
      is_private: false,
      is_anonymous: true,
      is_owner: true,
    });

    expect(service.posts().length).toBe(1);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('should clear the image input after a successful submit', () => {
    const fixture = TestBed.createComponent(FormHost);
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
      is_private: false,
      is_anonymous: true,
      is_owner: true,
    });

    fixture.detectChanges();
    expect(imageInput.value).toBe('');
  });

  it('should require authentication to show the post composer', () => {
    authStub.user.set(null);
    const fixture = TestBed.createComponent(FormHost);
    httpMock = TestBed.inject(HttpTestingController);
    httpMock.expectOne(postsUrl).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('form')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Open Account in the navigation bar');
  });
});
