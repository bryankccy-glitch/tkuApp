import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { db, toast, remove } = vi.hoisted(() => {
  const inserted: { user_id: string; token_hash: string }[] = [];
  const remove = vi.fn(async () => ({ error: null as { message: string } | null }));
  const toast = vi.fn();
  const chain = {
    select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: null, error: null }),
    delete: () => ({ eq: remove }),
    insert: async (row: { user_id: string; token_hash: string }) => { inserted.push(row); return { error: null }; },
  };
  return { db: { inserted, from: vi.fn(() => chain) }, toast, remove };
});
vi.mock('@/lib/supabase', () => ({ supabase: { from: db.from }, isCloudConfigured: true }));
vi.mock('@/app/AuthProvider', () => ({ useAuth: () => ({ mode: 'cloud', session: { user: { id: 'u1' } } }) }));
vi.mock('@/components/ui/Toast', () => ({ useToast: () => toast }));

import { WidgetSettings, sha256Hex } from '../WidgetSettings';
import { buildWidgetScript } from '../widgetScript';

describe('WidgetSettings', () => {
  beforeEach(() => {
    db.inserted.length = 0;
    toast.mockClear();
    remove.mockReset().mockResolvedValue({ error: null });
  });
  it('creates a token, stores only its hash, and offers the script to copy', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async (_text: string) => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<WidgetSettings />);
    await user.click(await screen.findByRole('button', { name: '產生小工具' }));
    await user.click(await screen.findByRole('button', { name: '複製小工具程式' }));
    const script = writeText.mock.calls[0]![0];
    const token = script.match(/const TOKEN = "([^"]+)"/)![1]!;
    expect(token).toMatch(/^[A-Za-z0-9_-]{40,}$/);
    expect(db.inserted).toEqual([{ user_id: 'u1', token_hash: await sha256Hex(token) }]);
    expect(db.inserted[0]!.token_hash).not.toContain(token);
  });

  it('does not insert a replacement when deleting the old token fails', async () => {
    const user = userEvent.setup();
    remove.mockResolvedValueOnce({ error: { message: 'delete failed' } });
    render(<WidgetSettings />);
    const create = await screen.findByRole('button', { name: '產生小工具' });
    await waitFor(() => expect(create).toBeEnabled());
    await user.click(create);
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ tone: 'error' })));
    expect(db.inserted).toEqual([]);
    expect(create).toBeEnabled();
  });

  it('recovers from a rejected revoke request and lets the user retry', async () => {
    const user = userEvent.setup();
    render(<WidgetSettings />);
    const create = await screen.findByRole('button', { name: '產生小工具' });
    await waitFor(() => expect(create).toBeEnabled());
    await user.click(create);
    const revoke = await screen.findByRole('button', { name: '停用小工具' });
    remove.mockRejectedValueOnce(new Error('network unavailable'));
    await user.click(revoke);
    await waitFor(() => expect(toast).toHaveBeenCalledWith(expect.objectContaining({ tone: 'error' })));
    expect(revoke).toBeEnabled();
    expect(screen.getByRole('button', { name: '複製小工具程式' })).toBeInTheDocument();
    await user.click(revoke);
    expect(await screen.findByRole('button', { name: '產生小工具' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: '複製小工具程式' })).not.toBeInTheDocument();
  });

  it('builds a script pointing at this site', () => {
    const s = buildWidgetScript('tok', 'https://tku-app.vercel.app');
    expect(s).toContain('const ORIGIN = "https://tku-app.vercel.app"');
    expect(s).toContain('ORIGIN + "/api/widget"');
  });
});
