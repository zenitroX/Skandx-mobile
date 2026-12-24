/** The one call of the Supabase auth client that sign-out needs, so a test can pass a fake. */
interface SignOutClient {
  signOut(options?: { scope?: 'global' | 'local' | 'others' }): Promise<{ error: Error | null }>;
}

/**
 * Signs out everywhere. If the server revoke fails (offline, outage), this phone is still signed out:
 * Supabase's local sign-out clears the stored session before any network call. The revoke error is
 * then rethrown, so the caller can say that other devices may still be signed in.
 */
export async function signOutEverywhere(auth: SignOutClient): Promise<void> {
  const { error } = await auth.signOut();
  if (!error) return;
  await auth.signOut({ scope: 'local' });
  throw error;
}
