import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';

const m = vi.hoisted(() => ({ createClient: vi.fn(), setVapidDetails: vi.fn() }));
vi.mock('@supabase/supabase-js', () => ({ createClient: m.createClient }));
vi.mock('web-push', () => ({ default: { setVapidDetails: m.setVapidDetails } }));
import push from '../push';
import widget from '../widget';
import reminders from '../push-reminders';
import sync from '../sync-events';

type Handler = typeof push;
async function request(handler: Handler, method: string, authorization: string) {
  const res = { setHeader: vi.fn(), status: vi.fn(), json: vi.fn() };
  res.status.mockReturnValue(res);
  await handler({ method, headers: { authorization } } as VercelRequest, res as unknown as VercelResponse);
  return res;
}

beforeEach(() => {
  for (const key of ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'SUPABASE_SERVICE_ROLE_KEY', 'CRON_SECRET']) vi.stubEnv(key, 'test-config');
  m.createClient.mockImplementation(() => { throw new Error('private invalid configuration'); });
  m.setVapidDetails.mockReset();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); vi.clearAllMocks(); });

describe('API exception boundaries', () => {
  it.each([
    ['push', push, 'POST', 'Bearer jwt', 502],
    ['widget', widget, 'GET', `Bearer ${'a'.repeat(32)}`, 500],
    ['reminders', reminders, 'GET', 'Bearer test-config', 500],
    ['sync', sync, 'GET', 'Bearer test-config', 500],
  ] as const)('%s contains synchronous client initialization errors', async (_name, handler, method, auth, status) => {
    const res = await request(handler, method, auth);
    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(res.json.mock.calls)).not.toContain('private');
  });

  it('contains invalid VAPID configuration without attempting a database request', async () => {
    m.setVapidDetails.mockImplementationOnce(() => { throw new Error('private invalid key'); });
    const res = await request(reminders, 'GET', 'Bearer test-config');
    expect(res.status).toHaveBeenCalledWith(500);
    expect(m.createClient).not.toHaveBeenCalled();
    expect(JSON.stringify(res.json.mock.calls)).not.toContain('private');
  });

  it.each([['reminders', reminders], ['sync', sync]] as const)('%s rejects unsupported methods before side effects', async (_name, handler) => {
    const res = await request(handler, 'POST', 'Bearer test-config');
    expect(res.status).toHaveBeenCalledWith(405);
    expect(res.setHeader).toHaveBeenCalledWith('Allow', 'GET');
    expect(m.createClient).not.toHaveBeenCalled();
    expect(m.setVapidDetails).not.toHaveBeenCalled();
  });

  it.each([['reminders', reminders], ['sync', sync]] as const)('%s rejects unauthorized cron requests', async (_name, handler) => {
    const res = await request(handler, 'GET', 'Bearer wrong');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(m.createClient).not.toHaveBeenCalled();
  });
});
