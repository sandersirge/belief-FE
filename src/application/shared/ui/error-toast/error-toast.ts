import { Component, input, output } from '@angular/core';

/**
 * Small dismissable notifications rendered fixed to the bottom-right corner
 * of the viewport, used to surface error messages (form validation or
 * backend failures) without disrupting the page layout.
 *
 * Purely presentational: the messages and their lifecycle are owned by the
 * caller (e.g. `PostsStateService.error` or `PostForm`'s own validation
 * state) — this component only renders {@link messages} and emits
 * {@link dismissed} with a message's index when the user closes it. Every
 * message in {@link messages} is rendered as its own toast, stacked on top
 * of one another (most recent at the bottom) so multiple simultaneous
 * errors are all visible at once rather than one overwriting another.
 * {@link baseOffset} shifts the whole stack up, so a second `ErrorToast`
 * instance elsewhere on the page (e.g. one for form errors and one for
 * backend errors) can be stacked above this one instead of overlapping it.
 */
@Component({
  selector: 'app-error-toast',
  styleUrl: './error-toast.scss',
  templateUrl: './error-toast.html',
})
export class ErrorToast {
  /** The error messages to display. Nothing is rendered while this is empty. */
  readonly messages = input<readonly string[]>([]);

  /** Zero-based stacking slot added ahead of every message, for when more than one `ErrorToast` instance can be visible at once. */
  readonly baseOffset = input(0);

  /** Emitted with the dismissed message's index in {@link messages} when its close button is clicked. */
  readonly dismissed = output<number>();
}
