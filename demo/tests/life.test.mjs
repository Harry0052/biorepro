import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {parse,verifyBytes,run,csv} from '../core.mjs';

const read = path => readFileSync(new URL('../data/' + path, import.meta.url));
const payload = read('life-table.csv');
const manifest = JSON.parse(read('manifest.json'));
const text = payload.toString();
const lines = text.trimEnd().split('\n');
const input = parse(text);

test('verifies pinned bytes and rejects modified data or manifest before running', async () => {
  assert.equal(await verifyBytes(payload, manifest), text);
  await assert.rejects(verifyBytes(Buffer.concat([payload, Buffer.from(' ')]), manifest), /hash_mismatch/);
  await assert.rejects(verifyBytes(payload, {...manifest, extract_sha256:'bad'}), /hash_mismatch/);
});

test('reproduces both endpoints for all three populations within declared tolerance', () => {
  for (const group of ['total','male','female']) for (const metric of ['ex','qx']) {
    const report = run(input,group,metric,'workbook');
    assert.equal(report.comparisons, 101);
    assert.equal(report.outsideTolerance, 0);
    assert.equal(report.status, 'agree');
    assert.deepEqual(run(input,group,metric,'workbook'), report);
  }
});

test('tight tolerance points to the actual workbook cell and input values', () => {
  const report = run(input,'total','ex','strict');
  assert.equal(report.outsideTolerance,26);
  const cell = report.cells[0];
  assert.equal(cell.column,'ex');
  assert.equal(cell.numerator,7745694.5);
  assert.equal(cell.denominator,100000);
  assert.equal(cell.published,77.45694732666016);
  assert.equal(cell.actual,77.456945);
  assert.equal(cell.status,'outside tolerance');
  assert.match(csv(report), /^age,column,numerator,denominator,published,actual,difference,status\n0,ex,/);
  assert.equal(csv(report).trimEnd().split('\n').length,102);
});

test('distinguishes schema changes, duplicate keys, missing endpoints and unknown profiles', () => {
  assert.throws(() => parse(text.replace('group,age','group,interval')), /schema_mismatch/);
  assert.throws(() => parse([...lines,lines[1]].join('\n')), /duplicate_key/);
  assert.throws(() => parse([lines[0],...lines.slice(2)].join('\n')), /missing_endpoint/);
  assert.throws(() => run(input,'total','ex','untrusted'), /invalid_tolerance_profile/);
});

test('accepts an actual zero difference; closed 100+ row is not missing', () => {
  const endpoint = run(input,'total','qx','strict').cells[100];
  assert.equal(endpoint.age,100);
  assert.equal(endpoint.published,1);
  assert.equal(endpoint.difference,0);
  assert.equal(endpoint.status,'match');
});
