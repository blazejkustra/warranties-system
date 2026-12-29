import { ConvexCredentials } from '@convex-dev/auth/providers/ConvexCredentials';
import { createAccount } from '@convex-dev/auth/server';

// Convex sets CONVEX_SITE_URL itself, so no environment variable can turn the test login on elsewhere.
const DEV_DEPLOYMENT = 'https://enduring-oyster-935.eu-west-1.convex.site';

export function testLoginSecret(): string | null {
  if (process.env.CONVEX_SITE_URL !== DEV_DEPLOYMENT) return null;
  return process.env.TEST_LOGIN_SECRET || null;
}

export const TestLogin = ConvexCredentials({
  id: 'test',
  authorize: async ({ secret, name }, ctx) => {
    const expected = testLoginSecret();
    if (!expected || secret !== expected || typeof name !== 'string') return null;
    const { user } = await createAccount(ctx, {
      provider: 'test',
      account: { id: name },
      profile: { name },
    });
    return { userId: user._id };
  },
});
