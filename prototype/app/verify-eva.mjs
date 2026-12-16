import assert from 'node:assert/strict';
import { review, settle } from './review-browser.mjs';

await review(async page => {
  const names = page.locator('.eva-default-patients button b');
  assert.deepEqual(await names.allTextContents(), ['张慧敏', '陈国栋', '李沐晴']);
  const teams = page.locator('.xiaonan-team-list button');
  const history = page.locator('.eva-run-history button');
  const messages = page.locator('.eva-agent-message');
  const checkRun = async () => {
    assert.equal(await messages.count(), 2);
    assert.equal(await messages.first().locator('p').innerText(), await history.first().locator('b').innerText());
    assert.match(await messages.last().locator('.eva-message-actions').innerText(), /待医生审阅/);
    assert.equal(await messages.last().locator('.agent-candidate-review').count(), 1);
    await messages.last().locator('.eva-events-toggle').click();
    const events = messages.last().locator('.eva-inline-events li:visible');
    assert.ok(await events.count() > 0);
    console.log({ teams: await teams.count(), history: await history.count(), events: await events.count(),
      review: await messages.last().locator('.agent-candidate-review').count() });
  };
  assert.equal(await history.count(), 21);
  assert.equal(await teams.count(), 14);
  await checkRun();
  await names.nth(1).click();
  await settle(page);
  assert.equal(await history.count(), 2);
  assert.equal(await messages.count(), 0);
  await history.first().click();
  await settle(page);
  await checkRun();
  await names.nth(2).click();
  await settle(page);
  assert.equal(await history.count(), 0);
  assert.equal(await messages.count(), 0);
  await page.locator('.topbar-ai-assistant').click();
  await page.locator('.eva-popup-shell .xiaonan-team-list button').first().waitFor();
  await page.locator('.eva-popup-message.assistant').waitFor();
  assert.equal(await page.locator('.eva-popup-shell .eva-run-history button').count(), 21);
  await page.locator('.eva-popup-header').getByText('右侧窗').click();
  await page.locator('.eva-side-patient-bar').click();
  assert.equal(await page.locator('aside .eva-popup-shell .eva-run-history button').count(), 21);
  await page.locator('aside .eva-popup-close').click();
  for (const path of ['/patient-registry', '/admin', '/quality-center']) {
    await page.evaluate(path => { location.hash = path; }, path);
    await page.waitForFunction(path => document.querySelector('.pt-dock').dataset.route === path.slice(1), path);
    await settle(page);
    assert.deepEqual(await page.locator('main [role=alert]').allInnerTexts(), [], path);
  }
});
