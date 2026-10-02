import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Root component of the application.
 *
 * Renders the page shell and the `<router-outlet>` that feature routes are
 * projected into. It deliberately contains no feature logic — that belongs in
 * routed components under `src/application/context/`.
 */
@Component({
  imports: [RouterOutlet],
  selector: 'app-belief-shell',
  styleUrl: './belief-shell.scss',
  templateUrl: './belief-shell.html',
})
export class BeliefShell {
  /** Application name shown in the shell heading. */
  protected readonly appName = signal('Belief Reddit');
}
