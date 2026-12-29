import React, { useEffect, useState } from 'react';
import { useConvexAuth } from 'convex/react';
import { useAuthActions } from '@convex-dev/auth/react';
import { useDispatch } from 'react-redux';
import { logout } from '../actions/auth';
import { startSetWarranties } from '../actions/warranty';
import { authActions } from '../convex/convex';
import { history } from '../routers/AppRouter';
import LoadingPage from './LoadingPage';

const SessionGate = ({ children }) => {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const { signIn, signOut } = useAuthActions();
  const dispatch = useDispatch();
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    Object.assign(authActions, { signIn, signOut });
  }, [signIn, signOut]);

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      dispatch(startSetWarranties()).then(() => setStatus('ready'), () => setStatus('failed'));
      return;
    }
    dispatch(logout());
    if (history.location.pathname !== '/') history.push('/');
    setStatus('ready');
  }, [isLoading, isAuthenticated, dispatch]);

  if (status === 'loading') return <LoadingPage />;
  if (status === 'failed') {
    return <p className="content-container" role="alert">Nie udało się wczytać gwarancji. Odśwież stronę.</p>;
  }
  return children;
};

export default SessionGate;
