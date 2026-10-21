// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { Component, inject, output } from '@angular/core';
import { AccountDialog } from '../../../context/auth/ui/account-dialog.component';
import { SessionStore } from '../../../context/auth/state/session-store.service';

/** Centered application brand with a right-aligned accessible account entry point. */
@Component({
  selector: 'app-belief-navbar',
  imports: [AccountDialog],
  template: `
    <nav aria-label="Main navigation">
      <h1>Belief Reddit</h1>
      <button
        #account
        type="button"
        class="account-button"
        [attr.aria-label]="session.user() ? 'Open Account (signed in)' : 'Open Account'"
        aria-haspopup="dialog"
        [attr.aria-expanded]="dialog.opened()"
        (click)="dialog.open(account)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          @if (session.user()) {
            <path class="signed-in-tick" d="m5 12 4 4L19 6" />
          } @else {
            <circle cx="12" cy="8" r="4" />
            <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
          }
        </svg>
      </button>
    </nav>
    <app-account-dialog #dialog (openedChange)="accountOpened.emit($event)" />
  `,
  styles: `
    nav {
      display: grid;
      grid-template-columns: 3rem minmax(0, 1fr) 3rem;
      align-items: center;
      padding: 0.75rem 1rem;
      background: var(--color-surface);
      border-bottom: 1px solid var(--color-border);
    }
    h1 {
      grid-column: 2;
      text-align: center;
      font-size: clamp(1.2rem, 4vw, 1.8rem);
      margin: 0;
    }
    .account-button {
      grid-column: 3;
      width: 2.75rem;
      height: 2.75rem;
      padding: 0.5rem;
      color: var(--color-text);
      background: var(--color-bg);
      border: 1px solid #63749d;
      border-radius: 0.5rem;
      cursor: pointer;
    }
    .account-button:hover {
      background: var(--color-surface-alt);
      border-color: var(--color-accent);
    }
    .account-button:focus-visible {
      outline: 2px solid var(--color-accent);
      outline-offset: 2px;
    }
    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
    }
  `,
})
export class BeliefNavbar {
  /** Session identity also drives the restored-account icon. */
  protected readonly session = inject(SessionStore);
  /** Whether the account dialog currently owns the shared notification viewport. */
  readonly accountOpened = output<boolean>();
}
