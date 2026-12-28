import { chunkedSecureStorage } from './supabase';

const mockStore = new Map<string, string>();

jest.mock('react-native-url-polyfill/auto', () => ({}));
jest.mock('./webcrypto', () => ({}));
jest.mock('react-native', () => ({
  AppState: { addEventListener: jest.fn() },
  Platform: { OS: 'ios' },
}));
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({ auth: { startAutoRefresh: jest.fn(), stopAutoRefresh: jest.fn() } })),
}));
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => { mockStore.set(k, v); }),
  deleteItemAsync: jest.fn(async (k: string) => { mockStore.delete(k); }),
}));

beforeEach(() => mockStore.clear());

describe('chunkedSecureStorage', () => {
  it('splits large values across chunks and rejoins them', async () => {
    const big = 'a'.repeat(4000);
    await chunkedSecureStorage.setItem('sess', big);
    expect(mockStore.get('sess__n')).toBe('3');
    expect(await chunkedSecureStorage.getItem('sess')).toBe(big);
  });

  it('cleans up trailing chunks when a shorter value overwrites a longer one', async () => {
    await chunkedSecureStorage.setItem('sess', 'a'.repeat(4000));
    await chunkedSecureStorage.setItem('sess', 'short');
    expect(mockStore.get('sess__n')).toBe('1');
    expect(mockStore.has('sess__1')).toBe(false);
    expect(mockStore.has('sess__2')).toBe(false);
    expect(await chunkedSecureStorage.getItem('sess')).toBe('short');
  });

  it('returns null when chunk count is corrupted or a chunk is missing', async () => {
    mockStore.set('sess__n', 'not-a-number');
    expect(await chunkedSecureStorage.getItem('sess')).toBeNull();

    await chunkedSecureStorage.setItem('sess', 'a'.repeat(4000));
    mockStore.delete('sess__1');
    expect(await chunkedSecureStorage.getItem('sess')).toBeNull();
  });

  it('removes all chunks on removeItem', async () => {
    await chunkedSecureStorage.setItem('sess', 'a'.repeat(4000));
    await chunkedSecureStorage.removeItem('sess');
    expect(mockStore.size).toBe(0);
  });
});
