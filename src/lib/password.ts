// Checks for choosing a new password. Plain functions so they run in Jest.

/** Same minimum the sign-up screen asks for (and Supabase's default). */
export const MIN_PASSWORD_LENGTH = 6;

/** Returns the first problem with a new password and its confirmation, or null when both are fine. */
export function validateNewPassword(password: string, confirm: string): string | null {
  if (!password) return 'Enter a new password.';
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (!confirm) return 'Confirm your new password.';
  if (password !== confirm) return "Passwords don't match.";
  return null;
}
