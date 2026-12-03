import {CONTRACT, GROUPS, REQUIRED_HASH, parse, verifyBytes, run, csv} from './core.mjs';
const get = id => document.getElementById(id);
const form = get('run-form');
let data, manifest, report;
const shown = n => n === 0 ? '0' : Math.abs(n) < 1e-4 ? n.toExponential(3) : n.toFixed(8);

function trace(cell) {
  const address = cell.age + 4;
  const numeratorColumn = report.metric === 'ex' ? 'F' : 'D';
  const publishedColumn = report.metric === 'ex' ? 'G' : 'B';
  const workbook = manifest.archive[report.group].url.split('/').at(-1);
  get('trace').textContent = workbook + ', age ' + (cell.age === 100 ? '100+' : cell.age)
    + ': ' + numeratorColumn + address + ' (' + cell.numerator + ') ÷ C' + address
    + ' (' + cell.denominator + '). Published cell ' + publishedColumn + address + ': '
    + cell.published + '. Signed difference: ' + shown(cell.difference) + '.';
}

function table() {
  if (!report) return;
  const rows = report.cells.filter(c => !get('differences').checked || c.status !== 'match');
  const fragment = document.createDocumentFragment();
  for (const cell of rows) {
    const row = document.createElement('tr');
    row.dataset.status = cell.status;
    const values = [cell.age === 100 ? '100+' : cell.age, shown(cell.published),
      shown(cell.actual), shown(cell.difference), cell.status];
    values.forEach((value, i) => {
      const element = document.createElement(i ? 'td' : 'th');
      if (!i) element.scope = 'row';
      if (!i) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'text-button';
        button.setAttribute('aria-label', 'Trace age ' + value);
        button.textContent = value;
        button.addEventListener('click', () => trace(cell));
        element.append(button);
      } else {
        element.textContent = value;
      }
      if (i === 3) {
        const meter = document.createElement('meter');
        meter.min = 0;
        meter.max = Math.max(report.maxAbsoluteDifference, report.tolerance);
        meter.low = report.tolerance;
        meter.optimum = 0;
        meter.high = Math.min(meter.max, report.tolerance);
        meter.value = Math.abs(cell.difference);
        meter.setAttribute('aria-label', 'Absolute difference');
        element.append(meter);
      }
      row.append(element);
    });
    fragment.append(row);
  }
  if (!rows.length) {
    const row = document.createElement('tr'), cell = document.createElement('td');
    cell.colSpan = 5;
    cell.textContent = 'No cells outside the selected tolerance.';
    row.append(cell);
    fragment.append(row);
  }
  get('rows').replaceChildren(fragment);
}

function reproduce() {
  if (!data) return;
  const {group,metric,profile} = Object.fromEntries(new FormData(form));
  report = run(data,group,metric,profile);
  get('status').textContent = report.outsideTolerance + ' of ' + report.comparisons
    + ' cells outside tolerance (' + report.tolerance + ' ' + report.unit + '). Input SHA-256 verified.';
  get('formula').textContent = report.formula;
  get('max').textContent = shown(report.maxAbsoluteDifference);
  get('rmse').textContent = shown(report.rmse);
  get('trace').textContent = 'Select an age to inspect the source cells.';
  get('caption').textContent = GROUPS[group] + ' · ' + CONTRACT[metric].label + ' · ' + report.unit;
  table();
}

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

form.addEventListener('submit', event => { event.preventDefault(); reproduce(); });
get('differences').addEventListener('change', table);
get('csv').addEventListener('click', () => download('biorepro-comparison.csv', csv(report), 'text/csv'));
get('json').addEventListener('click', () => download('biorepro-evidence.json', JSON.stringify({
  evidenceVersion: 1, source: manifest, verifiedSha256: REQUIRED_HASH,
  engine: 'BioRepro static runner v1 (browser JavaScript, no user code execution)',
  comparison: report}, null, 2), 'application/json'));
try {
  const [source, extract] = await Promise.all([fetch('./data/manifest.json'), fetch('./data/life-table.csv')]);
  if (!source.ok || !extract.ok) throw Error('source_unavailable');
  manifest = await source.json();
  data = parse(await verifyBytes(await extract.arrayBuffer(), manifest));
  for (const id of ['submit','csv','json']) get(id).disabled = false;
  reproduce();
} catch {
  get('status').textContent = 'Run blocked: the source extract could not be loaded or verified.';
}
