// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { NgOptimizedImage } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject } from '@angular/core';

/** How far the scenes have come at one scroll position, each value from 0 to 1. */
export interface ParallaxProgress {
  /** Movement of the first scene. */
  night: number;
  /** Movement of the forest scene. */
  forest: number;
  /** Opacity of the forest scene. */
  forestOpacity: number;
}

/**
 * Scene progress for a scroll position, matching the animation ranges in the component's styles.
 *
 * @param scrollY Scrolled distance in pixels.
 * @param viewport Viewport height in pixels.
 * @param maxScroll Largest possible scroll distance in pixels.
 */
export function parallaxProgress(
  scrollY: number,
  viewport: number,
  maxScroll: number,
): ParallaxProgress {
  const between = (start: number, end: number) =>
    end > start ? Math.min(Math.max((scrollY - start) / (end - start), 0), 1) : 1;
  return {
    night: between(0, 0.6 * viewport),
    forest: between(0.5 * viewport, maxScroll),
    forestOpacity: between(0.5 * viewport, 0.7 * viewport),
  };
}

/**
 * Two decorative night scenes behind the page: the intro's landscape, then the feed's forest.
 *
 * CSS scroll-driven animations move the layers. Browsers without them get the same movement from a
 * scroll listener, and with reduced motion the first scene stays still.
 */
@Component({
  selector: 'app-parallax-background',
  imports: [NgOptimizedImage],
  template: `
    <div class="parallax" [class.scripted]="scripted" aria-hidden="true">
      @for (scene of scenes; track scene.name) {
        <div class="scene {{ scene.name }}">
          @for (layer of scene.layers; track layer) {
            <div class="layer {{ layer }}">
              <img [ngSrc]="'parallax/' + layer + '.svg'" alt="" fill priority />
            </div>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './parallax-background.component.scss',
})
export class ParallaxBackground {
  /** Scenes in scroll order, with image layers from back to front; names match the CSS classes. */
  protected readonly scenes = [
    { name: 'night', layers: ['sky', 'ridge-far', 'ridge-near', 'pines'] },
    { name: 'forest', layers: ['lake', 'mist', 'shore', 'fireflies', 'front-trees'] },
  ] as const;

  /** Whether script has to move the layers, because the browser's CSS cannot. */
  protected readonly scripted =
    typeof CSS !== 'undefined' &&
    !CSS.supports('animation-timeline: scroll()') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Report scene progress to the styles, at most once per frame, when script moves the layers. */
  constructor() {
    if (!this.scripted) return;
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let frame = 0;
    const update = () => {
      frame = 0;
      const viewport = window.innerHeight;
      const maxScroll = document.documentElement.scrollHeight - viewport;
      const progress = parallaxProgress(window.scrollY, viewport, maxScroll);
      host.style.setProperty('--parallax-night', String(progress.night));
      host.style.setProperty('--parallax-forest', String(progress.forest));
      host.style.setProperty('--parallax-forest-opacity', String(progress.forestOpacity));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    inject(DestroyRef).onDestroy(() => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    });
    schedule();
  }
}
