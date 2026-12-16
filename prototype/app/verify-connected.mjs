import assert from 'node:assert/strict';
import { webRequire } from '../read-design.mjs';
import { base } from './review-browser.mjs';

const { chromium } = webRequire('playwright');
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 180)); });
  await page.goto(base + '/#/opd-record');
  const checkLogin = async target => {
    await page.waitForURL(url => url.hash.startsWith('#/login?') &&
      new URLSearchParams(url.hash.slice('#/login?'.length)).get('redirect') === target);
    await page.locator('.system-login-form').waitFor();
    assert.equal(await page.locator('.pt-dock span').innerText(), '演示库 · 合成病例');
    assert.equal(await page.locator('.shell').count(), 0);
  };
  await checkLogin('/opd-record');
  await page.getByRole('button', { name: '页面目录', exact: true }).click();
  await page.locator('[data-page="models"]').click();
  await checkLogin('/models');
  assert.deepEqual(errors, []);
  console.log({ anonymousAccess: 'LOGIN_REQUIRED', destinations: ['/opd-record', '/models'], errors });
} finally {
  await browser.close();
}
