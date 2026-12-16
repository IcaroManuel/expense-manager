import { expect, month, test, year } from './fixture';

test.use({ serviceWorkers: 'block' });

test('o botão central mantém a fatura e envia o período selecionado', async ({ api, page }, testInfo) => {
  const older = new Date(year, month - 2, 1);
  const target = { year: older.getFullYear(), month: older.getMonth() + 1 };
  const path = '/dashboard?year=' + target.year + '&month=' + target.month;
  await api.signIn(path);
  await expect(page.getByTestId('summary-balance')).toBeVisible();
  const add = page.getByRole('button', { name: 'Adicionar', exact: true });
  const sheet = page.getByRole('dialog', { name: 'Novo lançamento' });

  await add.click();
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(new RegExp('month=' + target.month + '$'));
  if (testInfo.project.name === 'mobile') {
    const box = await sheet.locator('.app-sheet').boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    await expect.poll(async () => {
      const rect = await sheet.locator('.app-sheet').boundingBox();
      return rect ? Math.abs(rect.y + rect.height - viewport!.height) : Infinity;
    }).toBeLessThanOrEqual(2);
  }
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await add.click();
  await expect(sheet).toBeVisible();
  await page.locator('.app-dialog-backdrop').click({ position: { x: 8, y: 8 } });
  await expect(sheet).toHaveCount(0);
  if (testInfo.project.name === 'mobile') {
    await add.click();
    const handle = sheet.locator('.touch-none');
    await expect(handle).toBeVisible();
    const rect = await handle.boundingBox();
    expect(rect).not.toBeNull();
    const touch = await page.context().newCDPSession(page);
    const x = rect!.x + rect!.width / 2;
    const y = rect!.y + rect!.height / 2;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + 90 }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(sheet).toHaveCount(0);
    await touch.detach();
  }
  await add.click();
  await sheet.getByRole('button', { name: 'Cancelar' }).click();
  await expect(sheet).toHaveCount(0);
  await add.click();
  await sheet.getByRole('button', { name: /Nova entrada/ }).click();
  const form = page.getByRole('dialog', { name: 'Nova entrada' });
  await expect(form).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await form.getByTestId('billing-type-select').click();
  await page.getByRole('option', { name: 'Salário' }).click();
  await form.getByTestId('billing-value-input').fill('0,01');
  await form.getByTestId('billing-submit-btn').click();
  await expect(form).toHaveCount(0);
  expect(api.calls.find(call => call.method === 'POST' && call.url.pathname.endsWith('/billings'))?.body)
    .toMatchObject({ ...target, value: 0.01 });
});

for (const mode of ['light', 'dark'] as const) {
  test('layout Electric Blue em oito larguras no tema ' + mode, async ({ api, page }, testInfo) => {
    test.skip(testInfo.project.name !== 'desktop', 'Matriz de larguras no Chromium desktop.');
    test.setTimeout(90_000);
    await page.addInitScript(theme => localStorage.setItem('theme', theme), mode);
    api.stressData();
    const routes = ['/inicio', '/dashboard?year=' + year + '&month=' + month, '/categories', '/analytics', '/mais'];
    for (const route of routes) {
      await api.signIn(route);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      if (route.startsWith('/dashboard')) {
        await expect(page.getByTestId('summary-balance')).toContainText('987.654.321,09');
        await page.getByRole('button', { name: 'Saídas', exact: true }).click();
        await expect(page.getByTestId('expense-list').locator('li')).toHaveCount(25);
      }
      if (route === '/categories') await expect(page.getByRole('searchbox')).toBeVisible();
      if (route === '/analytics') await expect(page.getByRole('heading', { name: 'Resultado financeiro' })).toBeVisible();
      if (route === '/inicio') {
        await expect(page.locator('.app-balance-panel')).toHaveCSS('border-top-left-radius', '20px');
        await expect(page.locator('#faturas .app-panel').first()).toHaveCSS('border-top-left-radius', '16px');
      }

      for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 860 });
        await expect.poll(() => page.evaluate(() =>
          document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ), { message: route + ' a ' + width + 'px' }).toBeLessThanOrEqual(1);
        const navigation = page.getByRole('navigation');
        await expect(navigation).toBeVisible();
        const sidebarProfile = navigation.getByRole('link', { name: 'Minha conta' });
        if (width >= 1024) {
          await expect(sidebarProfile).toBeVisible();
          await expect(sidebarProfile).toHaveAttribute('href', '/mais');
        } else {
          await expect(sidebarProfile).toHaveCount(0);
        }
        const headerProfile = page.getByRole('main').getByRole('link', { name: 'Minha conta' });
        await expect(headerProfile).toHaveCount(route === '/inicio' && width < 1024 ? 1 : 0);
        expect(await page.locator('html').evaluate(element => element.classList.contains('dark'))).toBe(mode === 'dark');
        const money = await page.locator('.app-money').evaluateAll(elements => elements.every(element => {
          const style = getComputedStyle(element);
          return style.whiteSpace === 'nowrap' && element.getClientRects().length === 1;
        }));
        expect(money).toBe(true);
      }
    }
  });
}
