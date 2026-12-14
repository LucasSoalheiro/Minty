import { HttpErrorResponse } from '@angular/common/http';

/** All API calls go through the dev-server proxy (see proxy.conf.json). */
export const API_URL = '/api';

/** Envelope used by every successful backend response (ResponseFactory). */
export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message: string | null;
}

/* ---------- Backend DTOs ---------- */
export interface UserDto {
  id: string;
  name: string;
  email: string;
}

export interface AccountDto {
  id: string;
  name: string;
  /** Integer amount in cents. */
  balance: number;
  isActive: boolean;
}

export interface CategoryDto {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export type TransactionType = 'INFLOW' | 'OUTFLOW';
export type TransactionStatus = 'PENDING' | 'DONE' | 'CANCELLED';

export interface TransactionDto {
  id: string;
  accountId: string;
  /** Integer amount in cents. */
  amount: number;
  createdAt: string;
  type: TransactionType;
  status: TransactionStatus;
  description: string | null;
  categoryId: string;
}

/* ---------- Errors ---------- */
const FRIENDLY_MESSAGES: Record<string, string> = {
  WRONG_PASSWORD: 'Incorrect email or password.',
  EMAIL_NOT_FOUND: 'Incorrect email or password.',
  USER_NOT_FOUND: 'Incorrect email or password.',
  EMAIL_ALREADY_IN_USE: 'An account with this email already exists.',
  WEAK_PASSWORD: 'Use at least 8 characters, with a letter and a number.',
  UNFORMATTED_PASSWORD: 'Use at least 8 characters, with a letter and a number.',
  INVALID_EMAIL: 'Enter a valid email address.',
  INSUFFICIENT_FUNDS: 'Not enough balance for this transaction.',
  INVALID_AMOUNT: 'Enter an amount greater than zero.',
  INVALID_TRANSFER: 'Choose a different destination account.',
  ACCOUNT_NOT_FOUND: 'Account not found. Check the account ID.',
  ACCOUNT_ALREADY_DEACTIVATED: 'This account is deactivated.',
  CATEGORY_NOT_FOUND: 'Category not found.',
  CATEGORY_INACTIVE: 'This category is inactive.',
  CATEGORY_ALREADY_INACTIVE: 'This category is already inactive.',
  PASSWORD_DOES_NOT_MATCH: 'Your current password is incorrect.',
  CONFLICT_PASSWORD: 'The new password must be different from the current one.',
  EMAIL_SHOULD_BE_DIFFERENT: 'Use a different email address.',
  NAME_SHOULD_BE_DIFFERENT: 'Use a different name.',
  NEED_TO_UPDATE_AT_LEAST_ONE_FIELD: 'Change at least one field.',
  VALIDATION_ERROR: 'Some fields are invalid. Please check and try again.',
};

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }

  static from(error: unknown): ApiError {
    if (error instanceof ApiError) return error;
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        return new ApiError(0, 'NETWORK', 'Can’t reach the server. Is the backend running on port 8000?');
      }
      const code: string = error.error?.code ?? `HTTP_${error.status}`;
      const message = FRIENDLY_MESSAGES[code] ?? error.error?.message ?? 'Something went wrong. Please try again.';
      return new ApiError(error.status, code, message);
    }
    return new ApiError(-1, 'UNKNOWN', 'Something went wrong. Please try again.');
  }
}
