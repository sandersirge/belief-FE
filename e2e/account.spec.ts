// AI assistance: first version generated with Claude (Anthropic), then reviewed, run and tested
// by the developer; later changes by the team, those by Ralf Andreas Vendel made with GitHub
// Copilot (auto mode, GPT-6) assisting and Sander Sirge's modal/checklist changes made with
// Claude (Anthropic). See README.md#ai-usage.
//
import { expect, type Page, type WebSocketRoute, test } from '@playwright/test';

const api = 'http://localhost:8000';
const notice = 'Log in to vote. Each account can vote once per post and change or remove its vote.';

/** All auth, HTTP and WebSocket interactions stay inside browser mocks. */
async function mockVisitor(page: Page, sessionStatus = 401): Promise<void> {
  await page.route(`${api}/**`, async (route) => {
    const headers = {
      'Access-Control-Allow-Origin': route.request().headers()['origin'] ?? 'http://localhost:4200',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
    } else if (route.request().url().endsWith('/auth/me')) {
      await route.fulfill({ status: sessionStatus, headers, json: { detail: 'No session' } });
    } else if (route.request().url().endsWith('/posts')) {
      await route.fulfill({ headers, json: [] });
    } else if (
      route.request().url().endsWith('/logout') ||
      route.request().url().endsWith('/password')
    ) {
      await route.fulfill({ status: 204, headers });
    } else {
      await route.fulfill({ headers, json: { id: 7, username: 'ada' } });
    }
  });
  await page.routeWebSocket('ws://localhost:8000/ws/posts', () => undefined);
}

async function signIn(page: Page, register = false): Promise<void> {
  await page.getByRole('button', { name: 'Open Account' }).click();
  if (register) await page.getByRole('button', { name: 'Register', exact: true }).click();
  await page.getByLabel('Username', { exact: true }).fill('ada');
  await page.getByLabel('Password', { exact: true }).fill('Strong1!');
  await page
    .locator('form')
    .getByRole('button', {
      name: register ? 'Create account' : 'Log in',
      exact: true,
    })
    .click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(
    page.getByText(register ? 'Your account is ready.' : 'You are logged in.', { exact: true }),
  ).toBeVisible();
  await expect(page.locator('.account-button .account-initial')).toBeVisible();
}

/** WCAG relative-luminance contrast for browser-computed opaque RGB colors. */
function contrast(foreground: string, background: string): number {
  const luminance = (color: string): number => {
    const channels = color
      .match(/\d+/g)!
      .slice(0, 3)
      .map((value) => {
        const channel = Number(value) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test.describe('account modal and shared notifications', () => {
  test('meets AA text contrast for informational/error feedback and its brighter dismiss hover', async ({
    page,
  }) => {
    await mockVisitor(page);
    await page.goto('/');
    const info = page.locator('.notification.info');
    await expect(info).toBeVisible();
    await expect(info.locator('.notification-icon')).toBeVisible();
    const infoColors = await info.evaluate((node) => ({
      text: getComputedStyle(node).color,
      background: getComputedStyle(node).backgroundColor,
    }));
    expect(contrast(infoColors.text, infoColors.background)).toBeGreaterThanOrEqual(4.5);
    await info.getByRole('button').hover();
    const hoverInfo = await info
      .getByRole('button')
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(contrast(infoColors.text, hoverInfo)).toBeGreaterThanOrEqual(4.5);
    await signIn(page);
    await page.getByRole('button', { name: 'Post', exact: true }).click();
    const error = page.getByRole('alert').first();
    await expect(error.locator('.notification-icon')).toBeVisible();
    const errorColors = await error.evaluate((node) => ({
      text: getComputedStyle(node).color,
      background: getComputedStyle(node).backgroundColor,
    }));
    expect(contrast(errorColors.text, errorColors.background)).toBeGreaterThanOrEqual(4.5);
    await error.getByRole('button').hover();
    const hoverError = await error
      .getByRole('button')
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    expect(contrast(errorColors.text, hoverError)).toBeGreaterThanOrEqual(4.5);
    await page.getByRole('button', { name: 'Open Account' }).click();
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    const control = await page.getByLabel('Current password', { exact: true }).evaluate((node) => {
      const style = getComputedStyle(node);
      return { text: style.color, background: style.backgroundColor, border: style.borderColor };
    });
    expect(contrast(control.text, control.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(control.border, control.background)).toBeGreaterThanOrEqual(3);
  });

  test('keeps the brand centered, traps keyboard focus, closes via Escape/backdrop and clears passwords', async ({
    page,
  }) => {
    await mockVisitor(page);
    await page.goto('/');
    const account = page.getByRole('button', { name: 'Open Account' });
    const heading = await page.getByRole('heading', { level: 1 }).boundingBox();
    expect(heading).not.toBeNull();
    expect(Math.abs(heading!.x + heading!.width / 2 - page.viewportSize()!.width / 2)).toBeLessThan(
      1,
    );
    await account.click();
    const dialog = page.getByRole('dialog', { name: 'Account' });
    await expect(dialog).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close account dialog' })).toBeFocused();
    const button = await account.boundingBox();
    // The dialog sits 8 px below the button but opens with translateY(-0.5rem), so in the animation's
    // first frame its top edge touches the button. Wait for the animation to finish, then check the gap.
    await dialog.evaluate((element) =>
      Promise.all(element.getAnimations().map((animation) => animation.finished)),
    );
    const bounds = await dialog.boundingBox();
    expect(bounds!.y - (button!.y + button!.height)).toBeCloseTo(8, 0);
    for (const direction of ['Tab', 'Shift+Tab']) {
      for (let index = 0; index < 14; index += 1) {
        await page.keyboard.press(direction);
        expect(await dialog.evaluate((node) => node.contains(document.activeElement))).toBe(true);
      }
    }
    await page.getByLabel('Password', { exact: true }).fill('Private1!');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(account).toBeFocused();
    await account.click();
    await expect(page.getByLabel('Password', { exact: true })).toHaveValue('');
    await page.getByRole('heading', { name: 'Account', exact: true }).click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 150);
    await expect(dialog).not.toBeVisible();
    await expect(account).toBeFocused();
  });

  test('keeps notifications in the shell queue and shows them inside the open account dialog', async ({
    page,
  }) => {
    const logs: string[] = [];
    page.on('console', (message) => {
      if (message.text().startsWith('[posts realtime]')) logs.push(message.text());
    });
    await mockVisitor(page);
    await page.goto('/');
    await expect(page.getByRole('status')).toHaveText(new RegExp('Log in to vote'));
    await page.getByRole('button', { name: `Dismiss notification: ${notice}` }).click();
    await expect(page.getByText(notice, { exact: true })).toHaveCount(0);
    await signIn(page);
    await page.getByRole('button', { name: 'Dismiss notification: You are logged in.' }).click();
    await expect(page.getByText(notice, { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Open Account' }).click();
    const dialog = page.getByRole('dialog', { name: 'Account' });
    await expect(dialog).toBeVisible();
    await expect(page.locator('app-notification-viewport')).toHaveCount(1);
    await expect(dialog.locator('app-notification-viewport')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Cancel password change', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).toBeVisible();
    await page
      .getByRole('button', { name: 'Post', exact: true })
      .evaluate((node) => (node as HTMLButtonElement).click());
    await expect(dialog.getByRole('alert')).toHaveCount(2);
    await page.getByRole('button', { name: 'Close account dialog' }).click();
    await expect(page.locator('app-notification-viewport')).toHaveCount(1);
    await expect(dialog).not.toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(2);
    await expect(page.locator('.notification-icon')).toHaveCount(2);
    await page.getByRole('button', { name: 'Open Account' }).click();
    await expect(dialog.locator('app-notification-viewport')).toHaveCount(1);
    await page.getByRole('button', { name: 'Close account dialog' }).click();
    await page.getByRole('alert').first().getByRole('button').click();
    await page.getByRole('alert').first().getByRole('button').click();
    await page.getByRole('button', { name: 'Open Account' }).click();
    await page.getByRole('button', { name: 'Log out', exact: true }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('You are logged out.', { exact: true })).toBeVisible();
    await expect(page.locator('.account-button .account-initial')).toHaveCount(0);
    await expect(page.getByText(notice, { exact: true })).toBeVisible();
    expect(logs).toContain('[posts realtime] connected');
    await expect(page.locator('main')).not.toContainText('Live updates');
  });

  test('keeps local credential validation open but closes after successful registration and password change', async ({
    page,
  }) => {
    await mockVisitor(page);
    await page.goto('/');
    await signIn(page, true);
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await page.getByRole('button', { name: 'Open Account' }).click();
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    await page.getByLabel('Current password', { exact: true }).fill('Strong1!');
    await page.getByLabel('New password', { exact: true }).fill('alllowercase');
    await page.locator('form').getByRole('button', { name: 'Change password' }).click();
    await expect(
      page.getByText('New password does not meet the requirements above.'),
    ).toBeVisible();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('New password', { exact: true }).fill('Stronger2!');
    await page.locator('form').getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByText('Your password has been changed.', { exact: true })).toBeVisible();
    await expect(page.locator('.account-button .account-initial')).toBeVisible();
    await page.getByRole('button', { name: 'Open Account' }).click();
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    await expect(page.getByLabel('Current password', { exact: true })).toHaveValue('');
    await expect(page.getByLabel('New password', { exact: true })).toHaveValue('');
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Cancel password change', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close account dialog' }).click();
  });

  test('does not infer a signed-out notice from a failed session lookup', async ({ page }) => {
    await mockVisitor(page, 503);
    await page.goto('/');
    await page.getByRole('button', { name: 'Open Account' }).click();
    await expect(page.locator('app-notification-viewport')).toHaveCount(1);
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
      'Could not verify your session',
    );
    await page.getByRole('button', { name: 'Close account dialog' }).click();
    await expect(page.getByRole('alert')).toContainText('Could not verify your session');
    await expect(page.getByText(notice, { exact: true })).toHaveCount(0);
  });

  test('stays open with the error inside the dialog after failed login and registration responses', async ({
    page,
  }) => {
    const headers = {
      'Access-Control-Allow-Origin': 'http://localhost:4200',
      'Access-Control-Allow-Credentials': 'true',
    };
    await mockVisitor(page);
    await page.route(`${api}/auth/login`, async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      await route.fulfill({
        status: 401,
        json: { detail: 'Authentication required' },
        headers,
      });
    });
    await page.route(`${api}/auth/register`, async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      await route.fulfill({
        status: 409,
        json: { detail: 'Username already exists' },
        headers,
      });
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Open Account' }).click();
    await page.getByLabel('Username', { exact: true }).fill('ada');
    await page.getByLabel('Password', { exact: true }).fill('Strong1!');
    await page.locator('form').getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText(
      'Username or password is incorrect.',
    );
    await expect(page.locator('.account-button .account-initial')).toHaveCount(0);

    await page.getByRole('button', { name: 'Register', exact: true }).click();
    await page.getByLabel('Username', { exact: true }).fill('ada');
    const passwordProgress = page.getByRole('progressbar', { name: 'Password requirements met' });
    await expect(passwordProgress).toHaveAttribute('aria-valuenow', '0');
    await page.getByLabel('Password', { exact: true }).pressSequentially('aB3!');
    await expect(passwordProgress).toHaveAttribute('aria-valuenow', '4');
    await expect(page.locator('#password-policy li.met')).toHaveCount(4);
    await expect(
      page.getByRole('progressbar', { name: 'Username requirements met' }),
    ).toHaveAttribute('aria-valuenow', '2');
    await page.getByLabel('Password', { exact: true }).fill('alllowercase');
    await page.locator('form').getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByText('Password does not meet the requirements above.')).toBeVisible();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('Password', { exact: true }).fill('Strong1!');
    await page.locator('form').getByRole('button', { name: 'Create account', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('alert').last()).toContainText('already taken');
    await expect(page.locator('.account-button .account-initial')).toHaveCount(0);
  });

  test('does not repeat a dismissed notice on reconnect and distinguishes failed logout from expiry', async ({
    page,
  }) => {
    await mockVisitor(page);
    let socket: WebSocketRoute | undefined;
    let handshakes = 0;
    await page.routeWebSocket('ws://localhost:8000/ws/posts', (connection) => {
      socket = connection;
      handshakes += 1;
    });
    await page.goto('/');
    await page.getByRole('button', { name: `Dismiss notification: ${notice}` }).click();
    await expect.poll(() => handshakes).toBe(1);
    await socket!.close();
    await expect.poll(() => handshakes).toBe(2);
    await expect(page.getByText(notice, { exact: true })).toHaveCount(0);
    await signIn(page);
    await page.route(`${api}/auth/logout`, async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      await route.fulfill({
        status: 500,
        json: { detail: 'failed' },
        headers: {
          'Access-Control-Allow-Origin': 'http://localhost:4200',
          'Access-Control-Allow-Credentials': 'true',
        },
      });
    });
    await page.getByRole('button', { name: 'Open Account' }).click();
    await page.getByRole('button', { name: 'Log out', exact: true }).click();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Could not log out');
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('.account-button .account-initial')).toBeVisible();
    await expect(page.getByText('Signed in as ada')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log out', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close account dialog' }).click();
    await expect(page.getByText(notice, { exact: true })).toHaveCount(0);
    await page.route(`${api}/auth/password`, async (route) => {
      if (route.request().method() === 'OPTIONS') return route.fallback();
      await route.fulfill({
        status: 401,
        json: { detail: 'Authentication required' },
        headers: {
          'Access-Control-Allow-Origin': 'http://localhost:4200',
          'Access-Control-Allow-Credentials': 'true',
        },
      });
    });
    await page.getByRole('button', { name: 'Open Account' }).click();
    await page.getByRole('button', { name: 'Change password', exact: true }).click();
    await page.getByLabel('Current password', { exact: true }).fill('Strong1!');
    await page.getByLabel('New password', { exact: true }).fill('Stronger2!');
    await page.locator('form').getByRole('button', { name: 'Change password' }).click();
    await expect(page.getByRole('dialog').getByRole('alert').last()).toContainText(
      'Your session has expired',
    );
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(
      page.locator('form').getByRole('button', { name: 'Log in', exact: true }),
    ).toBeVisible();
    await expect(page.locator('.account-button .account-initial')).toHaveCount(0);
    await expect(page.getByText(notice, { exact: true })).toBeVisible();
  });

  test('positions and styles notifications and keeps the compact composer author row responsive', async ({
    page,
  }) => {
    await mockVisitor(page);
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/');
    await signIn(page);
    await page.getByRole('button', { name: 'Dismiss notification: You are logged in.' }).click();
    await page.getByRole('button', { name: 'Open Account' }).click();
    await expect(page.getByRole('dialog').locator('app-notification-viewport')).toHaveCount(1);
    await page
      .getByRole('button', { name: 'Post', exact: true })
      .evaluate((node) => (node as HTMLButtonElement).click());
    await page.getByRole('button', { name: 'Close account dialog' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(2);
    // Exercise the real layout with a long translated/unbroken message independently of API mappings.
    await page
      .getByRole('alert')
      .first()
      .locator('p')
      .evaluate((node) => {
        node.textContent = 'LongMessage'.repeat(60);
      });
    // Measure settled layout, not the enter animation.
    await page
      .locator('.notification')
      .evaluateAll((nodes) =>
        Promise.all(nodes.flatMap((node) => node.getAnimations().map((a) => a.finished))),
      );
    const cards = await page.locator('.notification').evaluateAll((nodes) =>
      nodes.map((node) => {
        const bounds = node.getBoundingClientRect();
        const messageBounds = node.querySelector('p')!.getBoundingClientRect();
        const iconBounds = node.querySelector('.notification-icon')!.getBoundingClientRect();
        return {
          x: bounds.x,
          right: bounds.right,
          y: bounds.y,
          bottom: bounds.bottom,
          width: bounds.width,
          scrollWidth: node.scrollWidth,
          clientWidth: node.clientWidth,
          textAlign: getComputedStyle(node.querySelector('p')!).textAlign,
          messageCenter: messageBounds.y + messageBounds.height / 2,
          iconCenter: iconBounds.y + iconBounds.height / 2,
        };
      }),
    );
    expect(cards).toHaveLength(2);
    expect(cards[0].width).toBe(cards[1].width);
    expect(cards[0].bottom).toBeLessThan(cards[1].y);
    for (const card of cards) {
      expect(card.x).toBeGreaterThanOrEqual(0);
      expect(card.right).toBeLessThanOrEqual(320);
      expect(card.scrollWidth).toBeLessThanOrEqual(card.clientWidth);
      expect(card.textAlign).toBe('center');
      expect(Math.abs(card.messageCenter - card.iconCenter)).toBeLessThan(2);
    }
    await expect(page.locator('.notification-icon')).toHaveCount(2);
    const stack = await page.locator('.notification-stack').boundingBox();
    expect(stack).not.toBeNull();
    expect(stack!.x).toBeGreaterThan(0);
    expect(stack!.x + stack!.width).toBeLessThanOrEqual(320);
    expect(stack!.y + stack!.height).toBeLessThanOrEqual(568);
    expect(stack!.y + stack!.height).toBeGreaterThan(500);
    expect(Math.abs(stack!.x + stack!.width - 320)).toBeLessThanOrEqual(16);
    expect(Math.abs(stack!.y + stack!.height - 568)).toBeLessThanOrEqual(16);
    const dismiss = page.getByRole('alert').last().getByRole('button');
    const before = await dismiss.evaluate((node) => getComputedStyle(node).backgroundColor);
    await dismiss.hover();
    expect(before).toBe('rgba(0, 0, 0, 0)');
    // Hover colours ease in, so wait for the transition to settle.
    await expect
      .poll(() => dismiss.evaluate((node) => getComputedStyle(node).backgroundColor))
      .toBe('rgb(72, 37, 45)');
    await page.keyboard.press('Tab');
    await dismiss.focus();
    await expect(dismiss).toBeFocused();
    const focusStyle = await dismiss.evaluate((node) => {
      const style = getComputedStyle(node);
      return { outlineStyle: style.outlineStyle, outlineWidth: style.outlineWidth };
    });
    expect(focusStyle.outlineStyle).toBe('solid');
    expect(parseFloat(focusStyle.outlineWidth)).toBeGreaterThan(0);

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 320, height: 568 },
    ]) {
      await page.setViewportSize(viewport);
      const authorRow = page.locator('.author-row');
      const author = page.locator('.account-author');
      const checkboxField = page.locator('.checkbox-field');
      const checkbox = page.getByRole('checkbox', { name: 'Post anonymously' });
      await expect(author).toBeVisible();
      await expect(checkbox).toBeVisible();
      const boxes = await Promise.all([
        authorRow.boundingBox(),
        author.boundingBox(),
        checkboxField.boundingBox(),
        checkbox.boundingBox(),
      ]);
      expect(boxes.every((box) => box !== null)).toBe(true);
      expect(boxes[3]!.width).toBeLessThanOrEqual(24);
      expect(boxes[1]!.x).toBeGreaterThanOrEqual(boxes[0]!.x);
      expect(boxes[2]!.x + boxes[2]!.width).toBeLessThanOrEqual(boxes[0]!.x + boxes[0]!.width + 1);
      expect(boxes[1]!.y + boxes[1]!.height).toBeLessThanOrEqual(
        boxes[0]!.y + boxes[0]!.height + 1,
      );
      if (viewport.width > 360) {
        expect(boxes[1]!.x + boxes[1]!.width).toBeLessThanOrEqual(boxes[2]!.x + 1);
      }
    }
    await page.getByRole('button', { name: 'Open Account' }).click();
    const modal = await page.getByRole('dialog').boundingBox();
    expect(modal!.x).toBeGreaterThanOrEqual(0);
    expect(modal!.x + modal!.width).toBeLessThanOrEqual(320);
    expect(modal!.y + modal!.height).toBeLessThanOrEqual(568);
    await expect(page.locator('app-notification-viewport')).toHaveCount(1);
    await expect(page.getByRole('dialog').locator('app-notification-viewport')).toHaveCount(1);
    await page.screenshot({
      path: 'test-results\\narrow-account-notifications.png',
      fullPage: true,
    });
  });
});
