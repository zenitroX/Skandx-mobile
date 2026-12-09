// Build-time configuration. EXPO_PUBLIC_* values are inlined by the bundler,
// so they must be read with the full `process.env.EXPO_PUBLIC_X` expression.

function clean(url: string | undefined): string {
  return (url ?? '').trim().replace(/\/+$/, '');
}

export const config = {
  apiUrl: clean(process.env.EXPO_PUBLIC_API_URL),
  supabaseUrl: clean(process.env.EXPO_PUBLIC_SUPABASE_URL),
  supabaseAnonKey: (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim(),
  /** Optional public web origin (e.g. https://example.com) for share links to /properties/{slug}. */
  webUrl: clean(process.env.EXPO_PUBLIC_WEB_URL),
};

export const missingConfig: string[] = [
  !config.apiUrl && 'EXPO_PUBLIC_API_URL',
  !config.supabaseUrl && 'EXPO_PUBLIC_SUPABASE_URL',
  !config.supabaseAnonKey && 'EXPO_PUBLIC_SUPABASE_ANON_KEY',
].filter(Boolean) as string[];

