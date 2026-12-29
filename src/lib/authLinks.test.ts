// Sign-in and reset links against the real Supabase client, with a fake network and phone storage.
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://project.test';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon';

const mockStore = new Map<string, string>();
jest.mock('react-native-url-polyfill/auto', () => ({}));
jest.mock('./webcrypto', () => ({}));
jest.mock('react-native', () => ({ AppState: { addEventListener: jest.fn() }, Platform: { OS: 'android' } }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => { mockStore.set(k, v); }),
  deleteItemAsync: jest.fn(async (k: string) => { mockStore.delete(k); }),
}));

const calls: { url: string; body: Record<string, unknown> }[] = [];
const realFetch = globalThis.fetch;
const user = { id: 'user-a', aud: 'authenticated', email: 'a@example.com', app_metadata: {}, user_metadata: {}, created_at: '' };

beforeAll(() => {
  globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, body: JSON.parse(String(init?.body ?? '{}')) });
    const body = url.includes('/token')
      ? { access_token: 'a.b.c', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, user }
      : {};
    return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
});
afterAll(() => { globalThis.fetch = realFetch; });
beforeEach(() => { calls.length = 0; });

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { exchangeCodeOnce, exchangeRecoveryCode, supabase } = require('./supabase') as typeof import('./supabase');
const BACK = 'com.skandaxis.app://auth/callback';
const exchanges = () => calls.filter((c) => c.url.includes('/token'));

async function startGoogle() {
  const { data } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: BACK, skipBrowserRedirect: true } });
  const redirect = new URL(new URL(data.url!).searchParams.get('redirect_to')!);
  return redirect.searchParams.get('sb_flow_id')!;
}

describe('sign-in and reset links', () => {
  it('puts the flow id into the Google and password reset links', async () => {
    expect(await startGoogle()).toBeTruthy();
    await supabase.auth.resetPasswordForEmail('a@example.com', { redirectTo: 'com.skandaxis.app://auth/reset-password' });
    const recover = calls.find((c) => c.url.includes('/recover'))!;
    expect(new URL(recover.url).searchParams.get('redirect_to')).toMatch(/sb_flow_id=/);
  });

  it('never sends the code verifier when a sign-in starts', async () => {
    await supabase.auth.resetPasswordForEmail('a@example.com', { redirectTo: BACK });
    const { code_challenge: challenge, code_challenge_method: method } = calls[0].body;
    expect(challenge).toBeTruthy();
    expect(method).toBe('s256');
    expect([...mockStore.values()].some((v) => v.includes(String(challenge)))).toBe(false);
  });

  it('refuses a link with no flow id, without contacting the server', async () => {
    await startGoogle();
    await expect(exchangeCodeOnce('forged-1', undefined)).rejects.toThrow('not started on this phone');
    await expect(exchangeRecoveryCode('forged-2', undefined)).rejects.toThrow('not started on this phone');
    expect(exchanges()).toHaveLength(0);
  });

  it('a forged link cannot sign anyone in or spoil a sign-in that is waiting', async () => {
    const flowId = await startGoogle();
    await expect(exchangeCodeOnce('forged-3', 'made-up-flow')).rejects.toThrow('not started on this phone');
    expect(exchanges()).toHaveLength(0);
    expect((await supabase.auth.getSession()).data.session).toBeNull();

    await exchangeCodeOnce('real-code', flowId);
    expect((await supabase.auth.getSession()).data.session?.user.id).toBe('user-a');
  });

  it('uses each code once, even when Android delivers the link twice', async () => {
    const flowId = await startGoogle();
    await Promise.all([exchangeCodeOnce('twice', flowId), exchangeCodeOnce('twice', flowId)]);
    expect(exchanges()).toHaveLength(1);
  });

  it('a used reset link does not work again', async () => {
    const flowId = await startGoogle();
    await exchangeRecoveryCode('reset-1', flowId);
    await expect(exchangeRecoveryCode('reset-1', flowId)).rejects.toThrow('has been used');
  });

  it('keeps the session in secure storage and removes it on sign-out', async () => {
    expect([...mockStore.values()].join('')).toContain('a.b.c');
    await supabase.auth.signOut({ scope: 'local' });
    expect([...mockStore.values()].join('')).not.toContain('a.b.c');
  });
});
