// Tests run in node, so set the public config before the module reads it.
process.env.EXPO_PUBLIC_API_URL = 'https://api.test';

// Load after setting the env var: imports are hoisted above the assignment above.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { ApiError, api, filtersToQuery } = require('./api') as typeof import('./api');

const originalFetch = globalThis.fetch;

function mockFetch(status: number, body: unknown, headers: Record<string, string> = {}) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  globalThis.fetch = jest.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (k: string) => headers[k] ?? null },
    text: async () => text,
  })) as unknown as typeof fetch;
}

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('filtersToQuery', () => {
  it('defaults sort to deadline_asc and drops empty values', () => {
    expect(filtersToQuery({ q: '  ', district: [] })).toEqual({
      q: undefined,
      district: undefined,
      type: undefined,
      bank: undefined,
      possession: undefined,
      min_price: undefined,
      max_price: undefined,
      deadline: undefined,
      sort: 'deadline_asc',
    });
  });

  it('joins multi-value filters with commas', () => {
    const q = filtersToQuery({ district: ['Chennai', 'Madurai'], type: ['residential'] });
    expect(q.district).toBe('Chennai,Madurai');
    expect(q.type).toBe('residential');
  });
});

describe('ApiError', () => {
  it('carries status, code and retry hint', () => {
    const e = new ApiError(429, 'slow down', 'rate_limited', 30);
    expect(e).toBeInstanceOf(Error);
    expect(e.name).toBe('ApiError');
    expect(e.status).toBe(429);
    expect(e.code).toBe('rate_limited');
    expect(e.retryAfterSeconds).toBe(30);
  });
});

describe('api client', () => {
  it('returns parsed JSON on success and builds the query string', async () => {
    mockFetch(200, { listings: [], source: null });
    await api.listAuctions({ district: ['Chennai'], limit: 500, page: 2 });
    const url = (globalThis.fetch as jest.Mock).mock.calls[0][0] as string;
    expect(url.startsWith('https://api.test/api/v1/auctions?')).toBe(true);
    expect(url).toContain('district=Chennai');
    expect(url).toContain('page=2');
    expect(url).toContain('limit=50'); // capped at 50
  });

  it('maps an error response to ApiError using the server message', async () => {
    mockFetch(404, { error: 'not_found', message: 'Listing not found' });
    await expect(api.getAuction('missing')).rejects.toMatchObject({
      name: 'ApiError',
      status: 404,
      message: 'Listing not found',
      code: 'not_found',
    });
  });

  it('falls back to a generic message and reads Retry-After', async () => {
    mockFetch(503, 'not json', { 'Retry-After': '12' });
    const err = await api.stats().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toBe('Request failed (503)');
    expect(err.retryAfterSeconds).toBe(12);
  });

  it('turns network failures into a friendly ApiError with status 0', async () => {
    globalThis.fetch = jest.fn(async () => { throw new TypeError('Network request failed'); }) as unknown as typeof fetch;
    await expect(api.stats()).rejects.toMatchObject({ status: 0 });
  });

  it('reports a missing API URL as a setup error, not a network error', async () => {
    const saved = process.env.EXPO_PUBLIC_API_URL;
    delete process.env.EXPO_PUBLIC_API_URL;
    try {
      let mod!: typeof import('./api');
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        mod = require('./api');
      });
      await expect(mod.api.stats()).rejects.toThrow(/EXPO_PUBLIC_API_URL is missing/);
    } finally {
      process.env.EXPO_PUBLIC_API_URL = saved;
    }
  });

  it('createLead POSTs JSON to /api/v1/leads with the bearer token', async () => {
    mockFetch(201, { status: 'success', leadId: 'l1', leadCode: 'SK-000123', leadStatus: 'REQUEST_RECEIVED' });
    const body = {
      propertyId: 'p-42',
      phone: '+919876543210',
      preferredContact: 'PHONE',
      inquiryType: 'GENERAL_GUIDANCE' as const,
    };
    await expect(api.createLead(body, 'tok')).resolves.toMatchObject({ leadCode: 'SK-000123' });
    const [url, init] = (globalThis.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://api.test/api/v1/leads');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({ Authorization: 'Bearer tok', 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body)).toEqual(body);
  });

  it('createLead surfaces 409 and 429 as ApiError', async () => {
    const body = { propertyId: 'p-42', phone: '+919876543210', preferredContact: 'PHONE', inquiryType: 'GENERAL_GUIDANCE' as const };
    mockFetch(409, { error: 'Duplicate lead', message: 'An active request already exists for this property.' });
    await expect(api.createLead(body, 'tok')).rejects.toMatchObject({ status: 409 });
    mockFetch(429, { error: 'Rate limit exceeded. Please wait 60 seconds.' }, { 'Retry-After': '60' });
    await expect(api.createLead(body, 'tok')).rejects.toMatchObject({ status: 429, retryAfterSeconds: 60 });
  });

  it('unwraps a {data: []} envelope for districts', async () => {
    mockFetch(200, { data: [{ district: 'Chennai', count: 3 }] });
    await expect(api.districts()).resolves.toEqual([{ district: 'Chennai', count: 3 }]);
  });
});

describe('api.auctionsByIds', () => {
  it('asks in batches of 50 and merges the rows', async () => {
    const ids = Array.from({ length: 51 }, (_, i) => String(i + 1));
    globalThis.fetch = jest.fn(async (url: string) => {
      const asked = new URL(url).searchParams.get('ids')!.split(',');
      const text = JSON.stringify({ status: 'success', data: asked.map((id) => ({ id })) });
      return { ok: true, status: 200, headers: { get: () => null }, text: async () => text };
    }) as unknown as typeof fetch;

    const res = await api.auctionsByIds(ids);

    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(res.data.map((r) => String(r.id))).toEqual(ids);
  });
});

describe('deleteAccount', () => {
  it('deletes only the account of the given session', async () => {
    mockFetch(200, { status: 'success' });
    await api.deleteAccount('tok');
    const [url, init] = (globalThis.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://api.test/api/v1/me');
    expect(init.method).toBe('DELETE');
    expect(init.headers.Authorization).toBe('Bearer tok');
  });

  it('throws when the server could not finish, so the app does not sign out', async () => {
    mockFetch(502, { error: 'Bad Gateway', message: 'Please try again.' });
    await expect(api.deleteAccount('tok')).rejects.toMatchObject({ status: 502, message: 'Please try again.' });
  });
});
