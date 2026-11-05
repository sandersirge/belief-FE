// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { Component, DestroyRef, inject, signal } from '@angular/core';

/** Scroll distance, in viewport heights, after which the first parallax scene has gone. */
export const SCROLL_TOP_VISIBLE_AFTER_VIEWPORTS = 0.7;

/** Button that returns to the top of the page, shown once the first parallax scene has gone. */
@Component({
  selector: 'app-scroll-top-button',
  template: `
    @if (visible()) {
      <button
        type="button"
        aria-label="Scroll to top"
        animate.enter="scroll-top-enter"
        animate.leave="scroll-top-leave"
        (click)="scrollToTop()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 19V5M5 12l7-7 7 7" />
        </svg>
      </button>
    }
  `,
  styleUrl: './scroll-top-button.component.scss',
})
export class ScrollTopButton {
  /** Whether the page has scrolled past the first parallax scene. */
  protected readonly visible = signal(false);

  /** Follow the scroll position for as long as the button exists. */
  constructor() {
    const update = () =>
      this.visible.set(window.scrollY > window.innerHeight * SCROLL_TOP_VISIBLE_AFTER_VIEWPORTS);
    window.addEventListener('scroll', update, { passive: true });
    inject(DestroyRef).onDestroy(() => window.removeEventListener('scroll', update));
    update();
  }

  /** Return to the top of the page, without the glide when motion is reduced. */
  protected scrollToTop(): void {
    const reduceMotion =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }
}
