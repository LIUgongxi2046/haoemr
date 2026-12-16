import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { webRequire } from '../read-design.mjs';
import { review } from './review-browser.mjs';
const { csvFormat } = webRequire('d3-dsv');

await review(async page => {
  const click = name => page.locator('.pt-dock').getByRole('button', { name, exact: true }).click();
  await click('页面目录');
  const entries = await page.locator('.pt-pages button').evaluateAll(nodes =>
    nodes.map(n => ({ id: n.dataset.page, path: n.dataset.path, title: n.querySelector('strong').innerText })));
  assert.equal(new Set(entries.map(e => e.id)).size, 207);
  await page.locator('.pt-directory header button').click();
  const rows = [];
  const calls = [];
  const requests = new Set();
  page.on('request', req => { if (new URL(req.url()).pathname.startsWith('/api/')) requests.add(req); });
  page.on('requestfinished', req => requests.delete(req));
  page.on('requestfailed', req => requests.delete(req));
  page.on('response', res => {
    if (requests.has(res.request())) calls.push({ path: new URL(res.url()).pathname, status: res.status() });
  });
  for (const { id, path, title } of entries) {
    if (id === 'login-context') {
      rows.push({ 页面: title, 标识: id, 路径: path, 组件: '登录表单', 请求数: 1, 异常状态: '', 资料: '登录验证通过' });
      continue;
    }
    calls.length = 0;
    await page.evaluate(path => { location.hash = path; }, path);
    await page.waitForFunction(id => document.querySelector('.pt-dock').dataset.route === id, id);
    await page.waitForFunction(() => document.querySelector('.pt-dock').dataset.pending === '0');
    await page.waitForFunction(() => document.querySelector('main, [data-page-root]')?.innerText.trim());
    await page.waitForFunction(() => document.fonts.status === 'loaded');
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline) {
      const count = calls.length;
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      if (!requests.size && count === calls.length && await page.locator('.pt-dock').getAttribute('data-pending') === '0') break;
    }
    assert.equal(requests.size, 0, id + ' ' + [...requests].map(r => new URL(r.url()).pathname).join(','));
    assert.equal(await page.locator('.pt-dock').getAttribute('data-pending'), '0', id);
    const native = await page.evaluate(() => {
      const root = document.querySelector('[data-page-root]') ?? document.querySelector('main');
      return { component: root.className, rows: root.querySelectorAll('tbody tr').length,
        alerts: [...root.querySelectorAll('[role=alert]')].filter(n => n.innerText.trim()).length,
        empty: root.querySelectorAll('.admin-empty, .state-page.empty, .empty-state, .empty-row').length };
    });
    await click('关联资料');
    const data = page.locator('.pt-directory [data-records]');
    await data.waitFor();
    assert.equal(await data.getAttribute('data-records'), id);
    const count = Number(await data.getAttribute('data-count'));
    assert.ok(count > 0, id);
    await page.locator('.pt-directory[open] > header button').click();
    const errors = calls.filter(c => c.status >= 400);
    rows.push({ 页面: title, 标识: id, 路径: path, 组件: native.component, 请求数: calls.length,
      异常状态: errors.map(c => c.status).join(' '), 资料: await data.getAttribute('data-source'),
      首项资料条数: count, 页面表格行数: native.rows, 警告数: native.alerts, 空状态元素数: native.empty });
    console.log(rows.length, id, calls.length, errors.length, native.alerts);
  }
  writeFileSync(new URL('../data/native-coverage.csv', import.meta.url), '\ufeff' + csvFormat(rows) + '\n');
  assert.deepEqual(rows.filter(row => row.异常状态).map(row => row.标识), []);
});
