import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import WarrantyForm from '../../components/WarrantyForm';

test('should require a sticker number', () => {
  const onSubmit = vi.fn();
  render(<WarrantyForm onSubmit={onSubmit} />);
  fireEvent.click(screen.getByText('Zapisz'));
  expect(screen.getByRole('alert').textContent).toBe('Wypełnij wymagane pola.');
  expect(onSubmit).not.toHaveBeenCalled();
});

test('should keep the entry and show an error when saving fails', async () => {
  render(<WarrantyForm onSubmit={() => Promise.reject(new Error('no'))} />);
  const number = screen.getByPlaceholderText('Numer Stickera');
  fireEvent.change(number, { target: { value: 'T-1' } });
  fireEvent.click(screen.getByText('Zapisz'));
  expect((await screen.findByRole('alert')).textContent).toContain('Nie udało się zapisać');
  expect(number.value).toBe('T-1');
});
