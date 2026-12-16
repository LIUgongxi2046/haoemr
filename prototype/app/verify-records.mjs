import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { webRequire } from '../read-design.mjs';

const { chromium } = webRequire('playwright');
const { csvFormat } = webRequire('d3-dsv');
const source = JSON.parse(readFileSync(new URL('../data/clinical.json', import.meta.url)));
const names = JSON.parse(readFileSync(new URL('../data/display-names.json', import.meta.url)));
assert.equal(new Set(source.patients.rows.map(([id]) => names[id])).size, 100);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.setDefaultNavigationTimeout(60000);
  const problems = [];
  page.on('pageerror', e => problems.push(e.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) problems.push(req.url()); });
  await page.goto(new URL('../prototype.html#/ai-assistant', import.meta.url).href);
  const table = page.locator('.pt-library [data-records]');
  await table.waitFor();
  assert.equal(await table.getAttribute('data-count'), '100');
  const first = source.patients.rows[0][0];
  assert.equal(await table.locator('.pt-patient-name').first().innerText(), names[first]);
  await table.locator('.pt-patient-name').first().click();
  assert.ok((await table.locator('dialog[open]').innerText()).includes(first));
  await table.locator('dialog[open] button.primary').click();
  assert.equal(await table.getAttribute('data-count'), '1');
  await table.getByText('全部患者', { exact: true }).click();
  await page.locator('.pt-dock').getByText('页面目录').click();
  const pages = await page.locator('.pt-pages button').evaluateAll(nodes =>
    nodes.map(n => ({ title: n.querySelector('strong').innerText, id: n.dataset.page, path: n.dataset.path })));
  await page.locator('.pt-directory[open] > nav').getByText('详情路径').click();
  const details = await page.locator('[data-reference]').evaluateAll(nodes => nodes.map(n =>
    ({ title: n.innerText, id: n.dataset.reference, path: n.nextElementSibling.innerText })));
  assert.equal(pages.length, 207);
  assert.equal(details.length, 40);
  const rows = [];
  for (const { title, id, path } of pages) {
    await page.evaluate(path => { location.hash = path; }, path);
    const root = page.locator('.pt-library [data-records="' + id + '"]');
    await root.waitFor();
    const info = await root.evaluate(n => ({
      含脱敏记录: n.dataset.hasCases === 'true' ? '是' : '否', 默认类型: n.dataset.kind,
      默认内容: n.querySelector('.pt-data-bar strong').innerText, 默认条数: Number(n.dataset.count),
      直接来源: n.dataset.source, 可选内容: [...n.querySelectorAll('.pt-tabs button')].map(b => b.innerText).join('、'),
    }));
    assert.ok(info.默认条数 > 0, id);
    rows.push({ 页面: title, 标识: id, 路径: path, 范围: '页面资料', ...info });
  }
  for (const { title, id, path } of details) {
    const parents = rows.filter(row => row.范围 === '页面资料' && row.页面 === title);
    assert.equal(parents.length, 1, id);
    rows.push({ ...parents[0], 标识: id, 路径: path, 范围: '所属模块资料' });
  }
  assert.deepEqual(problems, []);
  writeFileSync(new URL('../data/coverage.csv', import.meta.url), '\ufeff' + csvFormat(rows) + '\n');
  const records = Object.values(source).filter(t => t.columns.includes('subject_id')).reduce((total, t) => total + t.rows.length, 0);
  console.log({ pages: pages.length, details: details.length, records, patients: source.patients.rows.length });
} finally {
  await browser.close();
}
