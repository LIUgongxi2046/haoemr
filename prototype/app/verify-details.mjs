import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { webRequire } from '../read-design.mjs';
import { review, settle } from './review-browser.mjs';

const { csvParse, csvFormat } = webRequire('d3-dsv');
const data = JSON.parse(execFileSync('psql', ['-X', '-h', '127.0.0.1', '-p', '55446', '-d', 'haoemr_preview', '-At', '-c', `
  select json_build_object(
    'document', document_id, 'version', current_version_id,
    'person', (select person_id from workforce_person order by person_id limit 1),
    'assessment', (select department_support_assessment_id from department_support_assessment order by department_support_assessment_id limit 1),
    'credential', (select credential_id from practitioner_credential order by credential_id limit 1),
    'asset', (select medical_record_asset_id from medical_record_asset order by medical_record_asset_id limit 1),
    'device', (select device_code from device order by device_code limit 1),
    'project', (select project_id from research_project order by project_id limit 1)
  ) from clinical_document where document_id = '018f0000-0000-7000-8000-000000001001'
`], { encoding: 'utf8' }));
assert.ok(Object.values(data).every(Boolean));
const documentPath = '/record/documents/' + data.document;
const paths = new Map([
  ['record-document-depth-3', documentPath],
  ['record-version-depth-4', documentPath + '/versions/' + data.version],
  ['administration-workforce-deep-detail', '/admin/users/' + data.person],
  ['device-detail', '/device-monitoring/' + encodeURIComponent(data.device)],
  ['research-project-detail', '/research/' + data.project],
]);
for (const [id, name, path] of [
  ['quality-rating-assessment-detail', 'quality-rating', '/quality-rating/assessments/' + data.assessment],
  ['credential-grant-detail', 'credentials', '/credentials/grants/' + data.credential],
  ['archive-asset-detail', 'archive-assets', '/archive-assets/' + data.asset],
]) {
  paths.set(id, path);
  for (const [index, segment] of ['actions', 'evidence', 'reviews'].entries()) {
    paths.set(name + '-depth-' + (index + 5), path + '/' + segment);
  }
}
const entries = csvParse(readFileSync(new URL('../data/coverage.csv', import.meta.url), 'utf8').replace(/^\uFEFF/, ''))
  .filter(r => r.范围 === '所属模块资料');
assert.equal(entries.length, 40);
await review(async page => {
  const output = [];
  const errors = [];
  page.on('response', res => { if (res.status() >= 400) errors.push(res.status()); });
  for (const { 标识, 路径, 直接来源 } of entries) {
    const path = paths.get(标识);
    if (path) {
      await page.evaluate(path => { location.hash = path; }, path);
      await page.waitForFunction(id => document.querySelector('.pt-dock').dataset.route === id, 标识);
      await settle(page);
      assert.ok((await page.locator('main').last().innerText()).trim(), 标识);
      console.log(标识, 'alerts', await page.locator('main [role=alert]:visible').count());
    }
    output.push({ 标识, 路径, 关联资料: 直接来源, 核验范围: path ? '使用库内编号访问' : '所属模块资料',
      异常状态: errors.splice(0).join(' '), 警告数: path ? await page.locator('main [role=alert]:visible').count() : '' });
  }
  assert.equal(output.filter(r => r.核验范围 === '使用库内编号访问').length, paths.size);
  writeFileSync(new URL('../data/detail-coverage.csv', import.meta.url), '\ufeff' + csvFormat(output) + '\n');
  assert.deepEqual(output.filter(r => r.异常状态 || r.警告数), []);
});
