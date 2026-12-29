import React from 'react';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import DashboardPage from '../../components/DashboardPage';
import configureStore from '../../store/configureStore';
import { setWarranties } from '../../actions/warranty';
import warranties from '../fixtures/warranties';

vi.mock('../../convex/convex', () => ({ convex: {}, authActions: {} }));

const renderDashboard = (items) => {
  const store = configureStore();
  store.dispatch(setWarranties(items));
  return render(
    <Provider store={store}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </Provider>
  );
};

test('should list warranties, newest first', () => {
  renderDashboard(warranties);
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows.map((row) => row.children[3].textContent)).toEqual(['PC', 'Laptop']);
});

test('should render the empty state as a table row', () => {
  const { container } = renderDashboard([]);
  expect(container.querySelector('tbody > tr > td').textContent).toBe('Brak gwarancji');
});
