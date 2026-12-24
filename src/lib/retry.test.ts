import { retryDelay, shouldRetry } from './retry';

describe('shouldRetry', () => {
  it.each([
    [0, 'no response'],
    [408, 'timeout'],
    [429, 'rate limited'],
    [500, 'server error'],
    [503, 'unavailable'],
  ])('retries status %p (%s)', (status) => {
    expect(shouldRetry(0, { status })).toBe(true);
  });

  it.each([400, 401, 403, 404, 409, 422])('does not retry status %p', (status) => {
    expect(shouldRetry(0, { status })).toBe(false);
  });

  it('retries errors without a status (e.g. a thrown TypeError)', () => {
    expect(shouldRetry(0, new TypeError('x'))).toBe(true);
  });

  it('stops after two retries', () => {
    expect(shouldRetry(1, { status: 500 })).toBe(true);
    expect(shouldRetry(2, { status: 500 })).toBe(false);
  });

  it.each([502, 503, 504])('keeps asking while the server wakes (%p)', (status) => {
    expect(shouldRetry(4, { status })).toBe(true);
    expect(shouldRetry(5, { status })).toBe(false);
  });
});

describe('retryDelay', () => {
  it('backs off exponentially up to 10 s', () => {
    expect(retryDelay(0, null)).toBe(1000);
    expect(retryDelay(1, null)).toBe(2000);
    expect(retryDelay(5, null)).toBe(10_000);
  });

  it('waits as long as a 429 asks, capped at 30 s', () => {
    expect(retryDelay(0, { status: 429, retryAfterSeconds: 7 })).toBe(7000);
    expect(retryDelay(0, { status: 429, retryAfterSeconds: 600 })).toBe(30_000);
  });
});
