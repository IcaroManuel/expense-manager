import { expect, test as base } from '@playwright/test';

const user = { id: 'test', name: 'Pessoa Teste', email: 'pessoa@example.com', token: 'fixture-token' };
const now = new Date();
export const year = now.getFullYear();
export const month = now.getMonth() + 1;
export const categories = [
  { id: 'food', name: 'Alimentação', type: 'EXPENSE', icon: 'Apple' },
  { id: 'salary', name: 'Salário', type: 'INCOME', icon: 'DollarSign' },
];

export const test = base.extend<{
  api: {
    calls: { method: string; url: URL; body: Record<string, unknown> | null }[];
    signIn: () => Promise<void>;
    allPaid: () => void;
  };
}>({
  api: async ({ page }, use) => {
    let signedIn = false;
    let categoryList = categories.map(item => ({ ...item }));
    let billings: Record<string, unknown>[] = [];
    let expenses: Record<string, unknown>[] = [
      { id: 'expense', categoryId: 'food', value: '25.19', status: 'PENDING', color: '#820AD1', recurring: true },
    ];
    const calls: { method: string; url: URL; body: Record<string, unknown> | null }[] = [];
    const unexpected: string[] = [];
    page.on('pageerror', error => unexpected.push(error.message));
    page.on('console', message => {
      if (['error', 'warning'].includes(message.type()) && !message.text().includes('Service Worker registration blocked by Playwright') && !message.text().includes('status of 401')) unexpected.push(message.text());
    });

    await page.route('**/api/**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      const method = request.method();
      const body = request.postDataJSON() as Record<string, unknown> | null;
      const cors = {
        'access-control-allow-origin': 'http://localhost:3000',
        'access-control-allow-credentials': 'true',
        'access-control-allow-headers': 'authorization, content-type',
        'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      };
      const reply = (data: unknown, status = 200) => route.fulfill({ status, headers: cors, json: data });
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      calls.push({ method, url, body });
      const [, , group, id] = url.pathname.split('/');
      if (group === 'auth') {
        if (id === 'me') return signedIn ? reply(user) : reply({ message: 'Não autenticado' }, 401);
        if (id === 'logout') {
          signedIn = false;
          return reply({});
        }
        if (['login', 'register', 'session'].includes(id)) {
          signedIn = true;
          return reply(user);
        }
      }
      const samePeriod = Number(url.searchParams.get('month')) === month && Number(url.searchParams.get('year')) === year;
      const totals = {
        totalIncome: 2500.08, totalExpenses: 25.19, balance: 2474.89,
        totalPaid: 0, totalPending: 25.19, committedPercentage: 1,
        expensesByCategory: [{ categoryId: 'food', categoryName: 'Alimentação', value: 25.19, color: '#820AD1' }],
        incomeByCategory: [{ categoryId: 'salary', categoryName: 'Salário', value: 2500.08 }],
      };
      if (group === 'summary') {
        if (id === 'annual') {
          const hasData = Number(url.searchParams.get('year')) === year;
          return reply({
            months: hasData ? Array.from({ length: 12 }, (_, index) => ({
              ...totals,
              totalExpenses: index + 1 === month ? totals.totalExpenses : 0,
              month: index + 1,
              year,
            })) : [],
            totals: { ...totals, worstMonth: month, bestMonth: month },
            expensesByCategory: totals.expensesByCategory, incomeByCategory: totals.incomeByCategory,
          });
        }
        return reply({ ...totals, month, year });
      }
      if (group === 'categories') {
        if (method === 'GET') return reply(categoryList);
        if (method === 'POST') {
          const created = { id: 'new-cat', ...body } as typeof categories[number];
          categoryList.push(created);
          return reply(created, 201);
        }
        if (method === 'PATCH') {
          categoryList = categoryList.map(category => category.id === id ? { ...category, ...body } : category);
          return reply(categoryList.find(category => category.id === id));
        }
        categoryList = categoryList.filter(category => category.id !== id);
        return reply({});
      }
      if (group === 'billings' || group === 'expenses') {
        const records = group === 'billings' ? billings : expenses;
        if (method === 'GET') return reply(samePeriod ? records : []);
        if (method === 'POST') {
          const created = { id: 'new-' + group, ...body };
          records.push(created);
          return reply(created, 201);
        }
        if (method === 'PATCH') {
          const item = records.find(record => record.id === id);
          if (item) Object.assign(item, body);
          return reply(item ?? {});
        }
        if (group === 'billings') billings = billings.filter(record => record.id !== id);
        else expenses = expenses.filter(record => record.id !== id);
        return reply({});
      }
      await reply({ message: 'Rota não registrada no teste' }, 404);
    });

    await use({
      calls,
      signIn: async () => {
        signedIn = true;
        await page.addInitScript(() => localStorage.setItem('session_token', 'fixture-token'));
        await page.goto('/dashboard');
        await expect(page.getByTestId('month-next-btn')).toBeEnabled();
      },
      allPaid: () => { expenses[0].status = 'PAID'; },
    });
    expect(unexpected).toEqual([]);
  },
});
export { expect } from '@playwright/test';
