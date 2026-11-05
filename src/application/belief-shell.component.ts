// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting and Sander Sirge's loading screen and parallax background
// made with Claude (Anthropic). See README.md#ai-usage.
//
import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BeliefNavbar } from './shared/ui/navbar/belief-navbar.component';
import { NotificationViewport } from './shared/ui/notifications/notification-viewport.component';
import { AuthActionsService } from './context/auth/state/auth-actions.service';
import { ErrorToast } from './shared/ui/error-toast/error-toast.component';
import { ParallaxBackground } from './shared/ui/parallax/parallax-background.component';
import { ScrollTopButton } from './shared/ui/scroll-top/scroll-top-button.component';
import { SplashScreen } from './shared/ui/splash/splash-screen.component';
import { SplashState } from './shared/ui/splash/splash-state.service';

/** Shortest time the loading screen stays up, so its text animation can finish. */
export const SPLASH_MIN_DURATION_MS = 1200;

/**
 * Root component of the application.
 *
 * Renders the page shell and the `<router-outlet>` that feature routes are
 * projected into. It deliberately contains no feature logic — that belongs in
 * routed components under `src/application/context/`.
 */
@Component({
  imports: [
    RouterOutlet,
    BeliefNavbar,
    NotificationViewport,
    ErrorToast,
    ParallaxBackground,
    ScrollTopButton,
    SplashScreen,
  ],
  selector: 'app-belief-shell',
  styleUrl: './belief-shell.component.scss',
  templateUrl: './belief-shell.component.html',
})
export class BeliefShell {
  /** Bootstrap restoration independently of opening the account form. */
  protected readonly auth = inject(AuthActionsService);
  /** Prevent duplicate notification viewports beneath the native modal top layer. */
  protected readonly accountOpen = signal(false);
  /** Whether the minimum loading-screen time has passed. */
  private readonly minimumElapsed = signal(false);
  /** Loading screen stays until the session is known and its animation has had time to play. */
  protected readonly splashVisible = computed(() => !(this.auth.ready() && this.minimumElapsed()));

  /** Start the minimum loading-screen timer for this page load. */
  constructor() {
    const timer = setTimeout(() => this.minimumElapsed.set(true), SPLASH_MIN_DURATION_MS);
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
    const splashState = inject(SplashState);
    effect(() => splashState.visible.set(this.splashVisible()));
  }
}
