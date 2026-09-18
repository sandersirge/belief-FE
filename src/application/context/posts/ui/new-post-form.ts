import { Component, inject } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { PostsStateService } from '../state/posts-state.service';

/**
 * Form for composing a new post.
 *
 * Uses a reactive form so validity is defined in TypeScript rather than in the
 * template. `content` is required; `author` is optional and left for
 * {@link PostsStateService.createPost} to default, so the fallback rule lives in
 * one place. Each control has an associated `<label for>` to keep the form
 * usable with a screen reader.
 */
@Component({
  selector: 'app-new-post-form',
  imports: [ReactiveFormsModule],
  styleUrl: './new-post-form.scss',
  templateUrl: './new-post-form.html',
})
export class NewPostForm {
  /** Receives the submitted post. */
  private readonly postsState = inject(PostsStateService);

  /** Builder used to construct the typed, non-nullable form group below. */
  private readonly fb = inject(FormBuilder);

  /** The post being composed. `nonNullable` keeps the raw value typed as `string`, not `string | null`. */
  protected readonly postForm = this.fb.nonNullable.group({
    content: ['', Validators.required],
    author: [''],
  });

  /**
   * Handle form submission: hand a valid post to the service and clear the form
   * so the user can write another. Invalid submissions are ignored rather than
   * throwing, since the template already blocks them.
   */
  protected onSubmit(): void {
    if (this.postForm.invalid) {
      return;
    }
    const { content, author } = this.postForm.getRawValue();
    this.postsState.createPost(content, author);
    this.postForm.reset();
  }
}
