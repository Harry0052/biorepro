import {COLUMNS, GROUPS, PRINTED_E0, REQUIRED_HASH, headline, run, csv, parse, verifyBytes} from './core.mjs';

const get = id => document.getElementById(id);
const form = get('run-form');
let data, manifest, report, fact;

const shown = (metric, value) => {
  if (value === 0) return '0';
  if (metric === 'ex') return Math.abs(value) < 1e-4 ? value.toExponential(2) : value.toFixed(5);
  if (metric === 'lx' || metric === 'Tx') return value.toLocaleString('en-US', {maximumFractionDigits: 2});
  if (Math.abs(value) < 1e-4) return value.toExponential(2);
  return value.toLocaleString('en-US', {maximumFractionDigits: 4});
};

function fillFinding() {
  fact = headline(data);
  get('finding').textContent = fact.title;
  get('finding-detail').textContent =
    `${fact.femaleLabel} of 100,000 girls were still alive at age 100, and ${fact.maleLabel} of 100,000 boys. ` +
    `Life expectancy at birth in the same tables was 77.5 years. That mean is not the age when half the cohort has died: ` +
    `${fact.alive81Label} of 100,000 people were still alive at age 81, and ${fact.alive82Label} at age 82.`;
  const figures = [
    ['Girls alive at 100', fact.femaleLabel, 'per 100,000 · Table 3'],
    ['Boys alive at 100', fact.maleLabel, 'per 100,000 · Table 2'],
    ['Ratio', `${fact.ratio}×`, `exact ratio ${fact.exactRatio.toFixed(3)}`],
  ];
  const list = get('figures');
  list.replaceChildren();
  for (const [term, value, note] of figures) {
    const wrap = document.createElement('div');
    const label = document.createElement('p');
    const amount = document.createElement('p');
    const caption = document.createElement('p');
    label.className = 'figure-label';
    amount.className = 'figure-value';
    caption.className = 'figure-note';
    label.textContent = term;
    amount.textContent = value;
    caption.textContent = note;
    wrap.append(label, amount, caption);
    list.append(wrap);
  }
  get('source-line').textContent =
    'Computed from the period life table, a hypothetical cohort, not a forecast for one child. ' +
    'Tables 1–3 of Arias, Xu, and Kochanek, United States Life Tables, 2022. ' +
    'Public-domain U.S. government work. The extract has 303 age rows.';
}

function fillBirth() {
  const host = get('result-cards');
  host.replaceChildren();
  const notes = [];
  for (const group of ['total', 'male', 'female']) {
    const cardReport = run(data, group, 'ex', 'report');
    const article = document.createElement('article');
    article.className = cardReport.printed === PRINTED_E0[group] && cardReport.outsideTolerance === 0 ? 'match' : '';
    const name = document.createElement('small');
    const strong = document.createElement('strong');
    const detail = document.createElement('p');
    name.textContent = GROUPS[group];
    strong.textContent = `${cardReport.printed} years`;
    const residual = cardReport.publishedAtBirth - cardReport.rebuiltAtBirth;
    detail.textContent =
      `Rebuilt ${cardReport.rebuiltAtBirth.toFixed(5)} · workbook ${cardReport.publishedAtBirth.toFixed(5)} · ` +
      `residual ${residual.toExponential(2)} years`;
    article.append(name, strong, detail);
    host.append(article);
    notes.push(`${GROUPS[group]} ${cardReport.outsideTolerance} of ${cardReport.comparisons}`);
  }
  get('result-note').textContent =
    `Report precision, life expectancy: ${notes.join('; ')} cells outside tolerance. ` +
    `The printed figures are the one-decimal values in the NCHS abstract. ` +
    `The 1.1-year rise from 2021 is the report’s comparison; these files do not include 2021.`;
}

function trace(cell) {
  const address = cell.age + 4;
  const workbook = manifest.archive[report.group].url.split('/').at(-1);
  const ageLabel = cell.age === 100 ? '100+' : String(cell.age);
  get('trace').textContent =
    `${workbook}, age ${ageLabel}. Survivors were rebuilt from a radix of 100,000 and qₓ in column B ` +
    `(B${address} = ${cell.qx}). Person-years Lₓ in column E (E${address} = ${cell.Lx}) are summed from the oldest age. ` +
    `Rebuilt lₓ = ${cell.rebuiltLx.toFixed(4)}; rebuilt Tₓ = ${cell.rebuiltTx.toFixed(4)}. ` +
    `Published ${cell.column} at row ${address} is ${cell.published}. Signed difference ${shown(report.metric, cell.difference)}.`;
}

function table() {
  if (!report) return;
  const rows = report.cells.filter(cell => !get('differences').checked || cell.status !== 'match');
  const fragment = document.createDocumentFragment();
  for (const cell of rows) {
    const row = document.createElement('tr');
    row.dataset.status = cell.status;
    const values = [
      cell.age === 100 ? '100+' : cell.age,
      shown(report.metric, cell.published),
      shown(report.metric, cell.actual),
      shown(report.metric, cell.difference),
      cell.status,
    ];
    values.forEach((value, index) => {
      const element = document.createElement(index ? 'td' : 'th');
      if (!index) {
        element.scope = 'row';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'text-button';
        button.setAttribute('aria-label', `Trace age ${value}`);
        button.textContent = value;
        button.addEventListener('click', () => trace(cell));
        element.append(button);
      } else {
        element.textContent = value;
      }
      row.append(element);
    });
    fragment.append(row);
  }
  if (!rows.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 5;
    cell.textContent = 'No cells outside the selected tolerance.';
    row.append(cell);
    fragment.append(row);
  }
  get('rows').replaceChildren(fragment);
}

function reproduce() {
  if (!data) return;
  const {group, metric, profile} = Object.fromEntries(new FormData(form));
  report = run(data, group, metric, profile);
  get('status').textContent =
    `${report.outsideTolerance} of ${report.comparisons} ${report.label.toLowerCase()} cells outside tolerance ` +
    `(${report.tolerance} ${report.unit}). Life expectancy at birth rebuilds to ${report.printed} years. Input SHA-256 verified.`;
  get('formula').textContent = report.formula;
  get('outside').textContent = `${report.outsideTolerance} of ${report.comparisons}`;
  get('max').textContent = shown(metric, report.maxAbsoluteDifference);
  get('rmse').textContent = shown(metric, report.rmse);
  get('caption').textContent = `${GROUPS[group]} · ${COLUMNS[metric].label} · ${report.unit}`;
  get('trace').textContent = 'Select an age to see how that cell was rebuilt.';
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
for (const element of form.elements) {
  if (element.tagName === 'SELECT') element.addEventListener('change', reproduce);
}
get('csv').addEventListener('click', () => download('biorepro-comparison.csv', csv(report), 'text/csv'));
get('json').addEventListener('click', () => download('biorepro-evidence.json', JSON.stringify({
  evidenceVersion: 2,
  source: manifest,
  verifiedSha256: REQUIRED_HASH,
  engine: 'BioRepro life-table rebuild (browser JavaScript, no user code)',
  finding: fact,
  comparison: report,
}, null, 2), 'application/json'));

try {
  const manifestUrl = new URL('./data/manifest.json', import.meta.url);
  const tableUrl = new URL('./data/life-table.csv', import.meta.url);
  const [source, extract] = await Promise.all([fetch(manifestUrl), fetch(tableUrl)]);
  if (!source.ok || !extract.ok) throw new Error('source_unavailable');
  manifest = await source.json();
  data = parse(await verifyBytes(await extract.arrayBuffer(), manifest));
  fillFinding();
  fillBirth();
  for (const id of ['submit', 'csv', 'json']) get(id).disabled = false;
  reproduce();
} catch {
  get('status').textContent = 'Run blocked: the source extract could not be loaded or verified.';
  get('finding').textContent = 'The pinned life table could not be verified.';
}
