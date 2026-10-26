// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting; Sander Sirge's error-handling, styling and animation changes made with Claude
// (Anthropic). Reviewed and tested by the team. See README.md#ai-usage.
//
import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AuthPanel } from './auth-panel.component';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthActionsService } from '../state/auth-actions.service';
import { NotificationViewport } from '../../../shared/ui/notifications/notification-viewport.component';

/** Longest the exit animation may hold the modal open before it closes anyway. */
const CLOSE_FALLBACK_MS = 300;

/** Native true modal anchored beneath the navbar account button, with browser focus containment. */
@Component({
  selector: 'app-account-dialog',
  imports: [AuthPanel, NotificationViewport],
  template: `
    <dialog
      #dialog
      tabindex="-1"
      aria-labelledby="account-heading"
      aria-describedby="account-description"
      (keydown.escape)="close()"
      (keydown)="containFocus($event)"
      (close)="onClose()"
      (cancel)="$event.preventDefault(); close()"
      (click)="outside($event)"
    >
      <header>
        <h2 id="account-heading">Account</h2>
        <button
          type="button"
          class="danger"
          autofocus
          aria-label="Close account dialog"
          (click)="close()"
        >
          ✕
        </button>
      </header>
      <p id="account-description">Manage your sign-in, registration and password.</p>
      @if (opened()) {
        <!-- Inline in the dialog's top layer: errors show at the modal's depth, never over the form. -->
        <app-notification-viewport class="inline" />
        <app-auth-panel />
      }
    </dialog>
  `,
  styleUrl: './account-dialog.component.scss',
})
export class AccountDialog {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private trigger: HTMLElement | null = null;
  /** Whether the exit animation is running, so repeated dismissals close only once. */
  private closing = false;
  /** Drives form mounting so sensitive credentials are discarded when dismissed. */
  readonly opened = signal(false);
  /** Communicates top-layer ownership to the shell notification viewport. */
  readonly openedChange = output<boolean>();

  /** Only successful account actions close the modal; failures stay open so the user can retry. */
  constructor() {
    inject(AuthActionsService)
      .actionCompleted.pipe(takeUntilDestroyed())
      .subscribe((result) => {
        if (result.kind === 'info' && this.opened()) this.close();
      });
    inject(DestroyRef).onDestroy(() => {
      if (this.opened()) this.finishClose();
    });
  }

  /** Open beneath the triggering account icon without taking over account actions. */
  open(trigger: HTMLElement): void {
    if (this.opened()) return;
    this.trigger = trigger;
    const bounds = trigger.getBoundingClientRect();
    this.host.nativeElement.style.setProperty('--account-top', `${bounds.bottom + 8}px`);
    this.opened.set(true);
    this.openedChange.emit(true);
    this.dialog().nativeElement.showModal();
  }

  /** Dismiss the modal after its exit animation; native dialog owns focus trapping. */
  close(): void {
    const dialog = this.dialog().nativeElement;
    if (!this.opened()) {
      dialog.close();
      return;
    }
    if (this.closing) return;
    this.closing = true;
    dialog.classList.add('closing');
    // Environments without the Web Animations API (or with no exit animation) close at once.
    const animations = typeof dialog.getAnimations === 'function' ? dialog.getAnimations() : [];
    if (animations.length === 0) {
      this.finishClose();
      return;
    }
    // Whichever comes first: the animation ends, or the fallback fires (paused/hidden tabs).
    const finish = () => {
      if (this.closing) this.finishClose();
    };
    void Promise.all(animations.map((animation) => animation.finished)).then(finish, finish);
    setTimeout(finish, CLOSE_FALLBACK_MS);
  }

  /** Close the native dialog immediately and reset the modal state. */
  private finishClose(): void {
    const dialog = this.dialog().nativeElement;
    this.closing = false;
    dialog.classList.remove('closing');
    dialog.close();
    this.onClose();
  }

  /** Reset only form lifecycle and restore the originating button's focus. */
  protected onClose(): void {
    if (!this.opened()) return;
    this.opened.set(false);
    this.openedChange.emit(false);
    this.trigger?.focus();
  }

  /** Backdrop clicks target the dialog, but padding/interior clicks must not close it. */
  protected outside(event: MouseEvent): void {
    if (event.target !== this.dialog().nativeElement) return;
    const bounds = this.dialog().nativeElement.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    )
      this.close();
  }

  /** Keep Tab/Shift+Tab inside the modal rather than allowing browser-chrome focus at boundaries. */
  protected containFocus(event: Event): void {
    if (!(event instanceof KeyboardEvent) || event.key !== 'Tab') return;
    const dialog = this.dialog().nativeElement;
    const controls = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((control) => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls.at(-1);
    const active = document.activeElement;
    if (!first || !last) {
      event.preventDefault();
      dialog.focus();
    } else if (event.shiftKey && (active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || active === dialog)) {
      event.preventDefault();
      first.focus();
    }
  }
}
