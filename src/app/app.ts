import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/**
 * Root component of the application.
 *
 * Renders the page shell and the `<router-outlet>` that feature routes are
 * projected into. It deliberately contains no feature logic — that belongs in
 * routed components under `src/app/features/`.
 */
@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  /** Application name shown in the shell heading. */
  protected readonly title = signal('FE');
}
