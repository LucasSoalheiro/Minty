/**
 * Usuários de TESTE para desenvolvimento local.
 *
 * Enquanto o frontend não está integrado à API, o AuthService (mock) valida o
 * login contra esta lista. O mesmo usuário também foi cadastrado no Postgres
 * local (via POST /users), então continuará funcionando após a integração.
 *
 * Nunca coloque credenciais reais aqui.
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
