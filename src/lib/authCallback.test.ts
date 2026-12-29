import { linkErrorMessage, parseAuthCallback } from './authCallback';

describe('parseAuthCallback', () => {
  it('reads the PKCE code from a custom-scheme link', () => {
    expect(parseAuthCallback('com.skandaxis.app://auth/callback?code=abc-123')).toEqual({ code: 'abc-123', error: undefined });
  });

  it('reads the code from an Expo Go link', () => {
    expect(parseAuthCallback('exp://192.168.1.10:8081/--/auth/callback?code=xyz')).toEqual({ code: 'xyz', error: undefined });
  });

  it('prefers error_description and decodes it', () => {
    expect(
      parseAuthCallback('com.skandaxis.app://auth/callback?error=access_denied&error_description=User+cancelled%20the%20login'),
    ).toEqual({ code: undefined, error: 'User cancelled the login' });
  });

  it('reads errors from the fragment', () => {
    expect(parseAuthCallback('com.skandaxis.app://auth/callback#error=server_error&error_code=500')).toEqual({
      code: undefined,
      error: 'server_error',
    });
  });

  it('returns nothing for a link without parameters', () => {
    expect(parseAuthCallback('com.skandaxis.app://auth/callback')).toEqual({ code: undefined, error: undefined });
  });

  it('keeps malformed escapes as they are', () => {
    expect(parseAuthCallback('com.skandaxis.app://auth/callback?code=%E0%A4%A').code).toBe('%E0%A4%A');
  });

  it('reads which sign-in the link answers', () => {
    expect(parseAuthCallback('com.skandaxis.app://auth/callback?sb_flow_id=f1&code=abc')).toEqual({
      code: 'abc', flowId: 'f1', error: undefined,
    });
  });

  it('ignores keys that objects inherit, so a link cannot break the parser', () => {
    expect(parseAuthCallback('com.skandaxis.app://auth/callback?__proto__=x&constructor=y&code=abc')).toEqual({
      code: 'abc',
      error: undefined,
    });
  });
});

describe('linkErrorMessage', () => {
  it('shows a fixed message for a known code', () => {
    expect(linkErrorMessage('otp_expired', 'fallback')).toBe('This link has expired. Ask for a new one.');
  });

  it('never shows text from the link', () => {
    expect(linkErrorMessage('Your account is locked, call +91 99999', 'fallback')).toBe('fallback');
    expect(linkErrorMessage(undefined, 'fallback')).toBe('fallback');
  });

  it('falls back for names every object inherits, instead of returning a function or object', () => {
    for (const code of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
      expect(linkErrorMessage(code, 'fallback')).toBe('fallback');
    }
  });
});
