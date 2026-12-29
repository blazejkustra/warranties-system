import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Header } from '../../components/Header';

vi.mock('../../convex/convex', () => ({ convex: {}, authActions: {} }));

test('should call startLogout on button click', () => {
  const startLogout = vi.fn();
  render(<MemoryRouter><Header startLogout={startLogout} /></MemoryRouter>);
  expect(screen.getByRole('link').getAttribute('href')).toBe('/dashboard');
  fireEvent.click(screen.getByRole('button'));
  expect(startLogout).toHaveBeenCalled();
});
