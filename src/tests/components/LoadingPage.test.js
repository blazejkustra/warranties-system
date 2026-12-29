import React from 'react';
import { render, screen } from '@testing-library/react';
import LoadingPage from '../../components/LoadingPage';

test('should correctly render LoadingPage', () => {
  render(<LoadingPage />);
  expect(screen.getByRole('img').getAttribute('src')).toBe('/images/loader.gif');
});
