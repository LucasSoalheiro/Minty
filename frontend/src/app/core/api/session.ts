import { Injectable, computed, signal } from '@angular/core';
import { UserDto } from './api';

const KEY = 'minty.session';

interface StoredSession {
  token: string;
  user: UserDto | null;
}

/**
 * Holds the access token and the signed-in user.
 * "Keep me signed in" persists to localStorage; otherwise sessionStorage (ends with the tab).
 * The refresh token lives in an httpOnly cookie set by the backend.
 */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly _token = signal<string | null>(null);
  private readonly _user = signal<UserDto | null>(null);
  private remember = false;

  readonly token = this._token.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._token() !== null);

  constructor() {
    this.restore();
  }

  start(token: string, remember: boolean): void {
    this.remember = remember;
    this._token.set(token);
    this.persist();
  }

  setToken(token: string): void {
    this._token.set(token);
    this.persist();
  }

  setUser(user: UserDto | null): void {
    this._user.set(user);
    this.persist();
  }

  clear(): void {
    this._token.set(null);
    this._user.set(null);
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  }

  private persist(): void {
    const token = this._token();
    if (!token) return;
    const value = JSON.stringify({ token, user: this._user() } satisfies StoredSession);
    (this.remember ? localStorage : sessionStorage).setItem(KEY, value);
    (this.remember ? sessionStorage : localStorage).removeItem(KEY);
  }

  private restore(): void {
    if (typeof localStorage === 'undefined') return;
    const fromLocal = localStorage.getItem(KEY);
    const raw = fromLocal ?? sessionStorage.getItem(KEY);
    if (!raw) return;
    try {
      const stored = JSON.parse(raw) as StoredSession;
      // Sessions saved by the old mock auth have no token: drop them
      if (typeof stored.token !== 'string' || !stored.token) {
        this.clear();
        return;
      }
      this.remember = fromLocal !== null;
      this._token.set(stored.token);
      this._user.set(stored.user);
    } catch {
      this.clear();
    }
  }
}
