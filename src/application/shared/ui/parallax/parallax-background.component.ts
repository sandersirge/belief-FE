// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { NgOptimizedImage } from '@angular/common';
import { Component } from '@angular/core';

/** Two decorative night scenes behind the page: the intro's landscape, then the feed's forest. */
@Component({
  selector: 'app-parallax-background',
  imports: [NgOptimizedImage],
  template: `
    <div class="parallax" aria-hidden="true">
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
}
