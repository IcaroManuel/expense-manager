import { chromium, expect, test } from '@playwright/test';

test('service worker controla a página e o manifesto atende à instalação do Chromium', async ({ baseURL }, testInfo) => {
  const device = testInfo.project.use;
  // Chromium disables app installation in the default private Playwright context.
  const context = await chromium.launchPersistentContext(testInfo.outputPath('chromium-profile'), {
    baseURL,
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    viewport: device.viewport,
    isMobile: device.isMobile,
    hasTouch: device.hasTouch,
    deviceScaleFactor: device.deviceScaleFactor,
    userAgent: device.userAgent,
  });
  try {
    const page = context.pages()[0] ?? await context.newPage();
    const consoleIssues: string[] = [];
    page.on('pageerror', error => consoleIssues.push(error.message));
    page.on('console', message => {
      if (['error', 'warning'].includes(message.type())) consoleIssues.push(message.text());
    });
    await page.goto('/login');
    await expect(page.getByTestId('login-page')).toBeVisible();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    const devtools = await context.newCDPSession(page);
    await expect.poll(async () => (await devtools.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
    const workerManifest = await page.request.get('/ngsw.json');
    expect((await workerManifest.json()).dataGroups).toEqual([]);
    expect(consoleIssues).toEqual([]);
  } finally {
    await context.close();
  }
});
