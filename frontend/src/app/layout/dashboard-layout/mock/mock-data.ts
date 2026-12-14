export const accounts = [
  { id: 'acc-carteira', name: 'Main wallet', balance: 478020, active: true },
  { id: 'acc-reserva', name: 'Savings', balance: 800000, active: true },
  { id: 'acc-viagem', name: 'Travel', balance: 125000, active: true },
];

export const transactions = [
  { id: 'tx-1', description: 'Salary', category: 'Income', date: 'Today, 09:42', amount: 520000, type: 'INFLOW', status: 'DONE' },
  { id: 'tx-2', description: 'Groceries', category: 'Food & dining', date: 'Yesterday, 18:20', amount: 18490, type: 'OUTFLOW', status: 'DONE' },
  { id: 'tx-3', description: 'Transfer to Lucas', category: 'Transfers', date: 'Sep 12, 14:10', amount: 8500, type: 'OUTFLOW', status: 'PENDING' },
  { id: 'tx-4', description: 'Music subscription', category: 'Entertainment', date: 'Sep 10, 08:00', amount: 2190, type: 'OUTFLOW', status: 'DONE' },
  { id: 'tx-5', description: 'Refund', category: 'Income', date: 'Sep 8, 11:35', amount: 7600, type: 'INFLOW', status: 'CANCELLED' },
];

export const money = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'BRL' }).format(value / 100);

/** Deactivated accounts: kept for history, blocked for new transactions. */
export const archivedAccounts = [
  { id: 'acc-antiga', name: 'Old account', balance: 0, active: false },
];

export const categories = [
  { id: 'cat-food', name: 'Food & dining', description: 'Groceries, restaurants, and delivery', icon: 'shopping-cart', active: true },
  { id: 'cat-income', name: 'Income', description: 'Salary, refunds, and other income', icon: 'briefcase', active: true },
  { id: 'cat-fun', name: 'Entertainment', description: 'Streaming, outings, and entertainment', icon: 'video', active: true },
  { id: 'cat-transport', name: 'Transport', description: 'Fuel, ride sharing, and tickets', icon: 'car', active: true },
  { id: 'cat-transfers', name: 'Transfers', description: 'Transfers between accounts', icon: 'arrow-right-arrow-left', active: true },
  { id: 'cat-gym', name: 'Gym', description: 'Old gym membership', icon: 'tag', active: false },
];

export const statusLabel = (status: string) =>
  (({ DONE: 'Completed', PENDING: 'Pending', CANCELLED: 'Cancelled' }) as Record<string, string>)[status] ?? status;
