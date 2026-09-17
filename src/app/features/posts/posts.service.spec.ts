import { TestBed } from '@angular/core/testing';
import { PostsService } from './posts.service';

describe('PostsService', () => {
  let service: PostsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PostsService);
  });

  it('should start with no posts', () => {
    expect(service.posts()).toEqual([]);
  });

  it('should default the author to anonymous when name is empty', () => {
    service.createPost('hello world', '');
    expect(service.posts()[0].author).toBe('anonymous');
  });

  it('should keep a provided author name', () => {
    service.createPost('hello world', 'Alice');
    expect(service.posts()[0].author).toBe('Alice');
  });

  it('should increment upvotes for the matching post', () => {
    service.createPost('hello world', 'Alice');
    const id = service.posts()[0].id;
    service.upvote(id);
    expect(service.posts()[0].upvotes).toBe(1);
  });

  it('should increment downvotes for the matching post', () => {
    service.createPost('hello world', 'Alice');
    const id = service.posts()[0].id;
    service.downvote(id);
    expect(service.posts()[0].downvotes).toBe(1);
  });
  it('should remove the upvote when upvoting an already-upvoted post', () => {
    service.createPost('hello world', 'Alice');
    const id = service.posts()[0].id;
    service.upvote(id);
    service.upvote(id); // click again
    expect(service.posts()[0].upvotes).toBe(0);
    expect(service.posts()[0].userVote).toBeNull();
  });

  it('should remove the downvote when downvoting an already-downvoted post', () => {
    service.createPost('hello world', 'Alice');
    const id = service.posts()[0].id;
    service.downvote(id);
    service.downvote(id); // click again
    expect(service.posts()[0].downvotes).toBe(0);
    expect(service.posts()[0].userVote).toBeNull();
  });

  it('should switch from upvote to downvote without double counting', () => {
    service.createPost('hello world', 'Alice');
    const id = service.posts()[0].id;
    service.upvote(id);
    service.downvote(id);
    expect(service.posts()[0].upvotes).toBe(0);
    expect(service.posts()[0].downvotes).toBe(1);
    expect(service.posts()[0].userVote).toBe('down');
  });

  it('should switch from downvote to upvote without double counting', () => {
    service.createPost('hello world', 'Alice');
    const id = service.posts()[0].id;
    service.downvote(id);
    service.upvote(id);
    expect(service.posts()[0].upvotes).toBe(1);
    expect(service.posts()[0].downvotes).toBe(0);
    expect(service.posts()[0].userVote).toBe('up');
  });
});
