#!/usr/bin/env node
/**
 * Seeds the LOCAL development database with 3 test users (Gustavo, Lucas, Matheus),
 * their accounts, categories and transactions — all created through the Minty API,
 * so every backend rule applies.
 *
 * Requirements: Postgres running (docker compose in backend/) and the API on :8000.
 *
 *   node scripts/seed-dev.mjs            # wipe local data and seed
 *   API_URL=http://localhost:8000 node scripts/seed-dev.mjs
 *
 * Credentials come from frontend/src/app/core/auth/dev-users.json (test values only).
 * WARNING: it TRUNCATES the local tables first. Never point it at a real database.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = process.env.API_URL ?? 'http://localhost:8000';
const users = JSON.parse(readFileSync(join(root, 'frontend/src/app/core/auth/dev-users.json'), 'utf8'));
const byName = Object.fromEntries(users.map((u) => [u.name, u]));

/* ---------- 1. Wipe local tables ---------- */
console.log('• Clearing local tables…');
execFileSync(
  'docker',
  [
    'compose', '-f', join(root, 'backend/docker-compose.yml'), 'exec', '-T', 'db',
    'psql', '-U', 'db_user', '-d', 'db_name', '-v', 'ON_ERROR_STOP=1',
    '-c', 'TRUNCATE users, accounts, categories, transactions, session;',
  ],
  { stdio: 'inherit' },
);

/* ---------- API helpers ---------- */
async function call(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${json?.message ?? text}`);
  return json?.data;
}

const reais = (value) => Math.round(value * 100);

/** Creates the user and returns a small client bound to their token. */
async function setupUser({ name, email, password }) {
  await call('POST', '/users', { name, email, password });
  const { access_token: token } = await call('POST', '/login', { email, password });
  const api = (method, path, body) => call(method, path, body, token);
  const ctx = { name, api, accounts: {}, categories: {} };

  ctx.addCategories = async (list) => {
    for (const [catName, description] of list) await api('POST', '/categories', { name: catName, description });
    for (const c of await api('GET', '/categories')) ctx.categories[c.name] = c.id;
  };
  ctx.addAccounts = async (list) => {
    for (const [accName, balance] of list) await api('POST', '/accounts', { name: accName, balance: reais(balance) });
    for (const a of await api('GET', '/accounts')) ctx.accounts[a.name] = a.id;
  };
  ctx.deposit = (acc, value, cat, description) =>
    api('POST', `/accounts/${ctx.accounts[acc]}/deposit`, { amount: reais(value), categoryId: ctx.categories[cat], description });
  ctx.withdraw = (acc, value, cat, description) =>
    api('POST', `/accounts/${ctx.accounts[acc]}/withdraw`, { amount: reais(value), categoryId: ctx.categories[cat], description });
  ctx.transfer = (acc, toAccountId, value, cat, description) =>
    api('POST', `/accounts/${ctx.accounts[acc]}/transfer`, {
      toAccountId, amount: reais(value), categoryId: ctx.categories[cat], description,
    });
  return ctx;
}

/* ---------- 2. Users, categories and accounts ---------- */
console.log('• Creating users…');
const gustavo = await setupUser(byName.Gustavo);
const lucas = await setupUser(byName.Lucas);
const matheus = await setupUser(byName.Matheus);

await gustavo.addCategories([
  ['Income', 'Salary, refunds and other income'],
  ['Food & dining', 'Groceries, restaurants and delivery'],
  ['Transport', 'Fuel, ride sharing and tickets'],
  ['Entertainment', 'Streaming, outings and fun'],
  ['Transfers', 'Money moved between accounts'],
  ['Gym', 'Old gym membership'],
]);
await gustavo.addAccounts([['Main wallet', 1200], ['Savings', 5000], ['Travel', 800], ['Old account', 0]]);

await lucas.addCategories([
  ['Income', 'Salary and freelance'],
  ['Food & dining', 'Groceries and restaurants'],
  ['Housing', 'Rent and bills'],
  ['Transfers', 'Money moved between accounts'],
]);
await lucas.addAccounts([['Checking', 2500], ['Emergency fund', 3000]]);

await matheus.addCategories([
  ['Income', 'Freelance and allowance'],
  ['Food & dining', 'Groceries and snacks'],
  ['Studies', 'Books and courses'],
  ['Transfers', 'Money moved between accounts'],
]);
await matheus.addAccounts([['Wallet', 900], ['Savings', 1500]]);

/* ---------- 3. Transactions ---------- */
console.log('• Recording transactions…');
await gustavo.deposit('Main wallet', 5200, 'Income', 'Salary');
await gustavo.withdraw('Main wallet', 184.9, 'Food & dining', 'Groceries');
await gustavo.withdraw('Main wallet', 21.9, 'Entertainment', 'Music subscription');
await gustavo.withdraw('Travel', 120, 'Transport', 'Bus tickets');
await gustavo.transfer('Main wallet', gustavo.accounts['Savings'], 500, 'Transfers', 'Monthly saving');
await gustavo.transfer('Main wallet', lucas.accounts['Checking'], 85, 'Transfers', 'Pizza split with Lucas');

await lucas.deposit('Checking', 4300, 'Income', 'Salary');
await lucas.withdraw('Checking', 1500, 'Housing', 'Rent');
await lucas.withdraw('Checking', 96.4, 'Food & dining', 'Market');
await lucas.transfer('Checking', lucas.accounts['Emergency fund'], 300, 'Transfers', 'Emergency fund');
await lucas.transfer('Checking', matheus.accounts['Wallet'], 120, 'Transfers', 'Concert tickets');

await matheus.deposit('Wallet', 1800, 'Income', 'Freelance project');
await matheus.withdraw('Wallet', 230, 'Studies', 'Books');
await matheus.withdraw('Wallet', 42.5, 'Food & dining', 'Lunch');
await matheus.transfer('Wallet', gustavo.accounts['Main wallet'], 60, 'Transfers', 'Coffee with Gustavo');

/* ---------- 4. Archived items ---------- */
console.log('• Archiving old items…');
await gustavo.api('DELETE', `/accounts/${gustavo.accounts['Old account']}`);
await gustavo.api('DELETE', `/categories/${gustavo.categories['Gym']}`);

console.log('\n✓ Seed complete. Sign in with any user from frontend/src/app/core/auth/dev-users.json:');
for (const u of users) console.log(`   ${u.name.padEnd(8)} ${u.email}`);
