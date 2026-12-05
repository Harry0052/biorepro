export const REQUIRED_HASH = '76fa513d898b3ec53ff4a2687b49abb7183568db356b9729a68f64b148a350c4';
const HEADER = 'group,age,qx,lx,dx,Lx,Tx,ex';
export const RADIX = 100000;
export const GROUPS = {total: 'Total population', male: 'Male', female: 'Female'};
/** One-decimal figures printed in NVSR 74(2). Checked against the rebuild; never used as inputs. */
export const PRINTED_E0 = {total: '77.5', male: '74.8', female: '80.2'};
export const COLUMNS = {
  ex: {
    label: 'Life expectancy',
    unit: 'years',
    formula: 'Tₓ / lₓ',
    report: 2e-5,
    tight: 5e-6,
  },
  lx: {
    label: 'Survivors',
    unit: 'per 100,000',
    formula: 'l₀ = 100,000; lₓ₊₁ = lₓ × (1 − qₓ)',
    report: 0.05,
    tight: 0.01,
  },
  dx: {
    label: 'Life-table deaths',
    unit: 'per 100,000',
    formula: 'lₓ × qₓ',
    report: 0.002,
    tight: 0.0005,
  },
  Tx: {
    label: 'Person-years lived above this age',
    unit: 'person-years',
    formula: 'sum of Lᵧ for every age y at or above x',
    report: 0.5,
    tight: 0.1,
  },
};
const DECIMAL = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;

export function formatPeople(value) {
  const [whole, frac] = value.toFixed(1).split('.');
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${frac}`;
}

export function parse(text) {
  const [header, ...lines] = text.trimEnd().split(/\r?\n/);
  if (header !== HEADER) throw new Error('schema_mismatch');
  const groups = Object.fromEntries(Object.keys(GROUPS).map(key => [key, new Map()]));
  for (const line of lines) {
    const fields = line.split(',');
    const [group, rawAge, ...values] = fields;
    if (!Object.hasOwn(groups, group) || !/^(?:0|[1-9]\d{0,2})$/.test(rawAge)
        || Number(rawAge) > 100 || values.length !== 6 || !values.every(v => DECIMAL.test(v))) {
      throw new Error('invalid_endpoint');
    }
    const age = Number(rawAge);
    if (groups[group].has(age)) throw new Error('duplicate_key');
    const [qx, lx, dx, Lx, Tx, ex] = values.map(Number);
    if (![qx, lx, dx, Lx, Tx, ex].every(Number.isFinite) || qx > 1 || lx <= 0 || dx > lx) {
      throw new Error('invalid_numeric_value');
    }
    groups[group].set(age, {group, age, qx, lx, dx, Lx, Tx, ex});
  }
  if (Object.values(groups).some(group => group.size !== 101)) throw new Error('missing_endpoint');
  return groups;
}

export async function verifyBytes(bytes, manifest) {
  const rawHash = await crypto.subtle.digest('SHA-256', bytes);
  const hash = [...new Uint8Array(rawHash)].map(x => x.toString(16).padStart(2, '0')).join('');
  if (manifest.extract_sha256 !== REQUIRED_HASH || hash !== REQUIRED_HASH) throw new Error('hash_mismatch');
  return new TextDecoder('utf-8', {fatal: true}).decode(bytes);
}

/** Rebuild l, d, T, and e from qₓ, Lₓ, and the 100,000 radix. Published l, d, T, and e are not inputs. */
export function construct(groupMap) {
  const rows = [...groupMap.values()].sort((a, b) => a.age - b.age);
  if (rows.length !== 101 || rows.some((row, index) => row.age !== index)) throw new Error('missing_endpoint');
  const survivors = [RADIX];
  const deaths = [];
  for (let age = 0; age < 100; age += 1) {
    const died = survivors[age] * rows[age].qx;
    deaths.push(died);
    survivors.push(survivors[age] - died);
  }
  deaths.push(survivors[100] * rows[100].qx);
  const personYears = new Array(101);
  personYears[100] = rows[100].Lx;
  for (let age = 99; age >= 0; age -= 1) personYears[age] = personYears[age + 1] + rows[age].Lx;
  return rows.map((row, age) => ({
    age,
    qx: row.qx,
    Lx: row.Lx,
    rebuilt: {
      lx: survivors[age],
      dx: deaths[age],
      Tx: personYears[age],
      ex: personYears[age] / survivors[age],
    },
    published: {lx: row.lx, dx: row.dx, Tx: row.Tx, ex: row.ex},
  }));
}

export function run(groups, group, metric, profile) {
  if (!Object.hasOwn(GROUPS, group) || !Object.hasOwn(COLUMNS, metric)) throw new Error('unsupported_endpoint');
  const definition = COLUMNS[metric];
  const tolerance = definition[profile];
  if (!Number.isFinite(tolerance)) throw new Error('invalid_tolerance_profile');
  const built = construct(groups[group]);
  const cells = built.map(row => {
    const actual = row.rebuilt[metric];
    const published = row.published[metric];
    const difference = actual - published;
    return {
      age: row.age,
      column: metric,
      qx: row.qx,
      Lx: row.Lx,
      rebuiltLx: row.rebuilt.lx,
      rebuiltTx: row.rebuilt.Tx,
      published,
      actual,
      difference,
      status: Math.abs(difference) <= tolerance ? 'match' : 'outside tolerance',
    };
  });
  const outside = cells.filter(cell => cell.status !== 'match');
  const birth = built[0];
  return {
    group,
    metric,
    profile,
    formula: definition.formula,
    unit: definition.unit,
    label: definition.label,
    tolerance,
    status: outside.length ? 'numeric_disagreement' : 'agree',
    comparisons: cells.length,
    outsideTolerance: outside.length,
    rmse: Math.sqrt(cells.reduce((sum, cell) => sum + cell.difference ** 2, 0) / cells.length),
    maxAbsoluteDifference: Math.max(...cells.map(cell => Math.abs(cell.difference))),
    rebuiltAtBirth: birth.rebuilt.ex,
    publishedAtBirth: birth.published.ex,
    printed: birth.rebuilt.ex.toFixed(1),
    cells,
  };
}

export function age100Gap(groups) {
  const female = groups.female.get(100).lx;
  const male = groups.male.get(100).lx;
  return {female, male, ratio: female / male};
}

export function halfCohort(groups) {
  const alive81 = groups.total.get(81).lx;
  const alive82 = groups.total.get(82).lx;
  return {alive81, alive82, aboveHalfAt81: alive81 > RADIX / 2, belowHalfAt82: alive82 < RADIX / 2};
}

export function headline(groups) {
  const gap = age100Gap(groups);
  const ratio = gap.ratio.toFixed(2);
  const half = halfCohort(groups);
  return {
    title: `A girl in the 2022 U.S. life table was ${ratio} times as likely as a boy to reach age 100.`,
    femaleLabel: formatPeople(gap.female),
    maleLabel: formatPeople(gap.male),
    ratio,
    exactRatio: gap.ratio,
    alive81Label: formatPeople(half.alive81),
    alive82Label: formatPeople(half.alive82),
    half,
  };
}

export function csv(report) {
  const keys = ['age', 'column', 'published', 'actual', 'difference', 'status'];
  return [keys.join(','), ...report.cells.map(cell => keys.map(key => cell[key]).join(','))].join('\n') + '\n';
}
