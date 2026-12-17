import { expect, month, test, year } from './fixture';

test.use({ serviceWorkers: 'block' });

test('início abre a fatura e análises ordenam as despesas por valor', async ({ api, page }) => {
  await api.signIn('/inicio');
  await expect(page.getByTestId('home-root')).toContainText('Saldo previsto');
  await page.locator('#faturas a').first().click();
  await expect(page).toHaveURL(url => url.pathname === '/dashboard' &&
    url.searchParams.get('year') === String(year) && url.searchParams.get('month') === String(month));
  await expect(page.getByTestId('summary-balance')).toContainText('2.274,89');
  await expect(page.getByRole('heading', { name: 'Fatura mensal' })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Valor das despesas pagas' })).toHaveAttribute('aria-valuenow', '89');
  await page.getByRole('button', { name: 'Saídas', exact: true }).click();
  await expect(page.getByTestId('expense-item-expense')).toBeVisible();
  await page.getByTestId('nav-link-analytics').click();
  await page.getByRole('heading', { name: 'Despesas por categoria' }).scrollIntoViewIfNeeded();
  await expect(page.getByTestId('spending-category-list').locator('li > div:first-child > span:nth-child(2)'))
    .toHaveText(['Moradia', 'Alimentação']);
});

test('cor e ícone editados na categoria aparecem na fatura', async ({ api, page }) => {
  await api.signIn('/categories');
  await page.getByRole('button', { name: 'Opções da categoria Alimentação' }).click();
  await page.getByRole('menuitem', { name: 'Editar categoria' }).click();
  const dialog = page.getByRole('dialog', { name: 'Editar categoria' });
  const preview = dialog.locator('app-category-icon svg');
  const originalIcon = await preview.innerHTML();
  const restaurant = dialog.getByRole('button', { name: 'Restaurante', exact: true });
  await restaurant.click();
  await expect(restaurant).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => preview.innerHTML()).not.toBe(originalIcon);
  const updatedIcon = await preview.innerHTML();
  await expect(dialog.getByRole('button', { name: 'Roxo' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Vermelho' }).click();
  await expect(dialog.getByRole('button', { name: 'Vermelho' })).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('app-category-icon span')).toHaveCSS('--category-color', '#EF4444');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.calls.find(call => call.method === 'PATCH' && call.url.pathname.endsWith('/categories/food'))?.body)
    .toMatchObject({ icon: 'Utensils', color: '#EF4444' });
  const categoryBadge = page.getByRole('listitem').filter({ hasText: 'Alimentação' }).locator('app-category-icon span');
  await expect(categoryBadge).toHaveCSS('--category-color', '#EF4444');
  await expect(categoryBadge).toHaveCSS('--category-icon-fill', '24%');
  const badgeColors = await categoryBadge.evaluate(element => {
    const { color, backgroundColor } = getComputedStyle(element);
    return { color, backgroundColor };
  });
  await page.goto(`/dashboard?year=${year}&month=${month}`);
  await page.getByRole('button', { name: 'Saídas', exact: true }).click();
  const expenseIcon = page.getByTestId('expense-item-expense').locator('app-category-icon');
  await expect(expenseIcon.locator('span')).toHaveCSS('--category-color', '#EF4444');
  await expect(expenseIcon.locator('span')).toHaveCSS('color', badgeColors.color);
  await expect(expenseIcon.locator('span')).toHaveCSS('background-color', badgeColors.backgroundColor);
  expect(await expenseIcon.locator('svg').innerHTML()).toBe(updatedIcon);
  await page.getByTestId('nav-link-analytics').click();
  await page.getByRole('heading', { name: 'Despesas por categoria' }).scrollIntoViewIfNeeded();
  await expect(page.getByTestId('spending-category-list').getByRole('listitem').filter({ hasText: 'Alimentação' })
    .locator('div:first-child > span[aria-hidden]').first()).toHaveCSS('background-color', 'rgb(239, 68, 68)');
});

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
  await expect(page.getByTestId('home-root')).toBeVisible();
  expect(api.calls.find(call => call.url.pathname.endsWith('/register'))?.body?.email).toBe('pessoa@example.com');
  await page.getByTestId('nav-link-more').click();
  await page.getByRole('button', { name: 'Escuro', exact: true }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByTestId('logout-btn').click();
  await expect(page.getByTestId('login-page')).toBeVisible();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('session_token'))).toBeNull();
});

test('proteção de rota, login e primeiro acesso', async ({ api, page }) => {
  await page.goto('/categories');
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill('pessoa@example.com');
  await page.getByLabel('Senha', { exact: true }).fill('senha1234');
  await page.getByRole('button', { name: 'Entrar' }).last().click();
  await expect(page.getByTestId('home-root')).toBeVisible();
  await page.goto('/auth-callback#token=fixture');
  await page.getByLabel('Nova senha', { exact: true }).fill('senha1234');
  await page.getByLabel('Confirmar senha', { exact: true }).fill('senha1234');
  await page.getByRole('button', { name: 'Definir senha' }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  expect(api.calls.find(call => call.url.pathname.endsWith('/set-initial-password'))?.body)
    .toEqual({ token: 'fixture', password: 'senha1234' });
});

test('categoria abre select sobre o dialog, fecha e edita pelo menu', async ({ api, page }) => {
  await api.signIn();
  await page.getByTestId('nav-link-categories').click();
  await expect(page.getByRole('heading', { name: 'Categorias', exact: true, level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Adicionar categoria' }).click();
  const dialog = page.getByRole('dialog', { name: 'Nova categoria' });
  const select = dialog.getByLabel('Tipo', { exact: true });
  await expect(dialog).toBeVisible();
  const gym = dialog.getByRole('button', { name: 'Academia', exact: true });
  await gym.click();
  await expect(gym).toHaveAttribute('aria-pressed', 'true');
  await select.click();
  await expect(page.getByRole('option', { name: 'Entrada', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await select.click();
  await page.getByRole('option', { name: 'Entrada', exact: true }).click();
  await expect(gym).toHaveCount(0);
  await dialog.getByLabel('Nome', { exact: true }).fill('Freelance');
  await dialog.getByRole('button', { name: 'Amarelo' }).click();
  await expect(dialog.getByRole('button', { name: 'Amarelo' })).toHaveAttribute('aria-pressed', 'true');
  await dialog.getByRole('button', { name: 'Salvar' }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.calls.find(call => call.method === 'POST' && call.url.pathname.endsWith('/categories'))?.body)
    .toMatchObject({ name: 'Freelance', type: 'INCOME', icon: 'DollarSign', color: '#EAB308' });
  await page.getByRole('button', { name: 'Entradas', exact: true }).click();
  await page.getByRole('searchbox').fill('freel');
  await expect(page.getByText('Freelance', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Opções da categoria Freelance' }).click();
  await page.getByRole('menuitem', { name: 'Editar categoria' }).click();
  await expect(page.getByRole('dialog').locator('app-category-icon-picker')).toHaveCount(0);
  await page.getByRole('dialog').getByLabel('Nome', { exact: true }).fill('Projeto');
  await page.getByRole('dialog').getByRole('button', { name: 'Salvar' }).click();
  await page.getByRole('searchbox').fill('');
  await page.getByRole('button', { name: 'Opções da categoria Projeto' }).click();
  await page.getByRole('menuitem', { name: 'Remover', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remover', exact: true }).click();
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
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  await page.getByTestId('billing-value-input').fill('1.234,57');
  await page.getByTestId('billing-submit-btn').click();
  await expect(page.getByTestId('billing-item-new-billings')).toContainText('1.234,57');
  await page.getByTestId('billing-delete-new-billings').click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  const confirmation = page.getByRole('dialog', { name: 'Excluir lançamento?' });
  await expect(confirmation.getByRole('button', { name: 'Cancelar' })).toHaveCount(0);
  const currentMonth = confirmation.getByRole('button', { name: 'Somente neste mês' });
  const everyMonth = confirmation.getByRole('button', { name: 'Todos os meses' });
  await expect(currentMonth).toBeVisible();
  await expect(everyMonth).toBeVisible();
  const [current, every] = await Promise.all([currentMonth.boundingBox(), everyMonth.boundingBox()]);
  expect(current!.y).toBe(every!.y);
  expect(current!.x).toBeLessThan(every!.x);
  await page.keyboard.press('Escape');
  await expect(confirmation).toHaveCount(0);
  expect(api.calls.some(call => call.method === 'DELETE')).toBe(false);
  await page.getByTestId('billing-delete-new-billings').click();
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await everyMonth.click();
  await expect(page.getByTestId('billing-item-new-billings')).toHaveCount(0);
  expect(api.calls.find(call => call.method === 'DELETE')?.url.searchParams.get('scope')).toBe('all');
});

test('despesa usa data, período final, edição e troca de status', async ({ api, page }) => {
  await api.signIn();
  await page.getByRole('button', { name: 'Saídas', exact: true }).click();
  await page.getByTestId('add-expense-btn').click();
  await expect(page.getByTestId('expense-status-select')).toHaveCount(0);
  await expect(page.getByText('Cor da despesa', { exact: true })).toHaveCount(0);
  await page.getByTestId('expense-type-select').click();
  await page.getByRole('option', { name: 'Alimentação' }).click();
  await page.getByTestId('expense-value-input').fill('0,29');
  const dueDate = page.getByLabel('Data de vencimento', { exact: true });
  await expect(dueDate).toHaveAttribute('required', '');
  await page.getByTestId('expense-submit-btn').click();
  await expect(page.getByRole('alert')).toContainText('Informe a data de vencimento.');
  expect(api.calls.some(call => call.method === 'POST' && call.url.pathname.endsWith('/expenses'))).toBe(false);
  const date = year + '-' + String(month).padStart(2, '0') + '-15';
  await dueDate.fill(date);
  await page.getByRole('button', { name: 'Definir término' }).click();
  await page.getByLabel('Mês de término').click();
  await page.getByRole('option', { name: 'Dezembro' }).click();
  await page.getByLabel('Ano de término').click();
  await page.getByRole('option', { name: 'Outro...' }).click();
  await page.getByLabel('Ano de término').fill(String(year + 7));
  await page.getByTestId('expense-submit-btn').click();
  await expect(page.getByTestId('expense-item-new-expenses')).toContainText('0,29');
  await expect(page.getByTestId('expense-toggle-status-new-expenses')).toHaveAttribute('aria-label', /Pendente/);
  const payload = api.calls.find(call => call.method === 'POST' && call.url.pathname.endsWith('/expenses'))?.body;
  expect(payload).toMatchObject({ value: 0.29, date, endYear: year + 7, endMonth: 12, month, year });
  expect(payload).not.toHaveProperty('status');
  expect(payload).not.toHaveProperty('color');
  await page.getByTestId('expense-delete-new-expenses').click();
  await page.getByTestId('expense-edit-new-expenses').click();
  await expect(page.getByTestId('expense-status-select')).toBeVisible();
  await expect(page.getByTestId('expense-value-input')).toHaveValue('0,29');
  await page.getByTestId('expense-value-input').fill('0,30');
  await page.getByTestId('expense-submit-btn').click();
  await expect(page.getByTestId('expense-item-new-expenses')).toContainText('0,30');
  await page.getByTestId('expense-toggle-status-new-expenses').click();
  await expect(page.getByTestId('expense-toggle-status-new-expenses')).toHaveAttribute('aria-label', /Paga/);
  await page.getByTestId('expense-delete-new-expenses').click();
  await expect(page.getByRole('menuitem', { name: 'Editar' })).toHaveCount(0);
  await page.getByRole('menuitem', { name: 'Excluir' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Remover', exact: true }).click();
  await expect(page.getByTestId('expense-item-new-expenses')).toHaveCount(0);
});

test('escolhe período seguinte quando todas as saídas estão pagas e troca ano da análise', async ({ api, page }) => {
  api.allPaid();
  await api.signIn();
  const nextDate = new Date(year, month, 1);
  const next = nextDate.getFullYear() + '-' + String(nextDate.getMonth() + 1).padStart(2, '0');
  await expect.poll(() => api.calls.filter(call => call.url.pathname.endsWith('/billings')).length).toBeGreaterThan(0);
  const matchingCall = api.calls.find(call => call.url.pathname.endsWith('/billings'));
  expect(matchingCall?.url.searchParams.get('year') + '-' + matchingCall?.url.searchParams.get('month')?.padStart(2, '0')).toBe(next);
  await page.getByTestId('month-prev-btn').click();
  await expect(page.getByTestId('summary-balance')).toBeVisible();
  await page.getByRole('button', { name: 'Saídas', exact: true }).click();
  await expect(page.getByTestId('expense-item-expense')).toBeVisible();
  await page.getByTestId('nav-link-analytics').click();
  await expect(page.getByRole('heading', { name: 'Análises', exact: true })).toBeVisible();
  await page.getByRole('heading', { name: 'Resultado financeiro' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('application', { name: /area chart/ })).toBeVisible();
  await page.getByRole('button', { name: 'Trimestral' }).click();
  await expect(page.getByLabel('Trimestre das análises')).toBeVisible();
  await page.getByRole('button', { name: 'Anual' }).click();
  await page.locator('#analytics-year').click();
  await page.getByRole('option', { name: String(year - 1) }).click();
  await expect(page.getByText('Nenhuma movimentação encontrada para este período.')).toBeVisible();
});
