import { ConvexError, v } from 'convex/values';
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from './_generated/server';
import { warrantyFields } from './schema';

const FIELDS = Object.keys(warrantyFields) as (keyof typeof warrantyFields)[];
const importedRecord = v.object({ legacyId: v.string(), warranty: v.object(warrantyFields) });

type LegacyKey = { legacyOwner: string; legacyId: string };

const findImported = (ctx: QueryCtx, { legacyOwner, legacyId }: LegacyKey) =>
  ctx.db
    .query('warranties')
    .withIndex('by_legacyOwner_and_legacyId', (q) => q.eq('legacyOwner', legacyOwner).eq('legacyId', legacyId))
    .unique();

const findDeleted = (ctx: QueryCtx, { legacyOwner, legacyId }: LegacyKey) =>
  ctx.db
    .query('deletedImports')
    .withIndex('by_legacyOwner_and_legacyId', (q) => q.eq('legacyOwner', legacyOwner).eq('legacyId', legacyId))
    .first();

const findSkipped = (ctx: QueryCtx, legacyOwner: string) =>
  ctx.db
    .query('skippedLegacyOwners')
    .withIndex('by_legacyOwner', (q) => q.eq('legacyOwner', legacyOwner))
    .first();

async function importRecord(
  ctx: MutationCtx,
  key: LegacyKey,
  warranty: typeof importedRecord.type.warranty,
  overwrite: boolean,
) {
  const existing = await findImported(ctx, key);
  if (existing) {
    if (existing.editedAt && !overwrite) return 'keptEdit';
    if (!existing.editedAt && FIELDS.every((field) => existing[field] === warranty[field])) return 'unchanged';
    await ctx.db.patch(existing._id, { ...warranty, editedAt: undefined });
    return 'updated';
  }
  const deleted = await findDeleted(ctx, key);
  if (deleted && !overwrite) return 'keptDeleted';
  if (deleted) await ctx.db.delete(deleted._id);
  await ctx.db.insert('warranties', { ...warranty, ...key });
  return 'inserted';
}

export const importBatch = internalMutation({
  args: { legacyOwner: v.string(), records: v.array(importedRecord), overwrite: v.boolean() },
  handler: async (ctx, { legacyOwner, records, overwrite }) => {
    if (await findSkipped(ctx, legacyOwner)) throw new ConvexError({ code: 'skipped_owner' });
    const counts = { inserted: 0, updated: 0, unchanged: 0, keptEdit: 0, keptDeleted: 0 };
    for (const { legacyId, warranty } of records) {
      counts[await importRecord(ctx, { legacyOwner, legacyId }, warranty, overwrite)] += 1;
    }
    return counts;
  },
});

export const pruneBatch = internalMutation({
  args: { legacyOwner: v.string(), legacyIds: v.array(v.string()), overwrite: v.boolean() },
  handler: async (ctx, { legacyOwner, legacyIds, overwrite }) => {
    let pruned = 0;
    for (const legacyId of legacyIds) {
      const existing = await findImported(ctx, { legacyOwner, legacyId });
      if (!existing || (existing.editedAt && !overwrite)) continue;
      await ctx.db.delete(existing._id);
      pruned += 1;
    }
    return { pruned };
  },
});

export const setSkippedOwners = internalMutation({
  args: { legacyOwners: v.array(v.string()) },
  handler: async (ctx, { legacyOwners }) => {
    const current = await ctx.db.query('skippedLegacyOwners').collect();
    await Promise.all(current.map((row) => ctx.db.delete(row._id)));
    await Promise.all(legacyOwners.map((legacyOwner) => ctx.db.insert('skippedLegacyOwners', { legacyOwner })));
    return { skipped: legacyOwners.length };
  },
});

export const state = internalQuery({
  args: {},
  handler: async (ctx) => {
    const skipped = await ctx.db.query('skippedLegacyOwners').collect();
    const deleted = await ctx.db.query('deletedImports').collect();
    const warranties = await ctx.db.query('warranties').collect();
    return {
      skippedOwners: skipped.map((row) => row.legacyOwner),
      deleted: deleted.map(({ legacyOwner, legacyId }) => ({ legacyOwner, legacyId })),
      createdInApp: warranties.filter((row) => !row.legacyOwner).length,
      imported: warranties.filter((row) => row.legacyOwner),
    };
  },
});
