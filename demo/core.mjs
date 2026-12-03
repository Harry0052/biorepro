export const REQUIRED_HASH = '76fa513d898b3ec53ff4a2687b49abb7183568db356b9729a68f64b148a350c4';
const HEADER = 'group,age,qx,lx,dx,Lx,Tx,ex';
export const GROUPS = {total: 'Total population', male: 'Male', female: 'Female'};
export const CONTRACT = {
  ex: {column: 'ex', label: 'Remaining life expectancy', formula: 'Tx / lx', unit: 'years',
    tolerance: {workbook: 1e-5, strict: 1e-6}},
  qx: {column: 'qx', label: 'Life-table probability', formula: 'dx / lx', unit: 'proportion',
    tolerance: {workbook: 1e-7, strict: 1e-9}},
};
const DECIMAL = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;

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
    const [qx,lx,dx,Lx,Tx,ex] = values.map(Number);
    if (![qx,lx,dx,Lx,Tx,ex].every(Number.isFinite) || qx > 1 || lx <= 0 || dx > lx) {
      throw new Error('invalid_numeric_value');
    }
    groups[group].set(age, {group,age,qx,lx,dx,Lx,Tx,ex});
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

export function run(groups, group, metric, profile) {
  if (!Object.hasOwn(GROUPS, group) || !Object.hasOwn(CONTRACT, metric)) {
    throw new Error('unsupported_endpoint');
  }
  const definition = CONTRACT[metric];
  const tolerance = definition.tolerance[profile];
  if (!Number.isFinite(tolerance)) throw new Error('invalid_tolerance_profile');
  const cells = [...groups[group].values()].sort((a, b) => a.age - b.age).map(row => {
    const numerator = metric === 'ex' ? row.Tx : row.dx;
    const actual = numerator / row.lx;
    const published = row[metric], difference = actual - published;
    return {age: row.age, column: metric, numerator, denominator: row.lx, published,
      actual, difference, status: Math.abs(difference) <= tolerance ? 'match' : 'outside tolerance'};
  });
  const count = cells.filter(cell => cell.status !== 'match').length;
  return {group, metric, profile, formula: definition.formula, unit: definition.unit, tolerance,
    status: count ? 'numeric_disagreement' : 'agree', comparisons: cells.length,
    outsideTolerance: count,
    rmse: Math.sqrt(cells.reduce((sum,c) => sum + c.difference ** 2,0) / cells.length),
    maxAbsoluteDifference: Math.max(...cells.map(c => Math.abs(c.difference))), cells};
}

export function csv(report) {
  const keys = ['age','column','numerator','denominator','published','actual','difference','status'];
  return [keys.join(','), ...report.cells.map(cell => keys.map(k => cell[k]).join(','))].join('\n') + '\n';
}
