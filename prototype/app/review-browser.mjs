import assert from 'node:assert/strict';
import { webRequire } from '../read-design.mjs';
const { chromium } = webRequire('playwright');
export const base = 'http://127.0.0.1:' + Number(process.env.PREVIEW_PORT ?? 4173);

export async function review(run) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.setDefaultTimeout(60000);
    page.setDefaultNavigationTimeout(60000);
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    page.on('response', response => {
      if (response.status() >= 400) console.error(response.status(), new URL(response.url()).pathname);
    });
    await page.goto(base + '/#/ai-assistant');
    const username = page.locator('.system-login-form [name=username]');
    const password = page.locator('.system-login-form [name=password]');
    assert.equal(await username.inputValue(), 'linwei');
    assert.equal(await password.inputValue(), 'HaoEMR-dev!');
    assert.equal(await username.isEditable(), false);
    assert.equal(await password.isEditable(), false);
    assert.equal(await password.getAttribute('type'), 'password');
    await page.getByRole('button', { name: '显示密码' }).click();
    assert.equal(await password.getAttribute('type'), 'text');
    await page.getByRole('button', { name: '隐藏密码' }).click();
    await page.locator('.system-login-submit').click();
    await page.locator('.eva-patient-picker, .system-login-form [role=alert]').first().waitFor();
    assert.equal(await page.locator('.eva-patient-picker').count(), 1);
    await settle(page);
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

export async function settle(page) {
  await page.waitForFunction(() => document.querySelector('.pt-dock')?.dataset.pending === '0');
  await page.waitForLoadState('networkidle');
}
