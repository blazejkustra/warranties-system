import { getAuthUserId } from '@convex-dev/auth/server';
import { ConvexError } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { QueryCtx } from '../_generated/server';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function requireUser(ctx: QueryCtx): Promise<Doc<'users'>> {
  const userId = await getAuthUserId(ctx);
  const user = userId && (await ctx.db.get(userId));
  if (!user) throw new ConvexError({ code: 'signed_out' });
  return user;
}

export async function legacyOwnersOfEmail(ctx: QueryCtx, email: string): Promise<string[]> {
  const links = await ctx.db
    .query('legacyOwners')
    .withIndex('by_email', (q) => q.eq('email', normalizeEmail(email)))
    .collect();
  return links.map((link) => link.legacyOwner);
}

async function legacyOwnersOfUser(ctx: QueryCtx, user: Doc<'users'>): Promise<string[]> {
  if (!user.email || !user.emailVerificationTime) return [];
  return await legacyOwnersOfEmail(ctx, user.email);
}

export async function warrantiesOfLegacyOwners(ctx: QueryCtx, owners: string[]): Promise<Doc<'warranties'>[]> {
  const lists = await Promise.all(
    owners.map((owner) =>
      ctx.db
        .query('warranties')
        .withIndex('by_legacyOwner_and_legacyId', (q) => q.eq('legacyOwner', owner))
        .collect(),
    ),
  );
  return lists.flat();
}

export async function warrantiesOfUser(ctx: QueryCtx, user: Doc<'users'>): Promise<Doc<'warranties'>[]> {
  const imported = await warrantiesOfLegacyOwners(ctx, await legacyOwnersOfUser(ctx, user));
  const created = await ctx.db
    .query('warranties')
    .withIndex('by_userId', (q) => q.eq('userId', user._id))
    .collect();
  return [...imported, ...created];
}

export async function requireOwnWarranty(ctx: QueryCtx, id: Id<'warranties'>): Promise<Doc<'warranties'>> {
  const user = await requireUser(ctx);
  const warranty = await ctx.db.get(id);
  if (warranty && (await isOwner(ctx, user, warranty))) return warranty;
  throw new ConvexError({ code: 'not_found' });
}

async function isOwner(ctx: QueryCtx, user: Doc<'users'>, warranty: Doc<'warranties'>): Promise<boolean> {
  if (warranty.userId) return warranty.userId === user._id;
  if (!warranty.legacyOwner) return false;
  return (await legacyOwnersOfUser(ctx, user)).includes(warranty.legacyOwner);
}
