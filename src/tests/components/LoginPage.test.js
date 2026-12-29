import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { LoginPage } from '../../components/LoginPage';

vi.mock('../../convex/convex', () => ({ convex: {}, authActions: {} }));

test('should call startLogin on button click', () => {
  const startLogin = vi.fn().mockResolvedValue();
  render(<LoginPage startLogin={startLogin} />);
  fireEvent.click(screen.getByRole('button'));
  expect(startLogin).toHaveBeenCalled();
});

test('should show an error when login fails', async () => {
  render(<LoginPage startLogin={() => Promise.reject(new Error('no'))} />);
  fireEvent.click(screen.getByRole('button'));
  expect((await screen.findByRole('alert')).textContent).toContain('Nie udało się zalogować');
});
