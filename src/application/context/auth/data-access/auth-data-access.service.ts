// AI assistance: developed by Ralf Andreas Vendel with GitHub Copilot (auto mode, GPT-6)
// assisting, then reviewed and tested by the team. See README.md#ai-usage.
//
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type { AuthUser } from '../domain/auth-user.model';

/** HTTP requests for the proposed first-party authentication API. */
@Injectable({ providedIn: 'root' })
export class AuthDataAccessService {
  /** HTTP client used to send credentialed requests to the backend. */
  private readonly http = inject(HttpClient);
  /** Base URL for first-party authentication endpoints. */
  private readonly authUrl = `${environment.apiBaseUrl}/auth`;

  /** Return the current account from the HttpOnly session cookie. */
  currentUser() {
    return this.http.get<AuthUser>(`${this.authUrl}/me`, { withCredentials: true });
  }

  /** Register and establish a session for a new account. */
  register(username: string, password: string) {
    return this.http.post<AuthUser>(
      `${this.authUrl}/register`,
      { username, password },
      { withCredentials: true },
    );
  }

  /** Authenticate and establish a session. */
  login(username: string, password: string) {
    return this.http.post<AuthUser>(
      `${this.authUrl}/login`,
      { username, password },
      { withCredentials: true },
    );
  }

  /** Revoke the current session. */
  logout() {
    return this.http.post<void>(`${this.authUrl}/logout`, {}, { withCredentials: true });
  }

  /** Change the password for the current session. */
  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<void>(
      `${this.authUrl}/password`,
      { current_password: currentPassword, new_password: newPassword },
      { withCredentials: true },
    );
  }
}
