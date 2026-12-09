// SKANDX brand tokens.
// These are intentionally a slim set so the web team can expand or override later.
// Every component imports from here rather than hard-coding hex values.

export const colors = {
  // Primary
  primary: '#1A56DB',       // blue
  primaryLight: '#E6F4FE',
  primaryDark: '#1247B0',

  // Accent
  accent: '#FF6B2B',        // orange – CTAs, price drops, deadlines

  // Neutrals
  background: '#FFFFFF',
  surface: '#F9FAFB',
  surfaceHover: '#F3F4F6',
  border: '#E5E7EB',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textDisabled: '#9CA3AF',

  // Status
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',

  // Type buckets
  residential: '#10B981',
  commercial: '#3B82F6',
  land: '#F59E0B',
  industrial: '#8B5CF6',

  // Stale data hint
  stale: '#F59E0B',
} as const;

export type Color = keyof typeof colors;
