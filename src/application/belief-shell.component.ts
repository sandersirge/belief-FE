// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting. See README.md#ai-usage.
//
import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { BeliefNavbar } from './shared/ui/navbar/belief-navbar.component';
import { NotificationViewport } from './shared/ui/notifications/notification-viewport.component';
import { inject } from '@angular/core';
import { AuthActionsService } from './context/auth/state/auth-actions.service';
import { ErrorToast } from './shared/ui/error-toast/error-toast.component';

/**
 * Root component of the application.
 *
 * Renders the page shell and the `<router-outlet>` that feature routes are
 * projected into. It deliberately contains no feature logic — that belongs in
 * routed components under `src/application/context/`.
 */
@Component({
  imports: [RouterOutlet, BeliefNavbar, NotificationViewport, ErrorToast],
  selector: 'app-belief-shell',
  styleUrl: './belief-shell.component.scss',
  templateUrl: './belief-shell.component.html',
})
export class BeliefShell {
  /** Bootstrap restoration independently of opening the account form. */
  protected readonly auth = inject(AuthActionsService);
  /** Prevent duplicate notification viewports beneath the native modal top layer. */
  protected readonly accountOpen = signal(false);
}
