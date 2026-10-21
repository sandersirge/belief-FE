// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthActionsService } from '../state/auth-actions.service';
import type { AuthMode } from './auth-mode.model';
import { passwordPolicy } from '../domain/password-policy.validator';
const newPasswordValidators = [Validators.required, passwordPolicy];

/** Accessible login, registration, password-change, and logout controls. */
@Component({
  selector: 'app-auth-panel',
  imports: [ReactiveFormsModule],
  styleUrl: './auth-panel.component.scss',
  templateUrl: './auth-panel.component.html',
})
export class AuthPanel {
  /** Authentication state and account actions used by the panel. */
  protected readonly auth = inject(AuthActionsService);
  /** Builds the typed, non-nullable account forms. */
  private readonly formBuilder = inject(FormBuilder);
  /** Selects whether the user is signing in, registering, or changing a password. */
  protected readonly mode = signal<AuthMode>('login');
  /** Whether the new password was rejected because it matches the current one. */
  protected readonly passwordMismatch = signal(false);

  /** Typed controls shared by the account forms. */
  protected readonly credentials = this.formBuilder.nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
    currentPassword: ['', Validators.required],
    newPassword: ['', newPasswordValidators],
  });

  /**
   * Select a form mode and clear input and feedback from the previous mode.
   *
   * @param mode - The form to display.
   */
  protected setMode(mode: AuthMode): void {
    this.auth.clearFeedback();
    this.passwordMismatch.set(false);
    this.credentials.reset();
    this.credentials.controls.username.setValidators(
      mode === 'register'
        ? [Validators.required, Validators.pattern(/^[A-Za-z0-9_]{3,32}$/)]
        : [Validators.required],
    );
    this.credentials.controls.password.setValidators(
      mode === 'register' ? newPasswordValidators : [Validators.required],
    );
    this.credentials.controls.username.updateValueAndValidity();
    this.credentials.controls.password.updateValueAndValidity();
    this.mode.set(mode);
  }

  /** Validate the active form and delegate the request to authentication state. */
  protected submit(): void {
    this.passwordMismatch.set(false);
    if (this.mode() === 'password') {
      const { currentPassword, newPassword } = this.credentials.getRawValue();
      if (
        this.credentials.controls.currentPassword.invalid ||
        this.credentials.controls.newPassword.invalid
      ) {
        this.credentials.markAllAsTouched();
        return;
      }
      if (currentPassword === newPassword) {
        this.passwordMismatch.set(true);
        return;
      }
      this.auth.changePassword(currentPassword, newPassword);
      this.credentials.controls.currentPassword.reset();
      this.credentials.controls.newPassword.reset();
      return;
    }

    const { username, password } = this.credentials.getRawValue();
    this.credentials.controls.username.setValue(username.trim());
    if (this.credentials.controls.username.invalid || this.credentials.controls.password.invalid) {
      this.credentials.controls.username.markAsTouched();
      this.credentials.controls.password.markAsTouched();
      return;
    }
    if (this.mode() === 'register') {
      this.auth.register(username.trim(), password);
    } else {
      this.auth.login(username.trim(), password);
    }
    this.credentials.controls.password.reset();
  }
}
