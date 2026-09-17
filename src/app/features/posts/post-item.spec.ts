import { TestBed } from '@angular/core/testing';
import { PostItem } from './post-item';
import type { Post } from './post.model';

describe('PostItem', () => {
  const post: Post = {
    id: '1',
    content: 'hello world',
    author: 'Alice',
    upvotes: 0,
    downvotes: 0,
    createdAt: new Date(),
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
    const emitted: string[] = [];
    fixture.componentInstance.upvote.subscribe((id: string) => emitted.push(id));

    const [upButton] = fixture.nativeElement.querySelectorAll('button');
    upButton.click();

    expect(emitted).toEqual(['1']);
  });

  it('should emit downvote with the post id when the downvote button is clicked', () => {
    const fixture = setup();
    const emitted: string[] = [];
    fixture.componentInstance.downvote.subscribe((id: string) => emitted.push(id));

    const [, downButton] = fixture.nativeElement.querySelectorAll('button');
    downButton.click();

    expect(emitted).toEqual(['1']);
  });

  it('should mark the upvote button as pressed when userVote is up', () => {
    const fixture = setup({ userVote: 'up' });
    const [upButton] = fixture.nativeElement.querySelectorAll('button');
    expect(upButton.getAttribute('aria-pressed')).toBe('true');
  });
});
