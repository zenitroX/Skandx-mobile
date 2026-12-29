interface SessionLike {
  access_token: string;
  user: { id: string };
}

/**
 * The token to send for `userId`, or an error when the phone is signed out or now signed in as someone else.
 * Without the check, a request started for one account could go out with the next account's token.
 */
export function tokenFor(session: SessionLike | null | undefined, userId: string | undefined): string {
  if (!session?.access_token || !userId || session.user.id !== userId) {
    throw Object.assign(new Error('Please sign in again.'), { status: 401 });
  }
  return session.access_token;
}
