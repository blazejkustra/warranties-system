import { convexAuth } from '@convex-dev/auth/server';
import { GoogleSignIn } from './lib/google';
import { checkedRedirect } from './lib/redirects';
import { TestLogin, testLoginSecret } from './lib/testLogin';

const providers = [
  ...(process.env.AUTH_GOOGLE_ID ? [GoogleSignIn] : []),
  ...(testLoginSecret() ? [TestLogin] : []),
];

export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers,
  callbacks: {
    redirect: async ({ redirectTo }) => checkedRedirect(redirectTo),
  },
});
