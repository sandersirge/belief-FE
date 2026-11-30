// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting; Sander Sirge's requirement checklists made with Claude (Anthropic) and taken-username
// field error with Claude Code. Reviewed and tested by the team. See README.md#ai-usage.
//
import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthActionsService } from '../state/auth-actions.service';
import type { AuthMode } from './auth-mode.model';
import { passwordPolicy } from '../domain/password-policy.validator';
import {
  PASSWORD_REQUIREMENTS,
  USERNAME_REQUIREMENTS,
  requirementsValidator,
} from '../domain/credential-requirements';
import { RequirementChecklist } from './requirement-checklist.component';
const newPasswordValidators = [Validators.required, passwordPolicy];
const usernamePolicy = requirementsValidator(USERNAME_REQUIREMENTS, 'pattern');

/** Accessible login, registration, password-change, and logout controls. */
@Component({
  selector: 'app-auth-panel',
  imports: [ReactiveFormsModule, RequirementChecklist],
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

  /** Registration username rules shown in the live checklist. */
  protected readonly usernameRequirements = USERNAME_REQUIREMENTS;
  /** Registration password rules shown in the live checklist. */
  protected readonly passwordRequirements = PASSWORD_REQUIREMENTS;
  /** Live username value driving its checklist. */
  protected readonly usernameValue = toSignal(this.credentials.controls.username.valueChanges, {
    initialValue: '',
  });
  /** Live password value driving its checklist. */
  protected readonly passwordValue = toSignal(this.credentials.controls.password.valueChanges, {
    initialValue: '',
  });
  /** Whether registration rejected the name still in the field; editing it hides the error. */
  protected readonly usernameTaken = computed(() => {
    const taken = this.auth.takenUsername();
    return this.mode() === 'register' && taken !== null && taken === this.usernameValue().trim();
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
      mode === 'register' ? [Validators.required, usernamePolicy] : [Validators.required],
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
