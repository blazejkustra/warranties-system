import { v } from 'convex/values';
import { internalMutation, internalQuery } from './_generated/server';
import { legacyOwnersOfEmail, normalizeEmail, warrantiesOfLegacyOwners } from './lib/access';

export const setForEmail = internalMutation({
  args: { email: v.string(), legacyOwners: v.array(v.string()) },
  handler: async (ctx, args) => {
    const email = normalizeEmail(args.email);
    const current = await ctx.db
      .query('legacyOwners')
      .withIndex('by_email', (q) => q.eq('email', email))
      .collect();
    await Promise.all(current.map((link) => ctx.db.delete(link._id)));
    const legacyOwners = [...new Set(args.legacyOwners)];
    await Promise.all(legacyOwners.map((legacyOwner) => ctx.db.insert('legacyOwners', { email, legacyOwner })));
    return { removed: current.length, added: legacyOwners.length };
  },
});

export const countForEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => {
    const owners = await legacyOwnersOfEmail(ctx, email);
    return { legacyOwners: owners.length, warranties: (await warrantiesOfLegacyOwners(ctx, owners)).length };
  },
});
