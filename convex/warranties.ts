import { ConvexError, v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { mutation, query } from './_generated/server';
import { requireOwnWarranty, requireUser, warrantiesOfUser } from './lib/access';
import { warrantyFields } from './schema';

function toClient({ _id, category, number, item, model, serialNumber, startDate, duration, invoice, other }: Doc<'warranties'>) {
  return { id: _id, category, number, item, model, serialNumber, startDate, duration, invoice, other };
}

function checkNumbers({ startDate, duration }: { startDate: number; duration: number }) {
  if (!Number.isSafeInteger(startDate) || !Number.isSafeInteger(duration) || duration < 0) {
    throw new ConvexError({ code: 'invalid_number' });
  }
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return { uid: user._id, warranties: (await warrantiesOfUser(ctx, user)).map(toClient) };
  },
});

export const create = mutation({
  args: warrantyFields,
  handler: async (ctx, warranty): Promise<Id<'warranties'>> => {
    const user = await requireUser(ctx);
    checkNumbers(warranty);
    return await ctx.db.insert('warranties', { ...warranty, userId: user._id });
  },
});

export const update = mutation({
  args: { id: v.id('warranties'), warranty: v.object(warrantyFields) },
  handler: async (ctx, { id, warranty }) => {
    await requireOwnWarranty(ctx, id);
    checkNumbers(warranty);
    await ctx.db.patch(id, { ...warranty, editedAt: Date.now() });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id('warranties') },
  handler: async (ctx, { id }) => {
    const { legacyOwner, legacyId } = await requireOwnWarranty(ctx, id);
    if (legacyOwner && legacyId) await ctx.db.insert('deletedImports', { legacyOwner, legacyId });
    await ctx.db.delete(id);
    return null;
  },
});
