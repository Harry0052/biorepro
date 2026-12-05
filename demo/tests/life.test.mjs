import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {COLUMNS, PRINTED_E0, age100Gap, construct, csv, halfCohort, headline, parse, run, verifyBytes} from '../core.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const payload = read('data/life-table.csv');
const manifest = JSON.parse(read('data/manifest.json'));
const text = payload.toString();
const lines = text.trimEnd().split('\n');
const input = parse(text);
const page = read('index.html').toString();

test('verifies pinned bytes and rejects modified data or manifest before running', async () => {
  assert.equal(await verifyBytes(payload, manifest), text);
  await assert.rejects(verifyBytes(Buffer.concat([payload, Buffer.from(' ')]), manifest), /hash_mismatch/);
  await assert.rejects(verifyBytes(payload, {...manifest, extract_sha256: 'bad'}), /hash_mismatch/);
});

test('rebuilds the printed 2022 life expectancy for every population', () => {
  for (const group of ['total', 'male', 'female']) {
    const report = run(input, group, 'ex', 'report');
    assert.equal(report.comparisons, 101);
    assert.equal(report.outsideTolerance, 0);
    assert.equal(report.status, 'agree');
    assert.equal(report.printed, PRINTED_E0[group]);
    assert.equal(report.publishedAtBirth.toFixed(1), PRINTED_E0[group]);
    assert.ok(Math.abs(report.rebuiltAtBirth - report.publishedAtBirth) < 1e-5);
    assert.ok(report.maxAbsoluteDifference < COLUMNS.ex.report);
    assert.deepEqual(run(input, group, 'ex', 'report'), report);
  }
});

test('does not read published life expectancy when rebuilding it', () => {
  const cleared = parse(text.replace(/,[0-9.]+$/gm, ',0'));
  const report = run(cleared, 'total', 'ex', 'report');
  assert.equal(report.printed, '77.5');
  assert.equal(report.publishedAtBirth, 0);
  assert.ok(report.rebuiltAtBirth > 77 && report.rebuiltAtBirth < 78);
});

test('report precision agrees for survivors, deaths, and person-years', () => {
  for (const group of ['total', 'male', 'female']) {
    for (const metric of ['lx', 'dx', 'Tx']) {
      const report = run(input, group, metric, 'report');
      assert.equal(report.outsideTolerance, 0, `${group} ${metric}`);
      assert.ok(report.maxAbsoluteDifference < COLUMNS[metric].report);
    }
  }
});

test('a tighter tolerance surfaces rounding instead of hiding it', () => {
  const report = run(input, 'total', 'ex', 'tight');
  assert.ok(report.outsideTolerance > 0);
  assert.ok(report.outsideTolerance < 101);
  assert.match(csv(report), /^age,column,published,actual,difference,status\n0,ex,/);
  assert.equal(csv(report).trimEnd().split('\n').length, 102);
});

test('the first-screen finding is the age-100 sex ratio in the official tables', () => {
  const fact = headline(input);
  const gap = age100Gap(input);
  assert.equal(fact.ratio, '2.98');
  assert.equal(fact.femaleLabel, '2,242.5');
  assert.equal(fact.maleLabel, '753.4');
  assert.equal(fact.title, 'A girl in the 2022 U.S. life table was 2.98 times as likely as a boy to reach age 100.');
  assert.ok(Math.abs(gap.ratio - 2.976588846611212) < 1e-12);
  const half = halfCohort(input);
  assert.equal(half.aboveHalfAt81, true);
  assert.equal(half.belowHalfAt82, true);
  assert.equal(fact.alive81Label, '52,170.1');
  assert.equal(fact.alive82Label, '49,235.4');
});

test('age 0 is the radix and age 100 closes the cohort', () => {
  const built = construct(input.total);
  assert.equal(built[0].rebuilt.lx, 100000);
  assert.equal(built[100].age, 100);
  assert.equal(built[100].qx, 1);
  const endpoint = run(input, 'total', 'dx', 'tight').cells[100];
  assert.ok(Math.abs(endpoint.actual - endpoint.rebuiltLx) < 1e-9);
});

test('distinguishes schema changes, duplicate keys, missing endpoints and unknown profiles', () => {
  assert.throws(() => parse(text.replace('group,age', 'group,interval')), /schema_mismatch/);
  assert.throws(() => parse([...lines, lines[1]].join('\n')), /duplicate_key/);
  assert.throws(() => parse([lines[0], ...lines.slice(2)].join('\n')), /missing_endpoint/);
  assert.throws(() => run(input, 'total', 'ex', 'untrusted'), /invalid_tolerance_profile/);
});

test('the page uses relative asset paths so GitHub Pages can serve /biorepro/', () => {
  assert.match(page, /href="\.\/style\.css"/);
  assert.match(page, /src="\.\/app\.mjs"/);
  assert.doesNotMatch(page, /(?:href|src)="\/(?!\/)/);
});
