import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ upsert: vi.fn(), getSubscription: vi.fn(), subscribe: vi.fn(), getSession: vi.fn(), deleteEndpoint: vi.fn(), unsubscribe: vi.fn() }));
vi.mock('@/lib/supabase', () => ({ supabase: { from: () => ({ upsert: mocks.upsert, delete: () => ({ eq: mocks.deleteEndpoint }) }), auth: { getSession: mocks.getSession } } }));
import { pushAvailable, savePushSubscription, testPushSubscription, removePushSubscription, retryPendingPushRemoval } from '../pushSubscription';

describe('push subscription upgrade', () => {
  const key = btoa(String.fromCharCode(4, ...Array<number>(64).fill(1))).replace(/=/g, '');
  beforeEach(() => {
    vi.stubGlobal('PushManager', class {});
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve({ pushManager: mocks }) } });
    localStorage.clear();
    mocks.deleteEndpoint.mockResolvedValue({ error: null });
    mocks.unsubscribe.mockResolvedValue(true);
    mocks.getSubscription.mockResolvedValue(null);
    mocks.subscribe.mockResolvedValue({ toJSON: () => ({ endpoint: 'https://push.example/owned', keys: { p256dh: 'public', auth: 'subscription-secret' } }) });
    mocks.upsert.mockResolvedValue({ error: null });
    mocks.getSession.mockResolvedValue({ data: { session: { access_token: 'user-jwt' } } });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ configured: true, publicKey: key }))));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
  it('works without a build-time VAPID key and persists the device and preferences', async () => {
    expect(pushAvailable()).toBe(true);
    await savePushSubscription('u1', { enabled: true, classMinutes: 10, tasks: true });
    expect(mocks.subscribe).toHaveBeenCalled();
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ user_id: 'u1', class_minutes: 10, tasks: true }), { onConflict: 'endpoint' });
  });
  it('replaces a subscription made with an earlier server key instead of re-saving it', async () => {
    const oldKey = new Uint8Array([4, ...Array<number>(64).fill(2)]).buffer;
    mocks.getSubscription.mockResolvedValue({ endpoint: 'https://push.example/old', options: { applicationServerKey: oldKey }, unsubscribe: mocks.unsubscribe });
    await savePushSubscription('u1', { enabled: true, classMinutes: 10, tasks: true });
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
    expect(mocks.subscribe).toHaveBeenCalledOnce();
    expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({ endpoint: 'https://push.example/owned' }), { onConflict: 'endpoint' });
    expect(mocks.deleteEndpoint).toHaveBeenCalledWith('endpoint', 'https://push.example/old');
  });
  it('keeps a subscription made with the current key, or when the browser does not report one', async () => {
    const current = new Uint8Array([4, ...Array<number>(64).fill(1)]).buffer;
    for (const options of [{ applicationServerKey: current }, {}]) {
      vi.clearAllMocks();
      mocks.upsert.mockResolvedValue({ error: null });
      // A Response body can be read only once.
      vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ configured: true, publicKey: key })));
      mocks.getSubscription.mockResolvedValue({ endpoint: 'https://push.example/kept', options, unsubscribe: mocks.unsubscribe,
        toJSON: () => ({ endpoint: 'https://push.example/kept', keys: { p256dh: 'public', auth: 'subscription-secret' } }) });
      await savePushSubscription('u1', { enabled: true, classMinutes: 10, tasks: true });
      expect(mocks.unsubscribe).not.toHaveBeenCalled();
      expect(mocks.subscribe).not.toHaveBeenCalled();
      expect(mocks.deleteEndpoint).not.toHaveBeenCalled();
    }
  });
  it('refuses to report a subscription when the server is not configured', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ configured: false, publicKey: null })));
    await expect(savePushSubscription('u1', { enabled: true, classMinutes: 10, tasks: true })).rejects.toThrow();
    expect(mocks.subscribe).not.toHaveBeenCalled();
  });
  it('tests server push with the user JWT, not just a local notification', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response(JSON.stringify({ configured: true, publicKey: key }))).mockResolvedValueOnce(new Response('{}'));
    await testPushSubscription('u1', { enabled: true, classMinutes: 15, tasks: false });
    expect(fetch).toHaveBeenLastCalledWith('/api/push', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer user-jwt' }), body: JSON.stringify({ endpoint: 'https://push.example/owned' }) }));
  });
  it('does not report success if RLS/storage rejects subscription saving', async () => {
    mocks.upsert.mockResolvedValue({ error: { message: 'denied' } });
    await expect(savePushSubscription('u1', { enabled: true, classMinutes: 10, tasks: true })).rejects.toThrow('denied');
  });
  it('still unsubscribes and retains the endpoint when deleting the row fails', async () => {
    mocks.getSubscription.mockResolvedValue({ endpoint: 'device', unsubscribe: mocks.unsubscribe });
    mocks.deleteEndpoint.mockResolvedValue({ error: { message: 'denied' } });
    await expect(removePushSubscription()).rejects.toThrow('denied');
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
    expect(localStorage.getItem('tku.push.pendingRemoval')).toBe('device');
    mocks.deleteEndpoint.mockResolvedValue({ error: null });
    vi.stubGlobal('PushManager', undefined);
    // Remove capability entirely, rather than only changing its value.
    Reflect.deleteProperty(window, 'PushManager');
    await retryPendingPushRemoval();
    expect(mocks.deleteEndpoint).toHaveBeenLastCalledWith('endpoint', 'device');
    expect(localStorage.getItem('tku.push.pendingRemoval')).toBeNull();
  });

  it('rejects a false unsubscribe result and retries the browser subscription', async () => {
    mocks.getSubscription.mockResolvedValue({ endpoint: 'device', unsubscribe: mocks.unsubscribe });
    mocks.unsubscribe.mockResolvedValueOnce(false);
    await expect(removePushSubscription()).rejects.toThrow('unsubscribe');
    expect(localStorage.getItem('tku.push.pendingRemoval')).toBe('device');
    await retryPendingPushRemoval();
    expect(mocks.unsubscribe).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem('tku.push.pendingRemoval')).toBeNull();
  });

  it('bounds cleanup to five seconds and retains a known endpoint', async () => {
    vi.useFakeTimers();
    mocks.getSubscription.mockResolvedValue({ endpoint: 'device', unsubscribe: mocks.unsubscribe });
    mocks.deleteEndpoint.mockImplementationOnce(() => new Promise(() => {}));
    const result = expect(removePushSubscription()).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(5000);
    await result;
    expect(mocks.unsubscribe).toHaveBeenCalledOnce();
    expect(localStorage.getItem('tku.push.pendingRemoval')).toBe('device');
  });

  it('bounds waiting for the service worker as part of the whole cleanup', async () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: new Promise(() => {}) } });
    const result = expect(removePushSubscription()).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(5000);
    await result;
  });

});
