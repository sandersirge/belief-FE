import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { PostsStateService } from '../state/posts-state.service';

/** Maximum allowed length of a post's title, in characters. */
const TITLE_MAX_LENGTH = 75;

/**
 * Form for composing a new post.
 *
 * Uses a reactive form so validity is defined in TypeScript rather than in
 * the template. `title` is required and capped at {@link TITLE_MAX_LENGTH}
 * characters; `content` is optional on its own, but at least one of
 * `content` or the selected image must be present — that cross-field rule
 * can't be expressed as a form validator on a single control, so it's
 * checked in {@link onSubmit} instead. `author` is optional and left for
 * {@link PostsStateService.createPost} to default, so the fallback rule lives in
 * one place. Each control has an associated `<label for>` to keep the form
 * usable with a screen reader. Validation failures are surfaced via a
 * dismissable error banner, matching the style used for backend errors in
 * `post-list.html`.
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

  /** The image `<input type="file">` element, used to reset it after posting. */
  @ViewChild('imageInput')
  private readonly imageInputRef?: ElementRef<HTMLInputElement>;

  /** The post being composed. `nonNullable` keeps the raw value typed as `string`, not `string | null`. */
  protected readonly postForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(TITLE_MAX_LENGTH)]],
    content: [''],
    author: [''],
  });
  /** The currently selected image file, or `null` if none has been chosen. */
  protected selectedImage: File | null = null;

  /** A user-facing message for the most recent client-side validation failure, or `null`. */
  protected readonly formError = signal<string | null>(null);

  /** Exposed so the template can render the input's `maxlength` attribute. */
  protected readonly titleMaxLength = TITLE_MAX_LENGTH;

  /**
   * Store the file the user picked, if any.
   *
   * @param event - The file input's change event.
   */
  protected onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedImage = input.files?.[0] ?? null;
  }

  /**
   * Clear the current validation error message.
   *
   * Called when the user dismisses the error banner — mirrors
   * {@link PostsStateService.dismissError}.
   */
  protected dismissError(): void {
    this.formError.set(null);
  }

  /**
   * Handle form submission: validate, hand a valid post to the service, and
   * clear the form (including the selected image and its file input) so the
   * user can write another. Invalid submissions show a dismissable error
   * instead of being sent.
   */
  protected onSubmit(): void {
    this.formError.set(null);

    const titleControl = this.postForm.controls.title;
    if (titleControl.hasError('required')) {
      this.formError.set('Title is required.');
      return;
    }
    if (titleControl.hasError('maxlength')) {
      this.formError.set(`Title must be at most ${TITLE_MAX_LENGTH} characters.`);
      return;
    }

    const { title, content, author } = this.postForm.getRawValue();
    if (!content.trim() && !this.selectedImage) {
      this.formError.set('Either content or an image is required.');
      return;
    }

    this.postsState.createPost(title, content, author, this.selectedImage);
    this.postForm.reset();
    this.selectedImage = null;
    if (this.imageInputRef) {
      this.imageInputRef.nativeElement.value = '';
    }
  }
}
