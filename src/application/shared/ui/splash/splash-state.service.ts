// AI assistance: written by Sander Sirge with Claude Code (Anthropic, Nov 2026), then reviewed and
// tested by the developer. See README.md#ai-usage.
//
import { Injectable, signal } from '@angular/core';

/** Shares whether the loading screen still covers the page, so entrance animations can wait. */
@Injectable({ providedIn: 'root' })
export class SplashState {
  /** Whether the loading screen is showing. */
  readonly visible = signal(true);
}
