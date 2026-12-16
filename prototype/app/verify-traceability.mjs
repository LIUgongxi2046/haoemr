import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { webRequire } from '../read-design.mjs';
import { generatedRouteContract } from '../../web/src/generated/route-contract.ts';

const { csvParse } = webRequire('d3-dsv');
const rows = csvParse(readFileSync(new URL('../traceability.csv', import.meta.url), 'utf8'));
const routes = new Map(generatedRouteContract.routes.map(r => [r.route_id, r]));
assert.equal(routes.size, generatedRouteContract.route_count);
const review = JSON.parse(readFileSync(new URL('../review-requirements.json', import.meta.url), 'utf8'));
assert.equal(rows.length + review.length, 138);
for (let n = 1; n <= 138; n++) {
  const suffix = String(n).padStart(3, '0');
  const row = [...rows, ...review].find(r => r.fr === 'FR-' + suffix);
  assert.equal(row.ac, 'AC-' + suffix);
  if (review.includes(row)) {
    assert.ok(row.scope && row.routes.length && row.routes.every(id => routes.has(id)), row.fr);
    continue;
  }
  const spec = routes.get(row.route.slice(1));
  assert.ok(spec, row.route);
  assert.ok(spec.fr_refs.includes(row.fr) && spec.ac_refs.includes(row.ac), row.fr + ' ' + row.route);
}
console.log({ directReferences: rows.length, partialReferences: review.map(r => r.fr), routes: routes.size });
