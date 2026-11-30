// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting; Sander Sirge's taken-username field error made with Claude Code (Anthropic). Reviewed
// and tested by the team. See README.md#ai-usage.
//
import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import type { AuthActionResult } from './auth-action-result.model';
import { AuthDataAccessService } from '../data-access/auth-data-access.service';
import { SessionStore } from './session-store.service';
import type { AuthAction } from './auth-action.model';
import { credentialError, incorrectCurrentPassword } from './auth-error.util';

/** Orchestrates first-party account requests; synchronous viewer state belongs to SessionStore. */
@Injectable({ providedIn: 'root' })
export class AuthActionsService {
  /** Authentication API gateway used to manage the server-backed session. */
  private readonly dataAccess = inject(AuthDataAccessService);
  /** Session state independent of form and HTTP action lifecycles. */
  private readonly session = inject(SessionStore);
  /** Writable loading signal for account mutations. */
  private readonly loadingState = signal(false);
  /** Writable signal for the latest failed account action. */
  private readonly errorState = signal<string | null>(null);
  /** Writable signal for the latest successful account action. */
  private readonly messageState = signal<string | null>(null);
  /** Writable signal for the username the server last rejected as already taken. */
  private readonly takenUsernameState = signal<string | null>(null);
  private requestGeneration = 0;
  private readonly completed = new Subject<AuthActionResult>();

  /** Server outcomes of accepted account mutations; never emitted for local validation or restoration. */
  readonly actionCompleted = this.completed.asObservable();

  /** Changes even when a fresh login belongs to the same account. */
  readonly sessionRevision = this.session.revision;
  /** Synchronous invalidation for viewer-specific state and old sockets. */
  readonly sessionChanges = this.session.sessionChanges;

  /** The current account, or `null` when signed out. */
  readonly user = this.session.user;
  /** Whether an authentication request is in progress. */
  readonly loading = this.loadingState.asReadonly();
  /** Whether the initial cookie-session lookup has finished. */
  readonly ready = this.session.ready;
  /** A verified visitor state eligible for the feed's informational entry notice. */
  readonly confirmedSignedOut = this.session.confirmedSignedOut;
  /** A user-facing error for the latest failed authentication request. */
  readonly error = this.errorState.asReadonly();
  /** A user-facing confirmation for the latest successful account action. */
  readonly message = this.messageState.asReadonly();
  /**
   * The username registration last rejected as already taken, or `null`. The form shows this next to
   * the username field instead of as a general error, so the user sees it where they typed.
   */
  readonly takenUsername = this.takenUsernameState.asReadonly();

  /** Restore the account from the HttpOnly session cookie on service creation. */
  constructor() {
    const generation = this.requestGeneration;
    this.dataAccess.currentUser().subscribe({
      next: (user) => {
        if (generation !== this.requestGeneration) return;
        this.session.setSession(user);
      },
      error: (error: unknown) => {
        if (generation !== this.requestGeneration) return;
        // An expired/missing session is the normal signed-out state.
        this.session.setSession(null, error instanceof HttpErrorResponse && error.status === 401);
        if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
          this.errorState.set('Could not verify your session. Please retry by signing in.');
        }
      },
    });
  }

  /** Create an account and save the account returned by the server. */
  register(username: string, password: string): void {
    this.runUserRequest(
      () => this.dataAccess.register(username, password),
      'Could not create your account. Please try again.',
      'Your account is ready.',
      'register',
      username,
    );
  }

  /** Sign in and save the account returned by the server. */
  login(username: string, password: string): void {
    this.runUserRequest(
      () => this.dataAccess.login(username, password),
      'Username or password is incorrect.',
      'You are logged in.',
      'login',
    );
  }

  /** Sign out and clear local account state only after the server confirms. */
  logout(): void {
    const generation = this.beginRequest();
    this.dataAccess.logout().subscribe({
      next: () => {
        if (generation !== this.requestGeneration) return;
        this.session.setSession(null);
        this.finishRequest('You are logged out.');
      },
      error: () => {
        if (generation === this.requestGeneration) {
          this.failRequest('Could not log out. Please try again.');
        }
      },
    });
  }

  /** Change the password using the server-side current-password check. */
  changePassword(currentPassword: string, newPassword: string): void {
    const generation = this.beginRequest();
    this.dataAccess.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        if (generation === this.requestGeneration) {
          this.finishRequest('Your password has been changed.');
        }
      },
      error: (error: unknown) => {
        if (generation !== this.requestGeneration) return;
        if (error instanceof HttpErrorResponse && error.status === 401) {
          if (incorrectCurrentPassword(error)) {
            this.failRequest('Current password is incorrect. Check your current password.');
          } else {
            this.session.setSession(null);
            this.failRequest('Your session has expired. Please log in again.');
          }
        } else {
          this.failRequest(
            error instanceof HttpErrorResponse && error.status === 422
              ? 'New password must be 8–128 characters and include lowercase, uppercase, a number, and a symbol.'
              : 'Could not change your password. Please try again later.',
          );
        }
      },
    });
  }

  /** Clear the current success or error message. */
  clearFeedback(): void {
    this.errorState.set(null);
    this.messageState.set(null);
    this.takenUsernameState.set(null);
  }

  /**
   * Run a login or registration request.
   *
   * @param username - For registration, the requested name, so a 409 is shown on its field.
   */
  private runUserRequest(
    request: () => ReturnType<AuthDataAccessService['login']>,
    error: string,
    message: string,
    action: AuthAction,
    username?: string,
  ): void {
    const generation = this.beginRequest();
    request().subscribe({
      next: (user) => {
        if (generation !== this.requestGeneration) return;
        this.session.setSession(user);
        this.finishRequest(message);
      },
      error: (failure: unknown) => {
        if (generation !== this.requestGeneration) return;
        if (
          action === 'register' &&
          username !== undefined &&
          failure instanceof HttpErrorResponse &&
          failure.status === 409
        ) {
          this.session.markReady();
          this.loadingState.set(false);
          this.takenUsernameState.set(username);
          return;
        }
        this.failRequest(credentialError(failure, action, error));
      },
    });
  }

  /** Start an account request and clear feedback from earlier actions. */
  private beginRequest(): number {
    this.loadingState.set(true);
    this.clearFeedback();
    return ++this.requestGeneration;
  }

  /**
   * Finish a successful account action and expose its confirmation.
   *
   * @param message - Confirmation text to display.
   */
  private finishRequest(message: string): void {
    this.session.markReady();
    this.loadingState.set(false);
    this.errorState.set(null);
    this.messageState.set(message);
    this.completed.next({ kind: 'info', message });
  }

  /**
   * Finish a failed account action and expose its error.
   *
   * @param message - Error text to display.
   */
  private failRequest(message: string): void {
    this.session.markReady();
    this.loadingState.set(false);
    this.errorState.set(message);
    this.messageState.set(null);
    this.completed.next({ kind: 'error', message });
  }
}
