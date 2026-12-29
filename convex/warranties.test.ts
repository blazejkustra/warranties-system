/// <reference types="vite/client" />
import { convexTest, type TestConvex } from 'convex-test';
import { describe, expect, test } from 'vitest';
import { api, internal } from './_generated/api';
import type { Id } from './_generated/dataModel';
import schema from './schema';

const modules = import.meta.glob('./**/*.ts');
const setup = () => convexTest(schema, modules);

const warranty = {
  category: 'sell' as const,
  number: 'T-1',
  item: 'Laptop',
  model: 'X1',
  serialNumber: 'SN-1',
  startDate: 1_700_000_000_000,
  duration: 12,
  invoice: '',
  other: '',
};

async function signedIn(t: TestConvex<typeof schema>, user: { email?: string; emailVerificationTime?: number } = {}) {
  const userId = await t.run((ctx) => ctx.db.insert('users', user));
  return t.withIdentity({ subject: `${userId}|session` });
}

const google = (email: string) => ({ email, emailVerificationTime: 1 });

const importOne = (t: TestConvex<typeof schema>, legacyOwner: string, legacyId: string) =>
  t.mutation(internal.legacyImport.importBatch, {
    legacyOwner,
    overwrite: false,
    records: [{ legacyId, warranty: { ...warranty, number: legacyId } }],
  });

const numbers = async (client: { query: TestConvex<typeof schema>['query'] }) =>
  (await client.query(api.warranties.list, {})).warranties.map((row) => row.number);

describe('access control', () => {
  test('signed-out calls fail', async () => {
    const t = setup();
    const owner = await signedIn(t);
    const id = await owner.mutation(api.warranties.create, warranty);
    await expect(t.query(api.warranties.list, {})).rejects.toThrow('signed_out');
    await expect(t.mutation(api.warranties.create, warranty)).rejects.toThrow('signed_out');
    await expect(t.mutation(api.warranties.update, { id, warranty })).rejects.toThrow('signed_out');
    await expect(t.mutation(api.warranties.remove, { id })).rejects.toThrow('signed_out');
  });

  test('a user cannot read, edit or delete the records of another user', async () => {
    const t = setup();
    const [owner, stranger] = [await signedIn(t), await signedIn(t)];
    const id = await owner.mutation(api.warranties.create, warranty);
    expect(await numbers(stranger)).toEqual([]);
    await expect(stranger.mutation(api.warranties.update, { id, warranty })).rejects.toThrow('not_found');
    await expect(stranger.mutation(api.warranties.remove, { id })).rejects.toThrow('not_found');
    expect(await numbers(owner)).toEqual(['T-1']);
  });

  test('imported records of an unlinked owner are out of reach', async () => {
    const t = setup();
    const stranger = await signedIn(t, google('stranger@example.com'));
    await importOne(t, 'old-a', 'a1');
    const id = await t.run(async (ctx) => (await ctx.db.query('warranties').first())!._id);
    expect(await numbers(stranger)).toEqual([]);
    await expect(stranger.mutation(api.warranties.update, { id, warranty })).rejects.toThrow('not_found');
    await expect(stranger.mutation(api.warranties.remove, { id })).rejects.toThrow('not_found');
  });
});

describe('records', () => {
  test('create, update and remove', async () => {
    const t = setup();
    const owner = await signedIn(t);
    const id = await owner.mutation(api.warranties.create, warranty);
    await owner.mutation(api.warranties.update, { id, warranty: { ...warranty, category: 'buy', other: ' x ' } });
    expect((await owner.query(api.warranties.list, {})).warranties).toEqual([
      { id, ...warranty, category: 'buy', other: ' x ' },
    ]);
    await owner.mutation(api.warranties.remove, { id });
    expect(await numbers(owner)).toEqual([]);
  });

  test('invalid arguments are rejected', async () => {
    const t = setup();
    const owner = await signedIn(t);
    const invalid = [{ duration: -1 }, { duration: 1.5 }, { startDate: NaN }, { category: 'gift' }, { number: 5 }];
    for (const fields of invalid) {
      await expect(owner.mutation(api.warranties.create, { ...warranty, ...fields } as typeof warranty)).rejects.toThrow();
    }
    expect(await numbers(owner)).toEqual([]);
  });
});

describe('email mapping', () => {
  const link = (t: TestConvex<typeof schema>, email: string, legacyOwners: string[]) =>
    t.mutation(internal.legacyOwners.setForEmail, { email, legacyOwners });

  async function twoOldAccounts() {
    const t = setup();
    await importOne(t, 'old-a', 'a1');
    await importOne(t, 'old-b', 'b1');
    await importOne(t, 'old-c', 'c1');
    await link(t, 'Boss@Example.com', ['old-a', 'old-b']);
    return t;
  }

  test('one email gets the records of several old accounts and can change them', async () => {
    const t = await twoOldAccounts();
    const boss = await signedIn(t, google('boss@example.com'));
    await boss.mutation(api.warranties.create, { ...warranty, number: 'new' });
    expect(await numbers(boss)).toEqual(['a1', 'b1', 'new']);
    const { warranties } = await boss.query(api.warranties.list, {});
    await boss.mutation(api.warranties.update, { id: warranties[1].id, warranty: { ...warranty, number: 'b1-edited' } });
    await boss.mutation(api.warranties.remove, { id: warranties[0].id });
    expect(await numbers(boss)).toEqual(['b1-edited', 'new']);
  });

  test('an unverified email gets nothing', async () => {
    const t = await twoOldAccounts();
    expect(await numbers(await signedIn(t, { email: 'boss@example.com' }))).toEqual([]);
  });

  test('changing the mapping moves access without touching the records', async () => {
    const t = await twoOldAccounts();
    const boss = await signedIn(t, google('boss@example.com'));
    const next = await signedIn(t, google('next@example.com'));
    await link(t, 'next@example.com', ['old-b']);
    await link(t, 'boss@example.com', []);
    expect(await numbers(boss)).toEqual([]);
    expect(await numbers(next)).toEqual(['b1']);
    const owners = await t.run(async (ctx) => (await ctx.db.query('warranties').collect()).map((row) => row.legacyOwner));
    expect(owners).toEqual(['old-a', 'old-b', 'old-c']);
  });

  test('a list above 3,000 records loads', async () => {
    const t = setup();
    for (let batch = 0; batch < 20; batch += 1) {
      const records = Array.from({ length: 160 }, (_, index) => ({ legacyId: `${batch}-${index}`, warranty }));
      await t.mutation(internal.legacyImport.importBatch, { legacyOwner: 'old-a', overwrite: false, records });
    }
    await link(t, 'boss@example.com', ['old-a']);
    expect(await numbers(await signedIn(t, google('boss@example.com')))).toHaveLength(3200);
  });
});

describe('import', () => {
  const run = (t: TestConvex<typeof schema>, fields: Partial<typeof warranty>, overwrite = false) =>
    t.mutation(internal.legacyImport.importBatch, {
      legacyOwner: 'old-a',
      overwrite,
      records: [{ legacyId: 'a1', warranty: { ...warranty, ...fields } }],
    });

  async function importedOnce() {
    const t = setup();
    await run(t, {});
    await t.mutation(internal.legacyOwners.setForEmail, { email: 'boss@example.com', legacyOwners: ['old-a'] });
    const boss = await signedIn(t, google('boss@example.com'));
    const id = (await boss.query(api.warranties.list, {})).warranties[0].id as Id<'warranties'>;
    return { t, boss, id };
  }

  test('keeps odd values exactly', async () => {
    const t = setup();
    const odd = { ...warranty, startDate: 0, duration: 0, item: '', number: ' 1\t', other: 'ąż\n' };
    await run(t, odd);
    expect(await t.run((ctx) => ctx.db.query('warranties').first())).toMatchObject({ ...odd, legacyOwner: 'old-a', legacyId: 'a1' });
  });

  test('running again changes nothing, a newer export updates in place', async () => {
    const { t, boss, id } = await importedOnce();
    expect(await run(t, {})).toMatchObject({ unchanged: 1, inserted: 0 });
    expect(await run(t, { number: 'T-2' })).toMatchObject({ updated: 1, inserted: 0 });
    expect((await boss.query(api.warranties.list, {})).warranties).toEqual([{ id, ...warranty, number: 'T-2' }]);
  });

  test('keeps edits and deletions made in the app unless told to overwrite', async () => {
    const { t, boss, id } = await importedOnce();
    await boss.mutation(api.warranties.update, { id, warranty: { ...warranty, number: 'edited' } });
    expect(await run(t, { number: 'T-2' })).toMatchObject({ keptEdit: 1 });
    expect(await numbers(boss)).toEqual(['edited']);
    expect(await run(t, { number: 'T-2' }, true)).toMatchObject({ updated: 1 });
    expect(await numbers(boss)).toEqual(['T-2']);

    await boss.mutation(api.warranties.remove, { id });
    expect(await run(t, {})).toMatchObject({ keptDeleted: 1 });
    expect(await numbers(boss)).toEqual([]);
    expect(await run(t, {}, true)).toMatchObject({ inserted: 1 });
    expect(await numbers(boss)).toEqual(['T-1']);
  });

  test('pruning removes untouched records and keeps edited ones', async () => {
    const { t, boss, id } = await importedOnce();
    await importOne(t, 'old-a', 'a2');
    await boss.mutation(api.warranties.update, { id, warranty });
    const args = { legacyOwner: 'old-a', legacyIds: ['a1', 'a2'] };
    expect(await t.mutation(internal.legacyImport.pruneBatch, { ...args, overwrite: false })).toEqual({ pruned: 1 });
    expect(await t.mutation(internal.legacyImport.pruneBatch, { ...args, overwrite: true })).toEqual({ pruned: 1 });
  });

  test('a skipped owner cannot be imported', async () => {
    const t = setup();
    await t.mutation(internal.legacyImport.setSkippedOwners, { legacyOwners: ['old-a'] });
    await expect(run(t, {})).rejects.toThrow('skipped_owner');
  });
});
