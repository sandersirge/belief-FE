// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { Component, DestroyRef, ElementRef, afterNextRender, inject, signal } from '@angular/core';

/** Bottom part of the viewport the title must clear before it appears. */
export const FEED_TITLE_ROOT_MARGIN = '0px 0px -15% 0px';

/**
 * Heading above the feed, which fades in while rising into place once it has scrolled far enough up.
 *
 * Scrolling only triggers the animation, which then runs on its own. It plays again after the page
 * has returned above the title, but not when the title leaves through the top of the viewport.
 */
@Component({
  selector: 'app-feed-title',
  template: `<h2 [class.shown]="shown()">Your Feed</h2>`,
  styleUrl: './feed-title.component.scss',
})
export class FeedTitle {
  /** Whether the title has reached its place. */
  protected readonly shown = signal(false);

  /** Watch the title's position for as long as it exists. */
  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') {
        this.shown.set(true);
        return;
      }
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) this.shown.set(true);
          else if (entry.boundingClientRect.top > 0) this.shown.set(false);
        },
        { rootMargin: FEED_TITLE_ROOT_MARGIN },
      );
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
