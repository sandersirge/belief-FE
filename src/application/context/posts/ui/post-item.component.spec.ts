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
  });

  it('should show the privacy control only to the owner', () => {
    const visitor = setup();
    visitor.componentRef.setInput('canVote', false);
    visitor.detectChanges();
    expect(visitor.nativeElement.querySelector('.privacy-toggle')).toBeNull();
    visitor.destroy();

    const owner = setup({ isOwner: true, isPrivate: true });
    const privacyToggle: HTMLInputElement =
      owner.nativeElement.querySelector('.privacy-toggle input');
    expect(privacyToggle.checked).toBe(true);
  });

  it('should emit the requested privacy state and keep the confirmed state until the server responds', () => {
    const fixture = setup({ isOwner: true });
    const emitted: { id: number; isPrivate: boolean }[] = [];
    fixture.componentInstance.privacyChanged.subscribe((value) => emitted.push(value));

    const toggle: HTMLInputElement = fixture.nativeElement.querySelector('.privacy-toggle input');
    toggle.click();

    expect(emitted).toEqual([{ id: 1, isPrivate: true }]);
    expect(toggle.checked).toBe(false);

    fixture.componentRef.setInput('post', { ...post, isOwner: true, isPrivate: true });
    fixture.detectChanges();
    expect(toggle.checked).toBe(true);
  });

  it('should expose the privacy control as a switch named by its visible label', () => {
    const fixture = setup({ isOwner: true });
    const toggle: HTMLInputElement = fixture.nativeElement.querySelector('.privacy-toggle input');

    expect(toggle.getAttribute('role')).toBe('switch');
    expect(toggle.hasAttribute('aria-label')).toBe(false);
    expect(fixture.nativeElement.querySelector('.privacy-toggle').textContent).toContain('Private');
  });

  it('should let the owner of an anonymous post change its privacy', () => {
    const fixture = setup({ isOwner: true, isAnonymous: true, author: 'anonymous' });

    expect(fixture.nativeElement.querySelector('.privacy-toggle input')).not.toBeNull();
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
