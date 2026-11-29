import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const updateUser = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ supabase: { auth: { updateUser } } }));
vi.mock('@/app/AuthProvider', () => ({ useAuth: () => ({ mode: 'cloud', session: { user: { id: 'u1' } }, loading: false }) }));
import ResetPasswordPage from '../ResetPasswordPage';

it('recovers from a rejected password update, then lets the user retry', async () => {
  const user = userEvent.setup();
  updateUser.mockRejectedValueOnce(new Error('network failure')).mockResolvedValueOnce({ error: null });
  render(<MemoryRouter initialEntries={['/reset-password']}><Routes>
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route path="/" element={<p>password updated</p>} />
  </Routes></MemoryRouter>);
  await user.type(screen.getByLabelText('新密碼'), 'a-long-password');
  await user.type(screen.getByLabelText('再輸入一次'), 'a-long-password');
  const button = screen.getByRole('button', { name: '更新密碼' });
  await user.click(button);
  expect(await screen.findByRole('alert')).toHaveTextContent('網路');
  expect(button).toBeEnabled();
  await user.click(button);
  expect(await screen.findByText('password updated')).toBeInTheDocument();
  expect(updateUser).toHaveBeenCalledWith({ password: 'a-long-password' });
});
