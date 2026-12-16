import { expect, month, test, year } from './fixture';

test.use({ serviceWorkers: 'block' });

test('cadastro, sessão e logout', async ({ api, page }) => {
  await page.goto('/');
  await expect(page.getByTestId('login-page')).toBeVisible();
  await page.getByRole('button', { name: 'Cadastrar' }).click();
  await page.getByLabel('Email').fill('pessoa@example.com');
  await page.getByLabel('Nome', { exact: true }).fill('Pessoa Teste');
  await page.getByLabel('Senha', { exact: true }).fill('senha1234');
  await page.getByLabel('Confirmar senha').fill('outra1234');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByRole('alert')).toContainText('As senhas não coincidem.');
  await page.getByLabel('Confirmar senha').fill('senha1234');
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByTestId('dashboard-root')).toBeVisible();
  expect(api.calls.find(call => call.url.pathname.endsWith('/register'))?.body?.email).toBe('pessoa@example.com');
  await page.getByRole('button', { name: 'Ativar modo escuro' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByTestId('logout-btn').click();
  await expect(page.getByTestId('login-page')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('session_token'))).toBeNull();
});

test('proteção de rota, login e retorno de autenticação', async ({ api, page }) => {
  await page.goto('/categories');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill('pessoa@example.com');
  await page.getByLabel('Senha', { exact: true }).fill('senha1234');
  await page.getByRole('button', { name: 'Entrar' }).last().click();
  await expect(page.getByTestId('dashboard-root')).toBeVisible();
  await page.goto('/auth-callback#session_id=fixture');
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(api.calls.find(call => call.url.pathname.endsWith('/session'))?.body).toEqual({ session_id: 'fixture' });
});

test('categoria abre select sobre o dialog, fecha e edita pelo menu', async ({ api, page }) => {
  await api.signIn();
  await page.getByTestId('nav-trigger').click();
  await page.getByTestId('nav-link-categories').click();
  await expect(page.getByRole('heading', { name: 'Categorias', exact: true, level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Adicionar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Nova categoria' });
  const select = dialog.getByLabel('Tipo', { exact: true });
  await expect(dialog).toBeVisible();
  await select.click();
  await expect(page.getByRole('option', { name: 'Entrada', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await select.click();
  await page.getByRole('option', { name: 'Entrada', exact: true }).click();
  await dialog.getByLabel('Nome', { exact: true }).fill('Freelance');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Freelance', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Opções da categoria Freelance' }).click();
  await page.getByRole('menuitem', { name: 'Editar nome' }).click();
  await page.getByRole('dialog').getByLabel('Nome', { exact: true }).fill('Projeto');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('button', { name: 'Opções da categoria Projeto' }).click();
  await page.getByRole('menuitem', { name: 'Remover', exact: true }).click();
  await expect(page.getByText('Projeto', { exact: true })).toHaveCount(0);
});

test('entrada recorrente preserva o payload, o valor em centavos e o escopo de remoção', async ({ api, page }) => {
  await api.signIn();
  await page.getByTestId('add-billing-btn').click();
  await page.getByTestId('billing-type-select').click();
  await page.getByRole('option', { name: 'Salário' }).click();
  await page.getByTestId('billing-value-input').fill('1.234,56');
  await page.getByLabel('Recorrente mensalmente').check();
  await page.getByTestId('billing-submit-btn').click();
  await expect(page.getByTestId('billing-item-new-billings')).toContainText('1.234,56');
  expect(api.calls.find(call => call.method === 'POST' && call.url.pathname.endsWith('/billings'))?.body)
    .toMatchObject({ value: 1234.56, categoryId: 'salary', year, month, recurring: true });
  await page.getByTestId('billing-delete-new-billings').click();
  await page.getByTestId('billing-delete-all-new-billings').click();
  await expect(page.getByTestId('billing-item-new-billings')).toHaveCount(0);
  expect(api.calls.find(call => call.method === 'DELETE')?.url.searchParams.get('scope')).toBe('all');
});

test('despesa usa data, período final, edição e troca de status', async ({ api, page }) => {
  await api.signIn();
  await page.getByTestId('add-expense-btn').click();
  await page.getByTestId('expense-type-select').click();
  await page.getByRole('option', { name: 'Alimentação' }).click();
  await page.getByTestId('expense-value-input').fill('0,29');
  const date = year + '-' + String(month).padStart(2, '0') + '-15';
  await page.getByTestId('expense-date-input').fill(date);
  await page.getByRole('button', { name: 'Definir término' }).click();
  await page.getByLabel('Mês de término').click();
  await page.getByRole('option', { name: 'Dezembro' }).click();
  await page.getByLabel('Ano de término').click();
  await page.getByRole('option', { name: 'Outro...' }).click();
  await page.getByLabel('Ano de término').fill(String(year + 7));
  await page.getByTestId('expense-submit-btn').click();
  await expect(page.getByTestId('expense-item-new-expenses')).toContainText('0,29');
  expect(api.calls.find(call => call.method === 'POST' && call.url.pathname.endsWith('/expenses'))?.body)
    .toMatchObject({ value: 0.29, date, endYear: year + 7, endMonth: 12, month, year });
  await page.getByTestId('expense-delete-new-expenses').click();
  await page.getByTestId('expense-edit-new-expenses').click();
  await expect(page.getByTestId('expense-value-input')).toHaveValue('0,29');
  await page.getByTestId('expense-value-input').fill('0,30');
  await page.getByTestId('expense-submit-btn').click();
  await expect(page.getByTestId('expense-item-new-expenses')).toContainText('0,30');
  await page.getByTestId('expense-toggle-status-new-expenses').click();
  await expect(page.getByTestId('expense-toggle-status-new-expenses')).toHaveAttribute('aria-label', /Paga/);
  await page.getByTestId('expense-delete-new-expenses').click();
  await expect(page.getByRole('menuitem', { name: 'Editar' })).toHaveCount(0);
  await page.getByRole('menuitem', { name: 'Remover deste mês' }).click();
  await expect(page.getByTestId('expense-item-new-expenses')).toHaveCount(0);
});

test('escolhe período seguinte quando todas as saídas estão pagas e troca ano da análise', async ({ api, page }) => {
  api.allPaid();
  await api.signIn();
  const nextDate = new Date(year, month, 1);
  const next = nextDate.getFullYear() + '-' + String(nextDate.getMonth() + 1).padStart(2, '0');
  const matchingCall = api.calls.find(call => call.url.pathname.endsWith('/billings'));
  expect(matchingCall?.url.searchParams.get('year') + '-' + matchingCall?.url.searchParams.get('month')?.padStart(2, '0')).toBe(next);
  await page.getByTestId('month-prev-btn').click();
  await expect(page.getByTestId('expense-item-expense')).toBeVisible();
  await page.getByTestId('nav-trigger').click();
  await page.getByTestId('nav-link-analytics').click();
  await expect(page.getByRole('heading', { name: 'Visão anual' })).toBeVisible();
  await page.getByRole('heading', { name: 'Gastos × Saldo mês a mês' }).scrollIntoViewIfNeeded();
  await expect(page.locator('app-annual-chart .apexcharts-svg')).toBeVisible();
  await page.locator('#analytics-year').click();
  await page.getByRole('option', { name: String(year - 1) }).click();
  await expect(page.getByText('Nenhum dado encontrado para ' + (year - 1) + '.')).toBeVisible();
});
