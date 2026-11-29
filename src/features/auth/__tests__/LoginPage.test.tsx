import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// A configured-but-fake Supabase client: the login page only exists when cloud sign-in is available.
const auth = vi.hoisted(() => ({
  getSession: vi.fn(async () => ({ data: { session: null } })),
  onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: () => {} } } })),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
}));
const insertFeedback = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ supabase: { auth, from: () => ({
  insert: insertFeedback, select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
}) }, isCloudConfigured: true }));

import { AuthProvider, useAuth } from '@/app/AuthProvider';
import LoginPage from '../LoginPage';
import ProfilePage from '@/features/profile/ProfilePage';
import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ThemeProvider } from '@/app/ThemeProvider';
import { SemesterProvider } from '@/app/SemesterProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { LocalRepository } from '@/lib/data/local';
import { memoryStorage } from '@/test/memoryStorage';
import * as SupabaseRepoModule from '@/lib/data/supabaseRepo';

/** Mirrors the app's RequireAuth: protected pages bounce to /login once there is no repository. */
function Guard({ children }: { children: ReactNode }) {
  const { loading, repo } = useAuth();
  if (loading) return null;
  if (!repo) return <Navigate to="/login" replace />;
  return <SemesterProvider>{children}</SemesterProvider>;
}

function renderProfile(repo = new LocalRepository(memoryStorage())) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <ThemeProvider>
      <QueryClientProvider client={qc}>
        <AuthProvider localRepository={repo}>
          <ToastProvider>
            <MemoryRouter initialEntries={['/me']}>
              <Routes>
                <Route path="/login" element={<p>login page</p>} />
                <Route path="/me" element={<Guard><ProfilePage /></Guard>} />
              </Routes>
            </MemoryRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>,
  );
}

function Home() {
  const { mode, isGuest } = useAuth();
  return <p>home {mode} {isGuest ? 'guest' : ''}</p>;
}

function renderLogin() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<Home />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('validates input before calling Supabase', async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.type(await screen.findByLabelText('Email'), 'not-an-email');
    await user.click(screen.getByRole('button', { name: '登入' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('請輸入有效的 Email');
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('maps bad credentials to a friendly message', async () => {
    auth.signInWithPassword.mockResolvedValueOnce({ data: { session: null }, error: { message: 'Invalid login credentials' } });
    const user = userEvent.setup();
    renderLogin();
    await user.type(await screen.findByLabelText('Email'), 'student@example.com');
    await user.type(screen.getByLabelText('密碼'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: '登入' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email 或密碼不正確');
    expect(auth.signInWithPassword).toHaveBeenCalledWith({ email: 'student@example.com', password: 'wrong-password' });
  });

  it('sends the nickname as display_name on sign-up and asks to verify email', async () => {
    auth.signUp.mockResolvedValueOnce({ data: { session: null }, error: null });
    const user = userEvent.setup();
    renderLogin();
    await user.click(await screen.findByRole('tab', { name: '註冊' }));
    await user.type(screen.getByLabelText(/暱稱/), '小淡');
    await user.type(screen.getByLabelText('Email'), 'new@example.com');
    await user.type(screen.getByLabelText('密碼'), 'a-long-password');
    await user.click(screen.getByRole('button', { name: '建立帳號' }));
    expect(await screen.findByRole('status')).toHaveTextContent('已寄出驗證信');
    expect(auth.signUp).toHaveBeenCalledWith(expect.objectContaining({
      email: 'new@example.com',
      options: expect.objectContaining({ data: { display_name: '小淡' } }),
    }));
  });

  it.each(['in', 'up', 'forgot'] as const)('recovers from rejected %s requests without staying busy', async (tab) => {
    const user = userEvent.setup();
    renderLogin();
    await screen.findByLabelText('Email');
    if (tab === 'up') await user.click(screen.getByRole('tab', { name: '註冊' }));
    if (tab === 'forgot') await user.click(screen.getByRole('button', { name: '忘記密碼？' }));
    await user.type(screen.getByLabelText('Email'), 'student@example.com');
    if (tab !== 'forgot') await user.type(screen.getByLabelText('密碼'), 'a-long-password');
    const fn = tab === 'in' ? auth.signInWithPassword : tab === 'up' ? auth.signUp : auth.resetPasswordForEmail;
    fn.mockRejectedValueOnce(new Error('network failure'));
    const button = screen.getByRole('button', { name: tab === 'in' ? '登入' : tab === 'up' ? '建立帳號' : '寄送重設連結' });
    await user.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('網路');
    expect(button).toBeEnabled();
  });

  it('reports an export failure without claiming success', async () => {
    localStorage.setItem('tku.guest', '1');
    const repo = new LocalRepository(memoryStorage());
    vi.spyOn(repo, 'exportAll').mockRejectedValueOnce(new Error('export failed'));
    const user = userEvent.setup();
    renderProfile(repo);
    await user.click(await screen.findByRole('button', { name: /匯出我的資料/ }));
    expect(await screen.findByText('export failed')).toBeInTheDocument();
  });

  it('preserves feedback and reports rejected submissions', async () => {
    const session = { user: { id: 'u1', email: 'student@example.com' } };
    auth.getSession.mockResolvedValueOnce({ data: { session } } as never);
    vi.spyOn(SupabaseRepoModule, 'SupabaseRepository').mockImplementation(() => new LocalRepository(memoryStorage()) as never);
    insertFeedback.mockRejectedValueOnce(new Error('network failure'));
    const user = userEvent.setup();
    renderProfile();
    const field = await screen.findByLabelText('回饋內容');
    await user.type(field, '保留這段回饋');
    await user.click(screen.getByRole('button', { name: '送出回饋' }));
    expect(await screen.findByText('送出失敗，請稍後再試')).toBeInTheDocument();
    expect(field).toHaveValue('保留這段回饋');
  });

  it('keeps the account page and reports a failed sign-out', async () => {
    const session = { user: { id: 'u1', email: 'student@example.com' } };
    auth.getSession.mockResolvedValueOnce({ data: { session } } as never);
    const signOut = vi.fn(async () => ({ error: new Error('sign out failed') }));
    Object.assign(auth, { signOut });
    vi.spyOn(SupabaseRepoModule, 'SupabaseRepository').mockImplementation(() => new LocalRepository(memoryStorage()) as never);
    const user = userEvent.setup();
    renderProfile();
    await user.click(await screen.findByRole('button', { name: '登出' }));
    expect(await screen.findByText('sign out failed')).toBeInTheDocument();
    expect(screen.queryByText('login page')).not.toBeInTheDocument();
    expect(screen.queryByText('已登出')).not.toBeInTheDocument();
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    renderLogin();
    const pw = await screen.findByLabelText('密碼');
    expect(pw).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: '顯示密碼' }));
    expect(pw).toHaveAttribute('type', 'text');
  });

  it('continues as a guest with on-device data and remembers the choice', async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(await screen.findByRole('button', { name: '先不登入，直接使用' }));
    expect(await screen.findByText(/home local guest/)).toBeInTheDocument();
    expect(localStorage.getItem('tku.guest')).toBe('1');
  });

  it('guest sees an account card whose button leaves guest mode for the sign-in page', async () => {
    localStorage.setItem('tku.guest', '1');
    const user = userEvent.setup();
    renderProfile();
    expect(await screen.findByRole('heading', { name: '訪客模式' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '登入或註冊' }));
    expect(await screen.findByText('login page')).toBeInTheDocument();
    expect(localStorage.getItem('tku.guest')).toBeNull();
  });

  it('signed-in user can sign out from the account card (not the delete button)', async () => {
    const session = { user: { id: 'u1', email: 'student@example.com' } };
    auth.getSession.mockResolvedValueOnce({ data: { session } } as never);
    const signOut = vi.fn(async () => ({ error: null }));
    Object.assign(auth, { signOut });
    // The cloud repo is replaced by an in-memory one so the page can render without a network.
    vi.spyOn(SupabaseRepoModule, 'SupabaseRepository').mockImplementation(() => new LocalRepository(memoryStorage()) as never);
    const user = userEvent.setup();
    renderProfile();
    expect(await screen.findByText('student@example.com')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '登出' }));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(await screen.findByText('login page')).toBeInTheDocument();
  });
});
