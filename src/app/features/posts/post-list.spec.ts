import { TestBed } from '@angular/core/testing';
import { PostList } from './post-list';
import { PostsService } from './posts.service';

describe('PostList', () => {
  it('should render one app-post-item per post in the service', () => {
    const fixture = TestBed.createComponent(PostList);
    const service = TestBed.inject(PostsService);
    service.createPost('hello world', 'Alice');
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('app-post-item');
    expect(items.length).toBe(1);
  });

  it('should render nothing when there are no posts', () => {
    const fixture = TestBed.createComponent(PostList);
    fixture.detectChanges();

    const items = fixture.nativeElement.querySelectorAll('app-post-item');
    expect(items.length).toBe(0);
  });

  it('should upvote through the service when a child emits upvote', () => {
    const fixture = TestBed.createComponent(PostList);
    const service = TestBed.inject(PostsService);
    service.createPost('hello world', 'Alice');
    fixture.detectChanges();

    const postItem = fixture.nativeElement.querySelector('app-post-item');
    const [upButton] = postItem.querySelectorAll('button');
    upButton.click();
    fixture.detectChanges();

    expect(service.posts()[0].upvotes).toBe(1);
  });

  it('should downvote through the service when a child emits downvote', () => {
    const fixture = TestBed.createComponent(PostList);
    const service = TestBed.inject(PostsService);
    service.createPost('hello world', 'Alice');
    fixture.detectChanges();

    const postItem = fixture.nativeElement.querySelector('app-post-item');
    const [, downButton] = postItem.querySelectorAll('button');
    downButton.click();
    fixture.detectChanges();

    expect(service.posts()[0].downvotes).toBe(1);
  });
});
