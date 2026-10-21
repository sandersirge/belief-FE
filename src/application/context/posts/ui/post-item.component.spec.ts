// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Georg Lumila and Ralf Andreas Vendel
// made with GitHub Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { TestBed } from '@angular/core/testing';
import { PostItem } from './post-item.component';
import type { Post } from '../domain/post.model';

describe('PostItem', () => {
  const post: Post = {
    id: 1,
    title: 'Hello',
    content: 'hello world',
    imageUrl: null,
    author: 'Alice',
    upvotes: 0,
    downvotes: 0,
    userVote: null,
    isOwner: false,
    isPrivate: false,
    isAnonymous: false,
  };

  function setup(overrides: Partial<Post> = {}) {
    const fixture = TestBed.createComponent(PostItem);
    fixture.componentRef.setInput('post', { ...post, ...overrides });
    fixture.componentRef.setInput('canVote', true);
    fixture.detectChanges();
    return fixture;
  }

  it('should render the post content and author', () => {
    const fixture = setup();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('hello world');
    expect(text).toContain('Alice');
  });

  it('should emit upvote with the post id when the upvote button is clicked', () => {
    const fixture = setup();
    const emitted: number[] = [];
    fixture.componentInstance.upvote.subscribe((id: number) => emitted.push(id));

    const [upButton] = fixture.nativeElement.querySelectorAll('button');
    upButton.click();

    expect(emitted).toEqual([1]);
  });

  it('should emit downvote with the post id when the downvote button is clicked', () => {
    const fixture = setup();
    const emitted: number[] = [];
    fixture.componentInstance.downvote.subscribe((id: number) => emitted.push(id));

    const [, downButton] = fixture.nativeElement.querySelectorAll('button');
    downButton.click();

    expect(emitted).toEqual([1]);
  });

  it('should mark the upvote button as pressed when userVote is up', () => {
    const fixture = setup({ userVote: 'up' });
    const [upButton] = fixture.nativeElement.querySelectorAll('button');
    expect(upButton.getAttribute('aria-pressed')).toBe('true');
  });

  it('should render the post title', () => {
    const fixture = setup();
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Hello');
  });

  it('renders script-like post content, title, and author as text', () => {
    const payloads = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>'];

    for (const payload of payloads) {
      const fixture = setup({ title: payload, content: payload, author: payload });
      const root: HTMLElement = fixture.nativeElement;

      expect(root.querySelector('script, img')).toBeNull();
      expect(
        Array.from(root.querySelectorAll('*')).some((element) =>
          Array.from(element.attributes).some((attribute) => attribute.name.startsWith('on')),
        ),
      ).toBe(false);
      expect(root.querySelector('.title')?.textContent).toBe(payload);
      expect(root.querySelector('.content')?.textContent).toBe(payload);
      expect(root.querySelector('.author')?.textContent).toContain(payload);
      fixture.destroy();
    }
  });

  it('should render an image when imageUrl is set', () => {
    const fixture = setup({ imageUrl: '/uploads/posts/test.png' });
    const img = fixture.nativeElement.querySelector('img');
    expect(img).not.toBeNull();
    expect(img.getAttribute('src')).toBe('/uploads/posts/test.png');
  });

  it('should not render an image when imageUrl is null', () => {
    const fixture = setup();
    const img = fixture.nativeElement.querySelector('img');
    expect(img).toBeNull();
  });

  it('should disable voting for visitors and explain the authentication requirement', () => {
    const fixture = setup();
    fixture.componentRef.setInput('canVote', false);
    fixture.detectChanges();
    const [upButton, downButton] = fixture.nativeElement.querySelectorAll('button');
    expect(upButton.disabled).toBe(true);
    expect(downButton.disabled).toBe(true);
    expect(upButton.getAttribute('aria-label')).toBe('Log in to vote on this post');
    expect(fixture.nativeElement.textContent).not.toContain('Log in to vote');
    expect(fixture.nativeElement.querySelector('.votes').getAttribute('title')).toBe(
      'Log in to vote',
    );
  });

  it('should not show the login hint to signed-in voters', () => {
    const fixture = setup();
    expect(fixture.nativeElement.querySelector('.votes').hasAttribute('title')).toBe(false);
  });

  function privacyButtons(fixture: { nativeElement: HTMLElement }) {
    const [publicButton, privateButton] = Array.from(
      fixture.nativeElement.querySelectorAll<HTMLButtonElement>('.privacy-toggle button'),
    );
    return { publicButton, privateButton };
  }

  it('should show the privacy control only to the owner', () => {
    const visitor = setup();
    visitor.componentRef.setInput('canVote', false);
    visitor.detectChanges();
    expect(visitor.nativeElement.querySelector('.privacy-toggle')).toBeNull();
    visitor.destroy();

    const owner = setup({ isOwner: true, isPrivate: true });
    const { publicButton, privateButton } = privacyButtons(owner);
    expect(publicButton.getAttribute('aria-pressed')).toBe('false');
    expect(privateButton.getAttribute('aria-pressed')).toBe('true');
  });

  it('should place the privacy control in the post header next to the title', () => {
    const fixture = setup({ isOwner: true });
    const header: HTMLElement = fixture.nativeElement.querySelector('.post-header');

    expect(header.querySelector('.title')).not.toBeNull();
    expect(header.querySelector('.privacy-toggle')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.votes .privacy-toggle')).toBeNull();
  });

  it('should emit the requested privacy state and keep the confirmed state until the server responds', () => {
    const fixture = setup({ isOwner: true });
    const emitted: { id: number; isPrivate: boolean }[] = [];
    fixture.componentInstance.privacyChanged.subscribe((value) => emitted.push(value));

    const { publicButton, privateButton } = privacyButtons(fixture);
    privateButton.click();
    fixture.detectChanges();

    expect(emitted).toEqual([{ id: 1, isPrivate: true }]);
    expect(privateButton.getAttribute('aria-pressed')).toBe('false');

    fixture.componentRef.setInput('post', { ...post, isOwner: true, isPrivate: true });
    fixture.detectChanges();
    expect(privateButton.getAttribute('aria-pressed')).toBe('true');
    expect(publicButton.getAttribute('aria-pressed')).toBe('false');
  });

  it('should not emit when the already selected visibility is chosen again', () => {
    const fixture = setup({ isOwner: true });
    const emitted: { id: number; isPrivate: boolean }[] = [];
    fixture.componentInstance.privacyChanged.subscribe((value) => emitted.push(value));

    privacyButtons(fixture).publicButton.click();

    expect(emitted).toEqual([]);
  });

  it('should expose the privacy control as a labelled group of Public and Private buttons', () => {
    const fixture = setup({ isOwner: true });
    const group: HTMLElement = fixture.nativeElement.querySelector('.privacy-toggle');
    const { publicButton, privateButton } = privacyButtons(fixture);

    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('Post visibility');
    expect(publicButton.textContent?.trim()).toBe('Public');
    expect(privateButton.textContent?.trim()).toBe('Private');
  });

  it('should disable the privacy control while a change is saving', () => {
    const fixture = setup({ isOwner: true });
    fixture.componentRef.setInput('pending', true);
    fixture.detectChanges();
    const { publicButton, privateButton } = privacyButtons(fixture);

    expect(publicButton.disabled).toBe(true);
    expect(privateButton.disabled).toBe(true);
  });

  it('should let the owner of an anonymous post change its privacy', () => {
    const fixture = setup({ isOwner: true, isAnonymous: true, author: 'anonymous' });

    expect(fixture.nativeElement.querySelector('.privacy-toggle')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('— anonymous');
  });

  it('should announce an in-flight post change', () => {
    const fixture = setup();
    fixture.componentRef.setInput('pending', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('article').getAttribute('aria-busy')).toBe('true');
    expect(fixture.nativeElement.textContent).toContain('Saving your change');
  });
});
