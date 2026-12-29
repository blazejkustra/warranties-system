import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { parseArgs, promisify } from 'node:util';

const run = promisify(execFile);
const BATCH_SIZE = 150;
const FIELD_TYPES = {
  category: 'string',
  number: 'string',
  item: 'string',
  model: 'string',
  serialNumber: 'string',
  startDate: 'number',
  duration: 'number',
  invoice: 'string',
  other: 'string',
};
const FIELDS = Object.keys(FIELD_TYPES);
const USAGE =
  'Usage: node scripts/import-warranties.mjs <export.json> --deployment dev|prod [--verify-only] [--overwrite] [--prune]';

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    deployment: { type: 'string' },
    'verify-only': { type: 'boolean', default: false },
    overwrite: { type: 'boolean', default: false },
    prune: { type: 'boolean', default: false },
  },
});

const shortOwner = (owner) => `${owner.slice(0, 5)}…`;
const recordKey = (legacyOwner, legacyId) => `${legacyOwner}/${legacyId}`;

async function callConvex(name, args) {
  const cliArgs = ['convex', 'run', '--deployment', options.deployment, name, JSON.stringify(args)];
  try {
    const { stdout } = await run('npx', cliArgs, { maxBuffer: 64 * 1024 * 1024 });
    return JSON.parse(stdout);
  } catch (error) {
    throw new Error(`${name} failed (exit ${error.code}). See the Convex dashboard logs.`);
  }
}

function checkRecord(record) {
  const wrongField = FIELDS.find((field) => typeof record[field] !== FIELD_TYPES[field]);
  const extraField = Object.keys(record).find((field) => !FIELDS.includes(field));
  if (wrongField) throw new Error(`A record has a missing or invalid "${wrongField}"`);
  if (extraField) throw new Error(`A record has an unknown field "${extraField}"`);
}

async function readExport(path) {
  const { users } = JSON.parse(await readFile(path, 'utf8'));
  return Object.entries(users).map(([legacyOwner, { warranties = {} }]) => {
    const records = Object.entries(warranties).map(([legacyId, warranty]) => ({ legacyId, warranty }));
    records.forEach(({ warranty }) => checkRecord(warranty));
    return { legacyOwner, records };
  });
}

const chunks = (items) =>
  Array.from({ length: Math.ceil(items.length / BATCH_SIZE) }, (_, index) =>
    items.slice(index * BATCH_SIZE, (index + 1) * BATCH_SIZE),
  );

function addCounts(total, counts) {
  Object.entries(counts).forEach(([name, count]) => {
    total[name] = (total[name] ?? 0) + count;
  });
  return total;
}

async function importAccount({ legacyOwner, records }) {
  const total = {};
  for (const batch of chunks(records)) {
    const args = { legacyOwner, records: batch, overwrite: options.overwrite };
    addCounts(total, await callConvex('legacyImport:importBatch', args));
  }
  console.log(`${shortOwner(legacyOwner)} import:`, JSON.stringify(total));
}

function missingFromExport(accounts, state) {
  const exported = new Set(accounts.flatMap(({ legacyOwner, records }) =>
    records.map(({ legacyId }) => recordKey(legacyOwner, legacyId))));
  return state.imported.filter((row) => !exported.has(recordKey(row.legacyOwner, row.legacyId)));
}

async function prune(accounts) {
  const missing = missingFromExport(accounts, await callConvex('legacyImport:state', {}));
  const owners = [...new Set(missing.map((row) => row.legacyOwner))];
  for (const legacyOwner of owners) {
    const legacyIds = missing.filter((row) => row.legacyOwner === legacyOwner).map((row) => row.legacyId);
    const args = { legacyOwner, legacyIds, overwrite: options.overwrite };
    const { pruned } = await callConvex('legacyImport:pruneBatch', args);
    console.log(`${shortOwner(legacyOwner)} pruned:`, pruned);
  }
}

function verifyAccount({ legacyOwner, records }, stored, deleted) {
  const result = { exported: records.length, matching: 0, missing: 0, deletedInApp: 0, editedInApp: 0, differentFields: {} };
  records.forEach(({ legacyId, warranty }) => {
    const key = recordKey(legacyOwner, legacyId);
    const row = stored.get(key);
    if (!row) {
      result[deleted.has(key) ? 'deletedInApp' : 'missing'] += 1;
      return;
    }
    const different = FIELDS.filter((field) => row[field] !== warranty[field]);
    if (different.length === 0) result.matching += 1;
    else if (row.editedAt) result.editedInApp += 1;
    else different.forEach((field) => addCounts(result.differentFields, { [field]: 1 }));
  });
  console.log(`${shortOwner(legacyOwner)} verify:`, JSON.stringify(result));
  return result.missing === 0 && Object.keys(result.differentFields).length === 0;
}

async function verify(accounts) {
  const state = await callConvex('legacyImport:state', {});
  const stored = new Map(state.imported.map((row) => [recordKey(row.legacyOwner, row.legacyId), row]));
  const deleted = new Set(state.deleted.map((row) => recordKey(row.legacyOwner, row.legacyId)));
  const results = accounts.map((account) => verifyAccount(account, stored, deleted));
  const extra = missingFromExport(accounts, state).length;
  const duplicates = state.imported.length - stored.size;
  console.log('Total:', JSON.stringify({ imported: state.imported.length, createdInApp: state.createdInApp, extra, duplicates }));
  return results.every(Boolean) && extra === 0 && duplicates === 0;
}

async function main() {
  const [path] = positionals;
  if (!path || !['dev', 'prod'].includes(options.deployment)) throw new Error(USAGE);

  const allAccounts = await readExport(path);
  const { skippedOwners } = await callConvex('legacyImport:state', {});
  const isSkipped = ({ legacyOwner }) => skippedOwners.includes(legacyOwner);
  allAccounts.filter(isSkipped).forEach(({ legacyOwner, records }) => {
    console.log(`${shortOwner(legacyOwner)} skipped:`, records.length);
  });
  const accounts = allAccounts.filter((account) => !isSkipped(account));

  if (!options['verify-only']) {
    for (const account of accounts) await importAccount(account);
    if (options.prune) await prune(accounts);
  }
  if (!(await verify(accounts))) throw new Error('Verification failed: Convex does not match the export');
  console.log('Verified: every record matches the export, apart from the edits and deletions counted above');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
