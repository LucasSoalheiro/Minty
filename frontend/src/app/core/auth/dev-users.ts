/**
 * TEST users for local development.
 *
 * They are created in the local Postgres by `node scripts/seed-dev.mjs`, which reads the
 * same file (dev-users.json). In `ng serve`, the login screen offers them as shortcuts.
 *
 * Never put real credentials here.
 */
import users from './dev-users.json';

export interface DevUser {
  name: string;
  email: string;
  password: string;
}

export const DEV_USERS: readonly DevUser[] = users;
