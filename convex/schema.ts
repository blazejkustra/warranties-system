import { authTables } from '@convex-dev/auth/server';
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export const warrantyFields = {
  category: v.union(v.literal('buy'), v.literal('sell')),
  number: v.string(),
  item: v.string(),
  model: v.string(),
  serialNumber: v.string(),
  startDate: v.number(),
  duration: v.number(),
  invoice: v.string(),
  other: v.string(),
};

export default defineSchema({
  ...authTables,

  // Created in the app: `userId` is set. Imported from Firebase: `legacyOwner` and `legacyId` are set.
  warranties: defineTable({
    ...warrantyFields,
    userId: v.optional(v.id('users')),
    legacyOwner: v.optional(v.string()),
    legacyId: v.optional(v.string()),
    editedAt: v.optional(v.number()),
  })
    .index('by_userId', ['userId'])
    .index('by_legacyOwner_and_legacyId', ['legacyOwner', 'legacyId']),

  // Which verified Google email may use the records of which Firebase account.
  legacyOwners: defineTable({
    email: v.string(),
    legacyOwner: v.string(),
  }).index('by_email', ['email']),

  skippedLegacyOwners: defineTable({
    legacyOwner: v.string(),
  }).index('by_legacyOwner', ['legacyOwner']),

  // Imported records deleted in the app, so a later import does not bring them back.
  deletedImports: defineTable({
    legacyOwner: v.string(),
    legacyId: v.string(),
  }).index('by_legacyOwner_and_legacyId', ['legacyOwner', 'legacyId']),
});
