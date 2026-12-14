import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL, ApiEnvelope, ApiError, UserDto } from '../api/api';
import { Session } from '../api/session';

export type SessionUser = UserDto;

/** Authentication against the Minty API (POST /login, POST /users, POST /logout, GET /users/me). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = inject(Session);

  readonly user = this.session.user;
  readonly isAuthenticated = this.session.isAuthenticated;

  async login(email: string, password: string, remember: boolean): Promise<SessionUser> {
    try {
      const res = await firstValueFrom(
        this.http.post<ApiEnvelope<{ access_token: string }>>(`${API_URL}/login`, {
          email: email.trim().toLowerCase(),
          password,
        }),
      );
      this.session.start(res.data.access_token, remember);
      return await this.loadMe();
    } catch (error) {
      this.session.clear();
      throw ApiError.from(error);
    }
  }

  async register(name: string, email: string, password: string): Promise<void> {
    try {
      await firstValueFrom(
        this.http.post(`${API_URL}/users`, { name: name.trim(), email: email.trim().toLowerCase(), password }),
      );
    } catch (error) {
      throw ApiError.from(error);
    }
  }

  /** Refreshes the signed-in user's profile. */
  async loadMe(): Promise<SessionUser> {
    const res = await firstValueFrom(this.http.get<ApiEnvelope<UserDto>>(`${API_URL}/users/me`));
    this.session.setUser(res.data);
    return res.data;
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API_URL}/logout`, {}));
    } catch {
      // Session may already be gone on the server: sign out locally anyway
    } finally {
      this.session.clear();
    }
  }
}
