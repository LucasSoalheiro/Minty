import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, firstValueFrom } from 'rxjs';
import { API_URL, AccountDto, ApiEnvelope, ApiError, CategoryDto, TransactionDto } from '../api/api';

export interface MovementInput {
  amount: number;
  categoryId: string;
  description?: string | null;
}

export interface TransferInput extends MovementInput {
  toAccountId: string;
}

/**
 * Accounts, categories and transactions from the Minty API.
 * Accounts and categories are cached as signals shared by every dashboard page;
 * call `refresh()` after a change.
 */
@Injectable({ providedIn: 'root' })
export class FinanceService {
  private readonly http = inject(HttpClient);

  private readonly _accounts = signal<AccountDto[]>([]);
  private readonly _categories = signal<CategoryDto[]>([]);
  private readonly _loaded = signal(false);
  private readonly _error = signal<string | null>(null);

  readonly accounts = this._accounts.asReadonly();
  readonly categories = this._categories.asReadonly();
  readonly loaded = this._loaded.asReadonly();
  readonly error = this._error.asReadonly();

  readonly activeAccounts = computed(() => this._accounts().filter((a) => a.isActive));
  readonly inactiveAccounts = computed(() => this._accounts().filter((a) => !a.isActive));
  readonly activeCategories = computed(() => this._categories().filter((c) => c.isActive));
  readonly inactiveCategories = computed(() => this._categories().filter((c) => !c.isActive));
  readonly categoryName = computed(() => {
    const map = new Map(this._categories().map((c) => [c.id, c.name]));
    return (id: string) => map.get(id) ?? 'Uncategorized';
  });

  /** Loads accounts and categories once (or again with force). */
  async ensureLoaded(force = false): Promise<void> {
    if (this._loaded() && !force) return;
    try {
      const [accounts, categories] = await Promise.all([
        this.get<AccountDto[]>('/accounts'),
        this.get<CategoryDto[]>('/categories'),
      ]);
      this._accounts.set(accounts);
      this._categories.set(categories);
      this._error.set(null);
      this._loaded.set(true);
    } catch (error) {
      this._error.set(ApiError.from(error).message);
    }
  }

  refresh(): Promise<void> {
    return this.ensureLoaded(true);
  }

  /** Clears cached data (on sign-out). */
  reset(): void {
    this._accounts.set([]);
    this._categories.set([]);
    this._loaded.set(false);
  }

  /* ---------- Accounts ---------- */
  createAccount(name: string, balance: number) {
    return this.mutate(this.http.post(`${API_URL}/accounts`, { name: name.trim(), balance }));
  }

  renameAccount(id: string, name: string) {
    return this.mutate(this.http.patch(`${API_URL}/accounts/${id}`, { name: name.trim() }));
  }

  deactivateAccount(id: string) {
    return this.mutate(this.http.delete(`${API_URL}/accounts/${id}`));
  }

  deposit(accountId: string, input: MovementInput) {
    return this.mutate(this.http.post(`${API_URL}/accounts/${accountId}/deposit`, body(input)));
  }

  withdraw(accountId: string, input: MovementInput) {
    return this.mutate(this.http.post(`${API_URL}/accounts/${accountId}/withdraw`, body(input)));
  }

  transfer(fromAccountId: string, input: TransferInput) {
    return this.mutate(
      this.http.post(`${API_URL}/accounts/${fromAccountId}/transfer`, { ...body(input), toAccountId: input.toAccountId }),
    );
  }

  /** Statement of one account, newest first. (Filtering happens in the UI: the API's ?status= is broken.) */
  async transactions(accountId: string): Promise<TransactionDto[]> {
    try {
      const list = await this.get<TransactionDto[]>(`/accounts/${accountId}/transactions`);
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    } catch (error) {
      throw ApiError.from(error);
    }
  }

  /** Transactions of several accounts merged, newest first. */
  async allTransactions(accountIds: string[]): Promise<TransactionDto[]> {
    const lists = await Promise.all(accountIds.map((id) => this.transactions(id)));
    return lists.flat().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /* ---------- Categories ---------- */
  createCategory(name: string, description: string | null) {
    return this.mutate(this.http.post(`${API_URL}/categories`, { name: name.trim(), description: description?.trim() || null }));
  }

  updateCategory(id: string, name: string, description: string | null) {
    return this.mutate(
      this.http.patch(`${API_URL}/categories/${id}`, { name: name.trim(), description: description?.trim() || null }),
    );
  }

  deactivateCategory(id: string) {
    return this.mutate(this.http.delete(`${API_URL}/categories/${id}`));
  }

  /* ---------- Profile ---------- */
  updateName(currentEmail: string, name: string) {
    return this.mutate(
      this.http.patch(`${API_URL}/users/name`, { name: name.trim() }, { params: { email: currentEmail } }),
      false,
    );
  }

  updateEmail(email: string, password: string) {
    return this.mutate(this.http.patch(`${API_URL}/users/email`, { email: email.trim().toLowerCase(), password }), false);
  }

  updatePassword(currentEmail: string, oldPassword: string, newPassword: string) {
    return this.mutate(
      this.http.patch(`${API_URL}/users/password`, { oldPassword, newPassword }, { params: { email: currentEmail } }),
      false,
    );
  }

  /* ---------- Helpers ---------- */
  private async get<T>(path: string): Promise<T> {
    const res = await firstValueFrom(this.http.get<ApiEnvelope<T>>(`${API_URL}${path}`));
    return res.data;
  }

  /** Runs a write call, maps errors to ApiError and refreshes the cache. */
  private async mutate(request: Observable<unknown>, refresh = true): Promise<void> {
    try {
      await firstValueFrom(request, { defaultValue: null });
    } catch (error) {
      throw ApiError.from(error);
    }
    if (refresh) await this.refresh();
  }
}

function body(input: MovementInput) {
  return {
    amount: input.amount,
    categoryId: input.categoryId,
    description: input.description?.trim() || null,
  };
}
