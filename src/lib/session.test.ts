import { tokenFor } from './session';

const rajesh = { access_token: 'token-a', user: { id: 'user-a' } };

describe('tokenFor', () => {
  it('gives the token of the account that asked', () => {
    expect(tokenFor(rajesh, 'user-a')).toBe('token-a');
  });

  it('refuses when another account has signed in since the request started', () => {
    expect(() => tokenFor({ access_token: 'token-b', user: { id: 'user-b' } }, 'user-a')).toThrow('Please sign in again.');
  });

  it('refuses when signed out or when no account asked', () => {
    expect(() => tokenFor(null, 'user-a')).toThrow();
    expect(() => tokenFor(rajesh, undefined)).toThrow();
    expect(() => tokenFor({ access_token: '', user: { id: 'user-a' } }, 'user-a')).toThrow();
  });

  it('fails as a 401, so the app asks for sign-in instead of retrying', () => {
    try {
      tokenFor(null, 'user-a');
      throw new Error('should have thrown');
    } catch (e) {
      expect((e as { status?: number }).status).toBe(401);
    }
  });
});
