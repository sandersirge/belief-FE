import { TestBed } from '@angular/core/testing';
import { PostItem } from './post-item';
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
  };

  function setup(overrides: Partial<Post> = {}) {
    const fixture = TestBed.createComponent(PostItem);
    fixture.componentRef.setInput('post', { ...post, ...overrides });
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
});
