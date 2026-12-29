import { authActions } from '../convex/convex';

export const login = (uid) => ({
  type: 'LOGIN',
  uid
});

export const startLogin = () => {
  return () => {
    return authActions.signIn('google', { redirectTo: `${window.location.origin}/` });
  };
};

export const logout = () => ({
  type: 'LOGOUT'
});

export const startLogout = () => {
  return () => {
    return authActions.signOut();
  };
};
