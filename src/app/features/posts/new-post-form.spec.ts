import { TestBed } from '@angular/core/testing';
import { NewPostForm } from './new-post-form';
import { PostsService } from './posts.service';

describe('NewPostForm', () => {
  function setValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
    el.value = value;
    el.dispatchEvent(new Event('input'));
  }

  it('should create a post via the service on submit', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsService);
    fixture.detectChanges();

    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    const author: HTMLInputElement = fixture.nativeElement.querySelector('#author');
    setValue(content, 'hello world');
    setValue(author, 'Alice');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    expect(service.posts().length).toBe(1);
    expect(service.posts()[0].content).toBe('hello world');
  });

  it('should default author to anonymous when left blank', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsService);
    fixture.detectChanges();

    const content: HTMLTextAreaElement = fixture.nativeElement.querySelector('#content');
    setValue(content, 'hello world');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    expect(service.posts()[0].author).toBe('anonymous');
  });

  it('should not submit when content is blank', () => {
    const fixture = TestBed.createComponent(NewPostForm);
    const service = TestBed.inject(PostsService);
    fixture.detectChanges();

    const author: HTMLInputElement = fixture.nativeElement.querySelector('#author');
    setValue(author, 'Alice');

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));

    expect(service.posts().length).toBe(0);
  });
});
