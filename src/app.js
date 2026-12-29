import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import Modal from 'react-modal';
import { ConvexAuthProvider } from '@convex-dev/auth/react';
import AppRouter from './routers/AppRouter';
import configureStore from './store/configureStore';
import { convex } from './convex/convex';
import 'normalize.css/normalize.css';
import './styles/styles.scss';
import 'react-dates/lib/css/_datepicker.css';
import SessionGate from './components/SessionGate';

const store = configureStore();
const app = document.getElementById('app');

Modal.setAppElement(app);

createRoot(app).render(
  <ConvexAuthProvider client={convex}>
    <Provider store={store}>
      <SessionGate>
        <AppRouter />
      </SessionGate>
    </Provider>
  </ConvexAuthProvider>
);
