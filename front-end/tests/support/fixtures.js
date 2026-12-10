import { test as base, expect } from '@playwright/test';
export { expect };
export const test = base.extend({
  actors: async ({}, use, info) => { await use(JSON.parse(process.env.E2E_ACTORS)[info.project.name]); },
  storageState: async ({ actors }, use) => { await use(actors.a.state); },
  baseline: [async ({ page }, use) => {
    const response = await page.request.patch(`${process.env.E2E_API_URL}/users/me/appearance`, {
      headers: { Origin: process.env.E2E_BASE_URL }, data: { type: 'preset', presetId: 'violet' },
    });
    expect(response.ok(), 'Reset only the current test account appearance').toBeTruthy();
    await use();
  }, { auto: true }],
  diagnostics: [async ({ page }, use, info) => {
    const errors = [];
    page.on('pageerror', error => errors.push({ type: 'pageerror', message: error.message }));
    page.on('response', response => {
      if (response.status() >= 500) errors.push({ type: 'http', status: response.status(), path: new URL(response.url()).pathname });
    });
    await use();
    if (errors.length) await info.attach('runtime-errors', { body: JSON.stringify(errors, null, 2), contentType: 'application/json' });
  }, { auto: true }],
});

export async function enter(page, peer, { positionAtLatest = true } = {}) {
  await page.goto('/');
  await expect(page.locator('.chat-app-shell')).toBeVisible();
  if (peer) {
    await page.locator('.chat-conversation-row').filter({ hasText: peer.name }).click();
    await expect(page.getByPlaceholder('Write a message...')).toBeVisible();
    await expect(page.locator('.chat-message-pane .chat-bubble-outgoing').first()).toBeAttached();
    await expect(page.locator('.chat-message-pane .chat-bubble-incoming').first()).toBeAttached();
    // Opening-position correctness has its own test. Other cases start at the latest
    // message so an entry-scroll defect does not mask messaging/theme coverage.
    if (positionAtLatest) await page.locator('.chat-message-pane').evaluate(el => { el.scrollTop = el.scrollHeight; });
  }
}
export async function settings(page) {
  const back = page.getByRole('button', { name: 'Back to conversations' });
  if (await back.isVisible()) await back.click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Tuỳ chỉnh trò chuyện', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Presets', exact: true })).toBeVisible();
}
export async function apply(page) {
  const button = page.getByRole('button', { name: 'Áp dụng', exact: true });
  await expect(button).toBeEnabled();
  const [saved] = await Promise.all([
    page.waitForResponse(response => response.url().endsWith('/users/me/appearance') && response.request().method() === 'PATCH'),
    button.click(),
  ]);
  expect(saved.ok()).toBeTruthy();
  await expect(page.getByText('Đã lưu giao diện.', { exact: true })).toBeVisible();
}
export async function closeSettings(page, peer) {
  await page.getByRole('button', { name: 'Close settings' }).click();
  // On mobile Settings was opened from the list. Measure the visible chat, not
  // WebKit's cached computed styles for descendants of display:none containers.
  if (!await page.getByPlaceholder('Write a message...').isVisible()) {
    await page.locator('.chat-conversation-row').filter({ hasText: peer.name }).click();
  }
  await expect(page.locator('.chat-message-pane')).toBeVisible();
}
export async function colors(page) {
  return page.locator('.chat-app-shell').evaluate(shell => {
    const bubble = shell.querySelector('.chat-bubble-outgoing');
    const canvas = shell.querySelector('.chat-message-pane');
    return { outgoing: bubble ? getComputedStyle(bubble).backgroundColor : null,
      canvas: canvas ? getComputedStyle(canvas).backgroundColor : null,
      background: getComputedStyle(shell).backgroundImage,
      themeImage: getComputedStyle(shell).getPropertyValue('--appearance-theme-image').trim(),
      mode: !!shell.closest('.dark') };
  });
}
export async function noHorizontalOverflow(page) {
  const result = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(result.scroll).toBeLessThanOrEqual(result.width + 1);
}
export async function hold(page, locator, browserName) {
  await locator.scrollIntoViewIfNeeded();
  if (browserName === 'chromium') {
    const session = await page.context().newCDPSession(page);
    const rect = await locator.boundingBox();
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }] });
    await page.waitForTimeout(600); // Intentional duration of the user's hold.
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await session.detach();
  } else {
    // WebKit has no Playwright hold API: synthetic touch-pointer path, not native iOS proof.
    await locator.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 1, isPrimary: true, clientX: 20, clientY: 20 });
    await page.waitForTimeout(600);
    await locator.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 1, isPrimary: true });
  }
}
