// Reads the deep link Supabase sends back after Google sign-in, e.g.
//   com.skandaxis.app://auth/callback?code=…&sb_flow_id=…   (success, PKCE)
//   com.skandaxis.app://auth/callback?error=…&error_description=…   (failure; may also arrive after #)
// Plain string parsing so it runs in Jest and does not depend on URLSearchParams support.

export interface AuthCallbackParams {
  code?: string;
  /** Which sign-in on this phone the link answers. */
  flowId?: string;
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

// Messages for the error codes Supabase and OAuth put in a redirect link. The link's own
// error_description is never shown: anyone can open the app with any text in it.
const LINK_ERRORS: Record<string, string> = {
  access_denied: 'Sign-in was cancelled, or the link has expired.',
  otp_expired: 'This link has expired. Ask for a new one.',
  flow_state_expired: 'This link has expired. Ask for a new one.',
  server_error: 'The sign-in service had a problem. Please try again.',
  temporarily_unavailable: 'The sign-in service is busy. Please try again in a minute.',
};

/** A fixed message for an error code from a link, or `fallback` for a code it does not know. */
export function linkErrorMessage(code: string | undefined, fallback: string): string {
  const key = code?.trim().toLowerCase() ?? '';
  // Own keys only: a plain object also inherits 'constructor', '__proto__' and the like, which are not messages.
  return Object.prototype.hasOwnProperty.call(LINK_ERRORS, key) ? LINK_ERRORS[key] : fallback;
}

export function parseAuthCallback(url: string): AuthCallbackParams {
  const hashAt = url.indexOf('#');
  const beforeHash = hashAt < 0 ? url : url.slice(0, hashAt);
  const hash = hashAt < 0 ? '' : url.slice(hashAt + 1);
  const queryAt = beforeHash.indexOf('?');

  const params: Record<string, string> = Object.create(null); // no inherited keys: a link may name any key
  if (queryAt >= 0) parsePairs(beforeHash.slice(queryAt + 1), params);
  parsePairs(hash, params);

  const error = params.error_description || params.error;
  return { code: params.code || undefined, flowId: params.sb_flow_id || undefined, error: error || undefined };
}
