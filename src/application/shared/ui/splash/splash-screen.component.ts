// AI assistance: written by Sander Sirge with Claude (Anthropic), then reviewed and tested by the
// developer. See README.md#ai-usage.
//
import { Component } from '@angular/core';

/** Decorative full-viewport brand screen; the shell marks its content `aria-busy` meanwhile. */
@Component({
  selector: 'app-splash-screen',
  template: `
    <div class="splash" aria-hidden="true">
      <h1 class="title">
        @for (letter of letters; track $index) {
          <span class="letter" [style.--i]="$index">{{ letter }}</span>
        }
      </h1>
      <p class="slogan">{{ slogan }}</p>
      <div class="bar"></div>
    </div>
  `,
  styleUrl: './splash-screen.component.scss',
})
export class SplashScreen {
  /** Brand name, split so each character can animate in on its own delay. */
  protected readonly letters = Array.from('Belief Reddit');
  /** Tagline revealed beneath the brand name. */
  protected readonly slogan = 'Your beliefs, voted on.';
}
