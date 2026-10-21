// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { Component, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { FeedCoordinator } from '../state/feed-coordinator.service';
import { ErrorToast } from '../../../shared/ui/error-toast/error-toast.component';
import { AuthActionsService } from '../../auth/state/auth-actions.service';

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
 * checked in {@link onSubmit} instead. The displayed author is derived from
 * the signed-in account and cannot be edited. Each control has an associated
 * `<label for>` to keep the form
 * usable with a screen reader.
 *
 * Validation failures are surfaced two ways at once: a dismissable
 * {@link ErrorToast} per failing rule — matching the style used for backend
 * errors in `post-list.component.html`, and stacked on top of one another when more
 * than one rule fails at once — and inline, per-field styling — a red
 * border plus helper text under the offending field — gated behind
 * {@link submitted} so empty fields aren't flagged red before the user has
 * tried to post.
 */
@Component({
  selector: 'app-post-form',
  imports: [ReactiveFormsModule, ErrorToast],
  styleUrl: './post-form.component.scss',
  templateUrl: './post-form.component.html',
})
export class PostForm {
  /** Receives the submitted post. */
  private readonly postsState = inject(FeedCoordinator);
  /** Current account; creating a post is available only when authenticated. */
  protected readonly auth = inject(AuthActionsService);

  /** Builder used to construct the typed, non-nullable form group below. */
  private readonly fb = inject(FormBuilder);

  /** The image `<input type="file">` element, used to reset it after posting. */
  @ViewChild('imageInput')
  private readonly imageInputRef?: ElementRef<HTMLInputElement>;

  /** Typed controls for the post title, content, and anonymous option. */
  protected readonly postForm = this.fb.nonNullable.group({
    title: ['', [Validators.required, Validators.maxLength(TITLE_MAX_LENGTH)]],
    content: [''],
    isAnonymous: [false],
  });
  /** The currently selected image file, or `null` if none has been chosen. */
  protected readonly selectedImage = signal<File | null>(null);
  /** Whether the author preview should use the anonymous label. */
  protected readonly anonymous = signal(false);
  /** Display name preview derived from the account and anonymous option. */
  protected readonly displayedAuthor = computed(() =>
    this.anonymous() ? 'anonymous' : (this.auth.user()?.username ?? ''),
  );

  /** User-facing messages for every client-side validation failure from the most recent submit attempt. */
  protected readonly formErrors = signal<readonly string[]>([]);

  /**
   * Whether the form has been submitted at least once. Gates all the
   * per-field invalid styling below so required fields aren't shown as
   * errors purely for being empty on first render.
   */
  protected readonly submitted = signal(false);

  /** Exposed so the template can render the input's `maxlength` attribute. */
  protected readonly titleMaxLength = TITLE_MAX_LENGTH;
  /** Whether a create request is in progress. */
  protected readonly saving = this.postsState.creating;

  /** Reset the composer only after a successful post response. */
  constructor() {
    effect(() => {
      if (this.postsState.lastCreatedId() !== null) {
        this.resetForm();
      }
    });
  }

  /** Whether the title field should render its red "required" state. */
  protected get titleInvalid(): boolean {
    return (
      this.submitted() &&
      (!this.postForm.controls.title.value.trim() || this.postForm.controls.title.invalid)
    );
  }

  /**
   * Whether the content/image cross-field rule is currently unmet. Drives
   * the red border on both the content field and the image picker, since
   * either one alone satisfies the rule.
   */
  protected get contentOrImageMissing(): boolean {
    return (
      this.submitted() && !this.postForm.controls.content.value.trim() && !this.selectedImage()
    );
  }

  /**
   * Store the file the user picked, if any.
   *
   * @param event - The file input's change event.
   */
  protected onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedImage.set(input.files?.[0] ?? null);
  }

  /** Keep the author preview synchronized with the anonymous checkbox. */
  protected onAnonymousChange(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.anonymous.set(event.target.checked);
    }
  }

  /**
   * Dismiss one validation error message, identified by its index in
   * {@link formErrors}.
   *
   * @param index - Index of the message to remove, as emitted by the error toast.
   */
  protected dismissError(index: number): void {
    this.formErrors.update((errors) => errors.filter((_, i) => i !== index));
  }

  /**
   * Handle form submission: validate, hand a valid post to the service, and
   * clear the form (including the selected image and its file input) so the
   * user can write another. Invalid submissions collect every failing rule
   * into {@link formErrors} — each shown as its own dismissable error toast,
   * stacked on top of one another — plus inline field highlighting, instead
   * of being sent.
   */
  protected onSubmit(): void {
    this.submitted.set(true);

    const errors: string[] = [];
    const titleControl = this.postForm.controls.title;
    if (!titleControl.value.trim() || titleControl.hasError('required')) {
      errors.push('Title is required.');
    } else if (titleControl.hasError('maxlength')) {
      errors.push(`Title must be at most ${TITLE_MAX_LENGTH} characters.`);
    }

    const { title, content, isAnonymous } = this.postForm.getRawValue();
    const image = this.selectedImage();
    if (!content.trim() && !image) {
      errors.push('Either content or an image is required.');
    }

    this.formErrors.set(errors);
    if (errors.length > 0) {
      return;
    }

    if (!this.auth.user()) {
      this.formErrors.set(['Log in to create a post.']);
      return;
    }
    this.postsState.createPost(title.trim(), content, isAnonymous, image);
  }

  private resetForm(): void {
    this.postForm.reset();
    this.selectedImage.set(null);
    this.anonymous.set(false);
    this.submitted.set(false);
    if (this.imageInputRef) {
      this.imageInputRef.nativeElement.value = '';
    }
  }
}
