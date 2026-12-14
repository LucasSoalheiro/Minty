/**
 * TEST users for local development.
 *
 * Until the frontend is integrated with the API, the (mock) AuthService checks
 * logins against this list. The same user was also created in the local
 * Postgres (via POST /users), so it keeps working after the integration.
 *
 * Never put real credentials here.
 */
export interface DevUser {
  id: string;
  name: string;
  email: string;
  password: string;
}

export const DEV_USERS: readonly DevUser[] = [
  {
    id: 'dev-user-1',
    name: 'Minty Tester',
    email: 'tester@minty.test',
    password: 'Minty6690ed2026',
  },
];
