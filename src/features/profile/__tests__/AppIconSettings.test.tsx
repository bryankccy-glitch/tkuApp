import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AppIconSettings } from '../AppIconSettings';
import { APP_ICON_KEY } from '@/lib/appIcon';

describe('AppIconSettings', () => {
  beforeEach(() => { localStorage.clear(); });

  it('offers six labelled choices and explains reinstalling', async () => {
    const user = userEvent.setup();
    render(<AppIconSettings />);
    expect(screen.getByRole('radiogroup', { name: '桌面圖示' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(6);
    expect(screen.getByRole('radio', { name: '赤焰' })).toBeChecked();
    await user.click(screen.getByRole('radio', { name: '純白' }));
    expect(localStorage.getItem(APP_ICON_KEY)).toBe('white');
    expect(screen.getByRole('radio', { name: '純白' })).toBeChecked();
    expect(screen.getByText(/請先刪除原本的圖示/)).toBeInTheDocument();
    expect(screen.getByText(/Safari/)).toBeInTheDocument();
  });

  it('restores a saved choice and permits keyboard selection', async () => {
    localStorage.setItem(APP_ICON_KEY, 'obsidian');
    const user = userEvent.setup();
    render(<AppIconSettings />);
    const radio = screen.getByRole('radio', { name: '曜石' });
    expect(radio).toBeChecked();
    const black = screen.getByRole('radio', { name: '純黑' });
    black.focus();
    await user.keyboard(' ');
    expect(screen.getByRole('radio', { name: '純黑' })).toBeChecked();
    expect(localStorage.getItem(APP_ICON_KEY)).toBe('black');
  });
});
