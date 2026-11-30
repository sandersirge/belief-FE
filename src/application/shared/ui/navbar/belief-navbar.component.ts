// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting; Sander Sirge's logo glow made with Claude (Anthropic) and signed-in initial with Claude
// Code. Reviewed and tested by the team. See README.md#ai-usage.
//
import { Component, computed, inject, output } from '@angular/core';
import { AccountDialog } from '../../../context/auth/ui/account-dialog.component';
import { SessionStore } from '../../../context/auth/state/session-store.service';

/** Centered application brand with a right-aligned accessible account entry point. */
@Component({
  selector: 'app-belief-navbar',
  imports: [AccountDialog],
  template: `
    <nav aria-label="Main navigation">
      <h1><span class="brand" (pointermove)="trackGlow($event)">Belief Reddit</span></h1>
      <button
        #account
        type="button"
        class="account-button"
        [class.signed-in]="session.user()"
        [attr.aria-label]="accountLabel()"
        [title]="accountLabel()"
        aria-haspopup="dialog"
        [attr.aria-expanded]="dialog.opened()"
        (click)="dialog.open(account)"
      >
        @if (session.user(); as user) {
          <!-- The user's initial, like an avatar: it says who is signed in, not that something is done. -->
          <span class="account-initial" aria-hidden="true">{{ initial(user.username) }}</span>
        } @else {
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 22v-3a8 8 0 0 1 16 0v3" />
          </svg>
        }
      </button>
    </nav>
    <app-account-dialog #dialog (openedChange)="accountOpened.emit($event)" />
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 10;
      display: block;
    }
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
    .brand {
      position: relative;
      isolation: isolate;
      display: inline-block;
      margin-block: -0.15em;
      padding: 0.15em 0.5em;
      overflow: hidden;
      border-radius: 0.5rem;
    }
    /* A soft cyan circle at the cursor, clipped to the logo and fading in and out on hover. */
    .brand::before {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background: radial-gradient(
        circle 3rem at var(--glow-x, 50%) var(--glow-y, 50%),
        var(--color-accent-glow),
        transparent
      );
      opacity: 0;
      transition: opacity 0.3s var(--ease);
      pointer-events: none;
    }
    @media (hover: hover) {
      .brand:hover::before {
        opacity: 1;
      }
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
    .account-button.signed-in {
      padding: 0;
      color: var(--color-bg);
      background: var(--color-accent);
      border-color: var(--color-accent);
      border-radius: 50%;
    }
    .account-button.signed-in:hover {
      filter: brightness(1.15);
    }
    .account-initial {
      font-size: 1.2rem;
      font-weight: 700;
      line-height: 1;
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
  /** Says what the button opens, and who is signed in. */
  protected readonly accountLabel = computed(() => {
    const user = this.session.user();
    return user
      ? `Open Account: settings and sign out (signed in as ${user.username})`
      : 'Open Account to sign in or create an account';
  });

  /**
   * First character of a username, uppercased, for the signed-in avatar.
   *
   * @param username - The signed-in user's name.
   */
  protected initial(username: string): string {
    return Array.from(username)[0]?.toUpperCase() ?? '?';
  }
  /** Whether the account dialog currently owns the shared notification viewport. */
  readonly accountOpened = output<boolean>();

  /**
   * Move the logo's glow to the cursor.
   *
   * @param event - Pointer movement over the logo.
   */
  protected trackGlow(event: PointerEvent): void {
    const logo = event.currentTarget as HTMLElement;
    const bounds = logo.getBoundingClientRect();
    logo.style.setProperty('--glow-x', `${event.clientX - bounds.left}px`);
    logo.style.setProperty('--glow-y', `${event.clientY - bounds.top}px`);
  }
}
