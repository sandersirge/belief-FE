// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { SplashState } from '../../../shared/ui/splash/splash-state.service';

/** Milliseconds before the next letter starts to fade in. */
export const INTRO_TYPING_INTERVAL_MS = 65;
/** Scroll distance, in viewport heights, at which the intro has faded out and rewinds. */
export const INTRO_REWIND_VIEWPORTS = 0.32;

/**
 * Text over the first parallax scene, fading in letter by letter whenever the page returns to it.
 *
 * Every row keeps its full size while appearing, so the layout never shifts, and assistive technology
 * always reads the complete text.
 */
@Component({
  selector: 'app-feed-intro',
  imports: [NgTemplateOutlet],
  template: `
    <ng-template #rowText let-row>
      <span class="visually-hidden">{{ row.text }}</span>
      <span aria-hidden="true">
        @for (letter of row.letters; track $index) {
          <span class="letter" [class.shown]="letter.shown" [textContent]="letter.character"></span>
        }
      </span>
    </ng-template>

    <div class="intro">
      <div class="intro-text">
        @for (row of typedRows(); track $index; let first = $first) {
          @if (first) {
            <h2>
              <ng-container *ngTemplateOutlet="rowText; context: { $implicit: row }" />
            </h2>
          } @else {
            <p>
              <ng-container *ngTemplateOutlet="rowText; context: { $implicit: row }" />
            </p>
          }
        }
        <svg
          class="scroll-arrow"
          [class.shown]="finished()"
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 4v15M5 12l7 7 7-7" />
        </svg>
      </div>
    </div>
  `,
  styleUrl: './feed-intro.component.scss',
})
export class FeedIntro {
  /** Tells when the loading screen has gone, so typing can start. */
  private readonly splash = inject(SplashState);
  /** Number of letters shown so far across all rows. */
  private readonly typedCharacters = signal(0);
  /** Whether the scroll position is within the intro. */
  private readonly inIntro = signal(true);
  /** Text rows from top to bottom; the first is the heading. */
  readonly rows = input.required<readonly string[]>();

  /** Each row split into letters, marking those that have faded in so far. */
  protected readonly typedRows = computed(() => {
    let remaining = this.typedCharacters();
    return this.rows().map((text) => {
      const letters = Array.from(text).map((character, index) => ({
        character,
        shown: index < remaining,
      }));
      remaining = Math.max(0, remaining - letters.length);
      return { text, letters };
    });
  });

  /** Whether every row has appeared, which brings in the scroll arrow. */
  protected readonly finished = computed(
    () => this.typedCharacters() >= Array.from(this.rows().join('')).length,
  );

  /** Reveal letters while the intro is showing, and rewind once it has been scrolled away. */
  constructor() {
    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      clearInterval(timer);
      timer = undefined;
    };
    const total = computed(() => Array.from(this.rows().join('')).length);
    const reduceMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

    effect(() => {
      const active = !this.splash.visible() && this.inIntro();
      const length = total();
      untracked(() => {
        stop();
        if (!active && this.splash.visible()) return;
        if (!active) {
          this.typedCharacters.set(0);
        } else if (reduceMotion) {
          this.typedCharacters.set(length);
        } else {
          timer = setInterval(() => {
            this.typedCharacters.update((count) => count + 1);
            if (this.typedCharacters() >= length) stop();
          }, INTRO_TYPING_INTERVAL_MS);
        }
      });
    });

    const onScroll = () =>
      this.inIntro.set(window.scrollY < window.innerHeight * INTRO_REWIND_VIEWPORTS);
    window.addEventListener('scroll', onScroll, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      stop();
      window.removeEventListener('scroll', onScroll);
    });
  }
}
