import { randomUUID } from 'node:crypto';
import { test, expect, enter, settings, apply, closeSettings, colors, noHorizontalOverflow, hold } from './support/fixtures.js';

test('authentication: UI login, reload, refresh cookie and logout', async ({ page, context, actors, isMobile }) => {
  await context.clearCookies();
  await page.goto('/');
  const form = page.locator('form').filter({ has: page.getByRole('heading', { name: 'Sign In', exact: true }) });
  await form.getByPlaceholder('Email', { exact: true }).fill(actors.c.email);
  await form.getByPlaceholder('Password', { exact: true }).fill(actors.c.password);
  await form.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.locator('.chat-app-shell')).toBeVisible();
  await page.reload();
  await expect(page.locator('.chat-app-shell')).toBeVisible();
  const cookies = await context.cookies();
  const access = cookies.find(cookie => cookie.httpOnly && cookie.path === '/');
  expect(access).toBeTruthy();
  expect(cookies.some(cookie => cookie.httpOnly && cookie.path === '/auth')).toBeTruthy();
  await context.clearCookies({ name: access.name });
  await page.reload();
  await expect(page.locator('.chat-app-shell')).toBeVisible();
  const back = page.getByRole('button', { name: 'Back to conversations' });
  if (isMobile && await back.isVisible()) await back.click();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await expect(form.getByPlaceholder('Email', { exact: true })).toBeVisible();
  await page.reload();
  await expect(form.getByPlaceholder('Email', { exact: true })).toBeVisible();
});

test('realtime: independent A/B sessions send and receive via Socket.IO', async ({ page, browser, actors }, info) => {
  const peerContext = await browser.newContext({ ...info.project.use, storageState: actors.b.state });
  const peer = await peerContext.newPage();
  const frames = [];
  peer.on('websocket', socket => socket.on('framereceived', event => frames.push(String(event.payload))));
  peer.on('response', async response => {
    // Socket.IO may still be using Engine.IO polling before upgrading to WebSocket.
    if (new URL(response.url()).pathname.startsWith('/socket.io/')) {
      try { frames.push(await response.text()); } catch { /* Context can close with a poll in flight. */ }
    }
  });
  try {
    await enter(page, actors.b); await enter(peer, actors.a);
    const text = `E2E live ${randomUUID()}`;
    await page.getByPlaceholder('Write a message...').fill(text);
    await page.getByTitle('Send', { exact: true }).click();
    await expect(peer.locator('.chat-message-pane').getByText(text, { exact: true })).toHaveCount(1);
    await expect.poll(() => frames.some(frame => frame.includes('message:new') && frame.includes(text))).toBe(true);
    await peer.bringToFront();
    const pane = peer.locator('.chat-message-pane');
    const receipt = body => page.locator('.chat-message-pane [data-msg-id]').filter({ hasText: body })
      .getByAltText(actors.b.name, { exact: true });
    await expect(pane.getByText(text, { exact: true })).toBeInViewport();
    await expect(receipt(text)).toBeInViewport({ ratio: 0.95 });

    await pane.evaluate(el => { el.scrollTop = el.scrollHeight - el.clientHeight - 1200; });
    const latest = peer.getByRole('button', { name: 'Về tin nhắn mới nhất' });
    await expect(latest).toBeVisible();
    const later = `Later ${randomUUID()}`;
    await page.getByPlaceholder('Write a message...').fill(later);
    await page.getByTitle('Send', { exact: true }).click();
    await peer.bringToFront();
    await expect(pane.getByText(later, { exact: true })).toBeAttached();
    await expect(pane.getByText(later, { exact: true })).not.toBeInViewport();
    await expect(receipt(later)).toHaveCount(0);
    await latest.click();
    await expect(receipt(later)).toBeInViewport({ ratio: 0.95 });
    await peer.getByPlaceholder('Write a message...').fill(`Reply ${text}`);
    await peer.getByTitle('Send', { exact: true }).click();
    await expect(page.locator('.chat-message-pane').getByText(`Reply ${text}`, { exact: true })).toBeVisible();
  } catch (error) {
    await info.attach('receiver-failure', { body: await peer.screenshot(), contentType: 'image/png' });
    throw error;
  } finally { await peerContext.close(); }
});

test('mobile read: Back clears a visible message but keeps later messages unread', async ({ page, actors, isMobile, playwright }) => {
  test.skip(!isMobile, 'Mobile Back navigation');
  const peer = await playwright.request.newContext({ storageState: actors.b.state,
    baseURL: process.env.E2E_API_URL, extraHTTPHeaders: { Origin: process.env.E2E_BASE_URL } });
  const send = async text => {
    const response = await peer.post('/messages', { data: {
      conversationId: actors.conversationId, clientId: randomUUID(), text,
    } });
    expect(response.ok()).toBeTruthy();
  };
  const row = page.locator('.chat-conversation-row').filter({ hasText: actors.b.name });
  const badge = row.locator('.chat-unread:visible');
  const back = page.getByRole('button', { name: 'Back to conversations' });
  try {
    await enter(page, actors.b, { positionAtLatest: false });
    const first = 'Seen ' + randomUUID();
    await send(first);
    await expect(page.locator('.chat-message-pane').getByText(first, { exact: true })).toBeInViewport();
    await back.tap();
    await expect(row).toBeVisible();
    await expect(badge).toHaveCount(0);
    await expect.poll(async () => {
      const response = await page.request.get(process.env.E2E_API_URL + '/conversations');
      const { conversations } = await response.json();
      return conversations.find(c => c.id === actors.conversationId)?.unread;
    }).toBe(0);
    const hidden = 'Hidden ' + randomUUID();
    await send(hidden);
    await expect(badge).toHaveText('1');
    await page.reload();
    await expect(badge).toHaveText('1');
    await row.tap();
    await expect(page.locator('.chat-message-pane').getByText(hidden, { exact: true })).toBeInViewport();
    await back.tap();
    await expect(row).toBeVisible();
    await expect(badge).toHaveCount(0);
  } finally { await peer.dispose(); }
});

test('presets: all palettes apply, change rendered colors and survive reload', async ({ page, actors }) => {
  test.setTimeout(240000);
  await enter(page, actors.b);
  const palette = [['Ocean', 'rgb(3, 105, 161)'], ['Mint', null], ['Rose', 'rgb(190, 18, 60)'], ['Sunset', null], ['Slate', null], ['Violet', null]];
  let previous;
  for (const [name, expected] of palette) {
    await test.step(name, async () => {
      await settings(page);
      await page.getByRole('button', { name: new RegExp(`^Chọn ${name}(,|$)`) }).click();
      await apply(page);
      await closeSettings(page, actors.b);
      const before = await colors(page);
      if (expected) expect(before.outgoing).toBe(expected);
      if (previous) expect(before.outgoing).not.toBe(previous);
      expect(before.background).not.toBe('none');
      previous = before.outgoing;
      await enter(page, actors.b);
      expect(await colors(page)).toEqual(before);
      await noHorizontalOverflow(page);
    });
  }
});

test('custom: hue, opacity, light/dark mode, rendered colors and persistence', async ({ page, actors }) => {
  test.setTimeout(150000);
  await enter(page, actors.b);
  let previous;
  for (const mode of ['Dark Mode', 'Light Mode']) {
    await settings(page);
    await page.getByRole('tab', { name: 'Custom', exact: true }).click();
    await page.getByRole('slider', { name: 'Color Style', exact: true }).fill('130');
    await page.getByRole('slider', { name: 'Background Opacity', exact: true }).fill('65');
    await page.getByRole('button', { name: mode, exact: true }).click();
    await apply(page);
    await closeSettings(page, actors.b);
    await expect(page.locator('.chat-app-shell')).toHaveAttribute('data-appearance', 'custom');
    const before = await colors(page);
    expect(before.mode).toBe(mode === 'Dark Mode');
    if (previous) expect(before.canvas).not.toBe(previous.canvas);
    previous = before;
    await enter(page, actors.b);
    expect(await colors(page)).toEqual(before);
    await settings(page); await page.getByRole('tab', { name: 'Custom', exact: true }).click();
    await expect(page.getByRole('slider', { name: 'Color Style', exact: true })).toHaveValue('130');
    await expect(page.getByRole('slider', { name: 'Background Opacity', exact: true })).toHaveValue('65');
    await noHorizontalOverflow(page);
    await closeSettings(page, actors.b);
  }
});

const themes = [['Cosmic', 'cosmic', 'rgb(103, 64, 181)'], ['Winter', 'winter', 'rgb(39, 100, 140)'],
    ['Cyberpunk', 'cyberpunk', 'rgb(165, 40, 127)'], ['Sakura', 'sakura', 'rgb(149, 65, 107)'],
    ['Deep Ocean', 'deep-ocean', 'rgb(8, 100, 119)'], ['Rainy Night', 'rainy-night', 'rgb(145, 99, 38)']];
for (const [name, id, color] of themes) {
  test(`theme ${name}: selection, rendered background/color and persistence`, async ({ page, actors, isMobile }) => {
    await enter(page, actors.b);
      await settings(page); await page.getByRole('tab', { name: 'Themes', exact: true }).click();
      const trigger = page.getByRole('button', { name: /^Choose theme:/ });
      if (isMobile) await trigger.tap(); else await trigger.click();
      const option = page.getByRole('button', { name, exact: true });
      if (isMobile) await option.tap(); else await option.click();
      await expect(page.getByRole('button', { name: `Choose theme: ${name}`, exact: true })).toBeVisible({ timeout: 5000 });
      await page.getByRole('slider', { name: 'Glass Opacity', exact: true }).fill('65');
      await page.getByRole('slider', { name: 'Backdrop Blur', exact: true }).fill('8');
      await page.getByRole('slider', { name: 'Border Visibility', exact: true }).fill('40');
      await apply(page); await closeSettings(page, actors.b);
      await expect(page.locator('.chat-app-shell')).toHaveAttribute('data-appearance', id);
      const before = await colors(page);
      expect(before.outgoing).toBe(color);
      expect(before.themeImage).toMatch(new RegExp(`${id}(?:-[a-zA-Z0-9_-]+)?\\.webp`));
      // Ensure image bytes really load, rather than only asserting a CSS variable.
      const loaded = await page.locator('.chat-app-shell').evaluate(async shell => {
        const url = getComputedStyle(shell).getPropertyValue('--appearance-theme-image').match(/url\(["']?(.*?)["']?\)/)?.[1];
        const image = new Image(); image.src = url || '';
        try { await image.decode(); return image.naturalWidth > 0; } catch { return false; }
      });
      expect(loaded).toBe(true);
      await enter(page, actors.b); expect(await colors(page)).toEqual(before);
      await noHorizontalOverflow(page);
  });
}

test('sidebar popups lock background scrolling until closed', async ({ page, isMobile }) => {
  await enter(page);
  await page.addStyleTag({ content: `
    .chat-sidebar-items::after, .notifications-popover .overflow-y-auto::after,
    .responsive-dialog .overflow-auto::after { content: ""; display: block; height: 160vh; }
  ` });
  const background = isMobile ? page.locator('html') : page.locator('.chat-sidebar-items');
  const scroll = () => background.evaluate(el => el.scrollTop);
  await background.evaluate(el => { el.scrollTop = 12; });
  await expect.poll(scroll).toBe(12);
  for (const title of ['Find friend', 'Create group chat', 'Notifications']) {
    const trigger = page.getByTitle(title, { exact: true });
    if (isMobile) await trigger.tap(); else await trigger.click();
    const box = page.locator(title === 'Notifications' ? '.notifications-popover' : '.responsive-dialog').filter({ visible: true });
    await expect(box).toBeVisible();
    await expect(background).toHaveCSS('overflow-y', 'hidden');
    if (title !== 'Find friend') {
      const items = box.locator('.overflow-auto, .overflow-y-auto').first();
      await expect(items).toHaveCSS('overflow-y', 'auto');
      await items.evaluate(el => { el.scrollTop = 100; });
      await expect.poll(() => items.evaluate(el => el.scrollTop)).toBe(100);
    }
    await box.getByTitle('Close', { exact: true }).click();
    await expect(box).not.toBeVisible();
    await expect(background).not.toHaveCSS('overflow-y', 'hidden');
    expect(await scroll()).toBe(12);
  }
});

test('iOS standalone: wallpaper follows theme switches across list, chat and keyboard', async ({ page, actors, browserName, isMobile }) => {
  test.skip(!isMobile || browserName !== 'webkit', 'iPhone Home Screen layout');
  await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  await enter(page);
  await expect(page.locator('meta[name="apple-mobile-web-app-status-bar-style"]')).toHaveAttribute('content', 'black-translucent');
  await page.addStyleTag({ content: 'html[data-standalone] { --pwa-top: 59px; --pwa-bottom: 34px; }' });
  const shell = page.locator('.chat-app-shell');
  const wallpaper = () => shell.evaluate(el => ({
    canvas: getComputedStyle(document.documentElement).backgroundImage,
    image: getComputedStyle(el, '::before').backgroundImage,
    height: getComputedStyle(el, '::before').height,
  }));
  for (const [name, id] of [['Sakura', 'sakura'], ['Cosmic', 'cosmic']]) {
    await settings(page);
    await page.getByRole('tab', { name: 'Themes', exact: true }).tap();
    await page.getByRole('button', { name: /^Choose theme:/ }).tap();
    await page.getByRole('button', { name, exact: true }).tap();
    await apply(page);
    await page.getByRole('button', { name: 'Close settings' }).tap();
    await expect(shell).toHaveAttribute('data-appearance', id);
    const list = await wallpaper();
    expect(list.image).toContain(id);
    expect(list.canvas).toBe(list.image);
    await expect(page.locator('.chat-sidebar-header')).toHaveCSS('background-image', 'none');
    await page.locator('.chat-conversation-row').filter({ hasText: actors.b.name }).tap();
    const header = page.locator('.chat-header');
    await expect(header).toHaveCSS('background-image', 'none');
    await expect(header).toHaveCSS('box-shadow', 'none');
    await expect(header).toHaveCSS('padding-top', '67px');
    expect(await wallpaper()).toEqual(list);
    const draft = page.getByPlaceholder('Write a message...');
    await draft.tap();
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, value: 420 });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect(page.locator('.chat-composer')).toHaveCSS('padding-bottom', '10px');
    expect(await wallpaper()).toEqual(list);
    await draft.blur();
    await page.evaluate(() => {
      delete visualViewport.height;
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await expect(page.locator('.chat-composer')).toBeInViewport({ ratio: 0.99 });
    await page.getByRole('button', { name: 'Back to conversations' }).tap();
    await expect(page.locator('.chat-navigation')).toBeInViewport({ ratio: 0.99 });
    expect(await wallpaper()).toEqual(list);
  }
});

test('standalone: safe areas, independent list scroll and keyboard recovery', async ({ page, actors, isMobile, browserName }) => {
  test.skip(!isMobile, 'Mobile standalone layout');
  // Simulate the launch signal only. Playwright does not install iOS web apps.
  // Give WebKit an actual smaller window. Only the physical display is taller.
  if (browserName === 'webkit') {
    await page.setViewportSize({ width: 390, height: 785 });
  }
  await page.addInitScript(webkit => {
    if (webkit) {
      Object.defineProperty(navigator, 'standalone', { value: true });
      Object.defineProperty(screen, 'height', { value: 844 });
    }
    else {
      const match = window.matchMedia.bind(window);
      window.matchMedia = query => match(query === '(display-mode: standalone)' ? 'all' : query);
    }
  }, browserName === 'webkit');
  await enter(page);
  await page.addStyleTag({ content: `
    html[data-standalone] { --pwa-top: 59px; --pwa-bottom: 34px; }
    .chat-sidebar-items::before { content: ""; display: block; height: 150vh; }
  ` });
  const items = page.locator('.chat-sidebar-items');
  const nav = page.locator('.chat-navigation');
  const row = page.locator('.chat-conversation-row').filter({ hasText: actors.b.name });
  await expect(page.locator('.chat-sidebar-header')).toHaveCSS('padding-top', '59px');
  await expect(nav).toHaveCSS('padding-bottom', '34px');
  const fullHeight = page.viewportSize().height;
  const bottom = locator => locator.evaluate(el => Math.round(el.getBoundingClientRect().bottom));
  await expect.poll(() => bottom(nav)).toBe(fullHeight);
  await expect(nav).toBeInViewport({ ratio: 0.99 });
  expect(await page.evaluate(() => getComputedStyle(document.body, '::after').backgroundImage)).toBe('none');
  await items.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(row).toBeInViewport();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect((await row.boundingBox()).y).toBeLessThan((await nav.boundingBox()).y);
  await nav.getByRole('button', { name: 'Friends' }).tap();
  await expect.poll(() => items.evaluate(el => el.scrollTop)).toBe(0);
  await nav.getByRole('button', { name: 'All chats' }).tap();
  await expect(row).toBeInViewport();
  await row.tap();
  const composer = page.locator('.chat-composer');
  const header = page.locator('.chat-header');
  await expect(header).toHaveCSS('padding-top', '67px');
  await expect.poll(() => bottom(composer)).toBe(fullHeight);
  await expect(composer).toBeInViewport({ ratio: 0.99 });
  const attach = composer.getByTitle('Attach', { exact: true });
  await attach.tap();
  await expect(attach).toHaveAttribute('aria-expanded', 'true');
  await attach.tap();
  await expect(composer).toHaveCSS('padding-bottom', '34px');
  const draft = page.getByPlaceholder('Write a message...');
  // Opening frames can change without a corresponding resize event on iOS.
  const openingBottoms = await draft.evaluate(async input => {
    const composer = input.closest('.chat-composer');
    input.focus();
    const bottoms = [];
    for (const [height, offsetTop] of [[600, 8], [520, 19], [450, 30]]) {
      Object.defineProperties(window.visualViewport, {
        height: { configurable: true, value: height },
        offsetTop: { configurable: true, value: offsetTop },
      });
      await new Promise(resolve => requestAnimationFrame(resolve));
      bottoms.push(Math.round(composer.getBoundingClientRect().bottom));
    }
    return bottoms;
  });
  expect(openingBottoms).toEqual([608, 539, 480]);
  await draft.fill('Unsent draft');
  await page.evaluate(() => {
    Object.defineProperties(window.visualViewport, {
      height: { configurable: true, value: 420 },
      offsetTop: { configurable: true, value: 36 },
    });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await expect(composer).toHaveCSS('padding-bottom', '10px');
  await expect.poll(() => composer.evaluate(el => Math.round(el.getBoundingClientRect().bottom))).toBe(456);
  await expect.poll(() => header.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(36);
  await expect(draft).toBeFocused();
  // Simulate a second, delayed document pan after the keyboard resize.
  const pane = page.locator('.chat-message-pane');
  const readingPosition = await pane.evaluate(el => {
    el.scrollTop = Math.floor(el.scrollHeight / 2);
    return el.scrollTop;
  });
  const extraSpace = await page.addStyleTag({ content: 'body { height: 200vh !important; }' });
  expect(await page.evaluate(() => {
    window.scrollTo(0, 300);
    return window.scrollY;
  })).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect.poll(() => bottom(composer)).toBe(456);
  await expect(draft).toBeFocused();
  expect(await pane.evaluate(el => el.scrollTop)).toBe(readingPosition);
  await extraSpace.evaluate(el => el.remove());
  // iOS can leave the reported height one status bar short until the next scroll.
  await draft.blur();
  await page.evaluate(() => {
    Object.defineProperties(window.visualViewport, {
      height: { configurable: true, value: window.innerHeight - 59 },
      offsetTop: { configurable: true, value: 0 },
    });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await expect(composer).toHaveCSS('padding-bottom', '34px');
  await expect.poll(() => bottom(composer)).toBe(fullHeight);
  await expect.poll(() => header.evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(0);
  // A second dismissal may finish without WebKit sending the last resize.
  await draft.focus();
  await page.evaluate(() => {
    Object.defineProperty(window.visualViewport, 'height', { configurable: true, value: 420 });
    window.visualViewport.dispatchEvent(new Event('resize'));
  });
  await expect(composer).toHaveCSS('padding-bottom', '10px');
  await draft.blur();
  // Even a stale keyboard-sized measurement must not leave half the app blank.
  await expect(composer).toHaveCSS('padding-bottom', '34px');
  await expect.poll(() => bottom(composer)).toBe(fullHeight);
  await page.evaluate(() => {
    delete window.visualViewport.height;
    delete window.visualViewport.offsetTop;
  });
  await expect(composer).toHaveCSS('padding-bottom', '34px');
  await expect.poll(() => bottom(composer)).toBe(fullHeight);
  await expect(draft).toHaveValue('Unsent draft');
  await page.getByRole('button', { name: 'Back to conversations' }).tap();
  await expect(row).toBeInViewport();
  await noHorizontalOverflow(page);
});

test('mobile edges: document scrolling, bottom navigation and list restoration', async ({ page, actors, isMobile }) => {
  test.skip(!isMobile, 'Desktop uses separate panes');
  await enter(page);
  const row = page.locator('.chat-conversation-row').filter({ hasText: actors.b.name });
  await expect(row).toBeVisible();
  // Add height before the real last row without creating extra accounts.
  await page.addStyleTag({ content: '.chat-sidebar-items::before { content: ""; display: block; height: 150vh; }' });
  const nav = page.locator('.chat-navigation');
  const scrollEnd = async last => {
    await expect(last).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await expect.poll(() => nav.evaluate(el => Math.abs(innerHeight - el.getBoundingClientRect().bottom))).toBeLessThan(2);
    await expect.poll(() => last.evaluate(el => el.getBoundingClientRect().bottom <=
      document.querySelector('.chat-navigation').getBoundingClientRect().top)).toBe(true);
    await noHorizontalOverflow(page);
  };
  await scrollEnd(row);
  await nav.getByRole('button', { name: 'Friends' }).tap();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await scrollEnd(page.locator('.chat-friend-row').last());
  await nav.getByRole('button', { name: 'All chats' }).tap();
  await expect(row).toBeInViewport();
  const backdrop = () => page.locator('.chat-app-shell').evaluate(shell => {
    const bg = getComputedStyle(shell, '::before');
    return { position: bg.position, image: bg.backgroundImage, height: bg.height };
  });
  const listBackground = await backdrop();
  expect(listBackground.position).toBe('fixed');
  await row.tap();
  const composer = page.locator('.chat-composer');
  await expect(composer).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect.poll(backdrop).toEqual(listBackground);
  // Simulate the smaller, offset visual viewport reported by an iOS keyboard.
  const keyboard = await page.addStyleTag({ content:
    ':root { --app-viewport-top: 36px !important; --app-viewport-height: 420px !important; }' });
  await expect.poll(() => composer.evaluate(el => Math.round(el.getBoundingClientRect().bottom))).toBe(456);
  await expect.poll(() => page.locator('.chat-header').evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(36);
  expect(await backdrop()).toEqual(listBackground);
  await keyboard.evaluate(el => el.remove());
  await expect.poll(() => composer.evaluate(el => Math.abs(el.getBoundingClientRect().bottom - innerHeight))).toBeLessThan(2);
  await page.getByRole('button', { name: 'Back to conversations' }).tap();
  await expect(row).toBeInViewport();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  expect(await backdrop()).toEqual(listBackground);
  await scrollEnd(row);
});

test('entry: opening a conversation lands on its latest messages', async ({ page, actors }) => {
  await enter(page, actors.b, { positionAtLatest: false });
  await expect.poll(() => page.locator('.chat-message-pane').evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop),
    { timeout: 5000, message: 'Conversation should initially show the latest messages without manual scrolling' }).toBeLessThan(30);

  const back = page.getByRole('button', { name: 'Back to conversations' });
  if (await back.isVisible()) {
    const pane = page.locator('.chat-message-pane');
    await pane.evaluate(el => { el.scrollTop = Math.max(50, el.scrollHeight - el.clientHeight - 1200); });
    await expect(page.getByRole('button', { name: 'Về tin nhắn mới nhất' })).toBeVisible();
    await back.click();
    await page.locator('.chat-conversation-row').filter({ hasText: actors.b.name }).click();
    await expect(pane).toBeVisible();
    await expect.poll(() => pane.evaluate(el => el.scrollHeight - el.clientHeight - el.scrollTop),
      { timeout: 5000, message: 'Reopening the same mobile conversation should show its latest messages' }).toBeLessThan(30);
    await expect(page.getByRole('button', { name: 'Về tin nhắn mới nhất' })).not.toBeVisible();
  }
});

test('layout: sidebar, scrolling, jump to latest, info and profile stacking', async ({ page, actors }) => {
  await enter(page, actors.b); await noHorizontalOverflow(page);
  const pane = page.locator('.chat-message-pane');
  await pane.evaluate(element => { element.scrollTop = Math.max(50, element.scrollHeight - element.clientHeight - 1200); element.dispatchEvent(new Event('scroll')); });
  await expect(page.getByRole('button', { name: 'Về tin nhắn mới nhất' })).toBeVisible();
  await page.getByRole('button', { name: 'Về tin nhắn mới nhất' }).click();
  await expect.poll(() => pane.evaluate(element => element.scrollHeight - element.clientHeight - element.scrollTop)).toBeLessThan(30);
  await page.getByTitle('Conversation info', { exact: true }).click();
  await page.getByTitle('Open profile', { exact: true }).filter({ visible: true }).first().click();
  const dialog = page.locator('.user-profile-dialog');
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate(element => {
    const r = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(true);
  await dialog.getByTitle('Close', { exact: true }).click();
  await expect(dialog).not.toBeVisible();
});

test('touch: attachment buttons preserve draft focus and allow GIF search', async ({ page, actors, isMobile }) => {
  test.skip(!isMobile, 'Touch keyboard');
  await page.route('https://api.giphy.com/**', route => route.fulfill({ json: { data: [] } }));
  await enter(page, actors.b);
  const draft = page.getByPlaceholder('Write a message...');
  const attach = page.getByTitle('Attach', { exact: true });
  const search = page.getByPlaceholder(/Search GIFs/);
  await attach.tap();
  await expect(draft).not.toBeFocused();
  await attach.tap();
  await draft.tap();
  await draft.fill('Unsent draft');
  await draft.evaluate(el => {
    el.setSelectionRange(3, 3);
    el.addEventListener('blur', () => { el.dataset.blurred = 'true'; });
  });
  await attach.tap();
  await expect(draft).toBeFocused();
  await page.getByRole('menuitem', { name: 'Choose sticker' }).tap();
  await expect(draft).toBeFocused();
  await page.locator('.composer-picker').filter({ hasText: 'Stickers' }).getByTitle('Close').tap();
  await attach.tap();
  await page.getByRole('menuitem', { name: 'Choose GIF' }).tap();
  await expect(draft).toBeFocused();
  expect(await draft.evaluate(el => [el.selectionStart, !!el.dataset.blurred])).toEqual([3, false]);
  await search.tap();
  await expect(search).toBeFocused();
  await page.locator('.composer-picker').filter({ has: search }).getByTitle('Close').tap();
  await expect(draft).toBeFocused();
  await expect(draft).toHaveValue('Unsent draft');
  await attach.tap();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('menuitem', { name: 'Choose file' }).tap();
  await (await chooser).setFiles([]);
  await expect(draft).toBeFocused();
});

test('touch: reply preserves composer focus, draft and reading position', async ({ page, actors, isMobile, browserName }) => {
  test.skip(!isMobile, 'Mobile long press only');
  await enter(page, actors.b);
  const input = page.getByPlaceholder('Write a message...');
  await input.tap();
  await input.fill('Unsent draft');
  await input.evaluate(el => {
    el.setSelectionRange(3, 3);
    el.addEventListener('blur', () => { el.dataset.blurred = 'true'; });
  });
  const pane = page.locator('.chat-message-pane');
  await pane.evaluate(el => { el.scrollTop = Math.floor(el.scrollHeight / 2); });
  await expect(page.getByRole('button', { name: 'Về tin nhắn mới nhất' })).toBeVisible();
  const target = await pane.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return [...el.querySelectorAll('.message-other .message-touch-target')].findIndex(node => {
      const box = node.getBoundingClientRect();
      return box.top > rect.top && box.bottom < rect.bottom;
    });
  });
  expect(target).toBeGreaterThanOrEqual(0);
  const bubble = pane.locator('.message-other .message-touch-target').nth(target);
  const before = await pane.evaluate(el => el.scrollTop);
  await hold(page, bubble, browserName);
  const menu = page.locator('.message-focus-overlay');
  await expect(menu).toBeVisible();
  await page.evaluate(() => window.visualViewport.dispatchEvent(new Event('resize')));
  await expect(input).toBeFocused();
  await menu.getByRole('button', { name: 'Trả lời', exact: true }).tap();
  await expect(page.locator('.chat-input-box').getByTitle('Cancel reply')).toBeVisible();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue('Unsent draft');
  expect(await input.evaluate(el => [el.selectionStart, !!el.dataset.blurred])).toEqual([3, false]);
  expect(Math.abs(await pane.evaluate(el => el.scrollTop) - before)).toBeLessThan(2);
});

test('touch: long press reactions and own/received message menus', async ({ page, actors, isMobile, browserName }) => {
  test.skip(!isMobile, 'Touch-specific; desktop hover is checked separately');
  await enter(page, actors.b);
  for (const [selector, mine] of [['.message-mine', true], ['.message-other', false]]) {
    await hold(page, page.locator(`${selector} .message-touch-target`).last(), browserName);
    const dialog = page.getByRole('dialog', { name: 'Tùy chọn tin nhắn' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Trả lời', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Ghim', exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Chỉnh sửa', exact: true })).toHaveCount(mine ? 1 : 0);
    await expect(dialog.getByRole('button', { name: 'Thu hồi', exact: true })).toHaveCount(mine ? 1 : 0);
    await expect(dialog.getByRole('group', { name: 'Thả cảm xúc' }).getByRole('button')).toHaveCount(5);
    await noHorizontalOverflow(page);
    await dialog.getByRole('button', { name: '❤️', exact: true }).tap();
    await expect(dialog).not.toBeVisible();
  }
});

test('desktop: hover actions and dropdown remain accessible', async ({ page, actors, isMobile }) => {
  test.skip(isMobile, 'Desktop hover only');
  await enter(page, actors.b);
  const row = page.locator('.message-mine').last();
  await row.hover();
  await expect(row.getByTitle('Reply', { exact: true })).toBeVisible();
  await row.getByTitle('More Options', { exact: true }).click();
  await expect(row.getByRole('button', { name: /Edit/ })).toBeVisible();
  await expect(row.getByRole('button', { name: /Recall/ })).toBeVisible();
});
