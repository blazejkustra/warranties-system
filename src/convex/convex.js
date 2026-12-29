import { ConvexReactClient } from 'convex/react';

export const convex = new ConvexReactClient(process.env.CONVEX_URL);

// Convex Auth exposes signIn and signOut only through a React hook. SessionGate fills them in on mount.
export const authActions = { signIn: null, signOut: null };
