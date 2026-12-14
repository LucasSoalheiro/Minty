import { Injectable, computed, signal } from '@angular/core';
import { DEV_USERS, DevUser } from './dev-users';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

export class AuthError extends Error {
  constructor(
    readonly code: 'invalid-credentials' | 'email-taken',
    message: string,
  ) {
    super(message);
  }
}

const SESSION_KEY = 'minty.session';
const REGISTERED_KEY = 'minty.dev.registered-users';
/** Simula a latência da rede para que os estados de carregamento sejam visíveis. */
const FAKE_LATENCY_MS = 650;

/**
 * Autenticação MOCK, usada até a integração com a API (POST /login, POST /users).
 * A interface pública (login/register/logout/user) já foi pensada para que a
 * troca por chamadas HTTP reais não altere os componentes.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly _user = signal<SessionUser | null>(this.restoreSession());

  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null);

  async login(email: string, password: string, remember: boolean): Promise<SessionUser> {
    await delay(FAKE_LATENCY_MS);

    const match = this.allUsers().find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
    );
    if (!match) {
      throw new AuthError('invalid-credentials', 'Incorrect email or password.');
    }

    const user: SessionUser = { id: match.id, name: match.name, email: match.email };
    this.persistSession(user, remember);
    this._user.set(user);
    return user;
  }

  async register(name: string, email: string, password: string): Promise<void> {
    await delay(FAKE_LATENCY_MS);

    const normalized = email.trim().toLowerCase();
    if (this.allUsers().some((u) => u.email.toLowerCase() === normalized)) {
      throw new AuthError('email-taken', 'An account with this email already exists.');
    }

    const registered = this.registeredUsers();
    registered.push({ id: crypto.randomUUID(), name: name.trim(), email: normalized, password });
    localStorage.setItem(REGISTERED_KEY, JSON.stringify(registered));
  }

  logout(): void {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    this._user.set(null);
  }

  private allUsers(): DevUser[] {
    return [...DEV_USERS, ...this.registeredUsers()];
  }

  private registeredUsers(): DevUser[] {
    try {
      return JSON.parse(localStorage.getItem(REGISTERED_KEY) ?? '[]') as DevUser[];
    } catch {
      return [];
    }
  }

  private persistSession(user: SessionUser, remember: boolean): void {
    const storage = remember ? localStorage : sessionStorage;
    (remember ? sessionStorage : localStorage).removeItem(SESSION_KEY);
    storage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  private restoreSession(): SessionUser | null {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SESSION_KEY) ?? sessionStorage.getItem(SESSION_KEY);
    try {
      return raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      return null;
    }
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
