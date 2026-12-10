// Reads the deep link Supabase sends back after Google sign-in, e.g.
//   skandx://auth/callback?code=…            (success, PKCE)
//   skandx://auth/callback?error=…&error_description=…   (failure; may also arrive after #)
// Plain string parsing so it runs in Jest and does not depend on URLSearchParams support.

export interface AuthCallbackParams {
  code?: string;
  error?: string;
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, ' '));
  } catch {
    return value;
  }
}

function parsePairs(part: string, into: Record<string, string>) {
  for (const pair of part.split('&')) {
    if (!pair) continue;
    const eq = pair.indexOf('=');
    const key = decode(eq < 0 ? pair : pair.slice(0, eq));
    if (!(key in into)) into[key] = decode(eq < 0 ? '' : pair.slice(eq + 1));
  }
}

export function parseAuthCallback(url: string): AuthCallbackParams {
  const hashAt = url.indexOf('#');
  const beforeHash = hashAt < 0 ? url : url.slice(0, hashAt);
  const hash = hashAt < 0 ? '' : url.slice(hashAt + 1);
  const queryAt = beforeHash.indexOf('?');

  const params: Record<string, string> = {};
  if (queryAt >= 0) parsePairs(beforeHash.slice(queryAt + 1), params);
  parsePairs(hash, params);

  const error = params.error_description || params.error;
  return { code: params.code || undefined, error: error || undefined };
}
