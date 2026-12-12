import { colors } from '@/lib/colors';
import { toLegacyColors } from './legacy';
import { palettes } from './tokens';

// The ThemeProvider hook pulls in native modules; only the pure colour mapping is under test.
// (babel-jest hoists this above the imports.)
jest.mock('./ThemeProvider', () => ({ useTheme: jest.fn() }));

describe('toLegacyColors', () => {
  it('keeps the light tints and the navy wordmark in light mode', () => {
    const c = toLegacyColors(palettes.light, false);
    expect(c.surfaceSubtle).toBe(colors.surfaceSubtle);
    expect(c.errorText).toBe(colors.errorText);
    expect(c.wordmark).toBe(colors.wordmark);
  });

  it('swaps tints and dark text that would glare or vanish on a dark surface', () => {
    const c = toLegacyColors(palettes.dark, true);
    expect(c.surfaceSubtle).toBe(palettes.dark.surfaceSunken);
    expect(c.neutralText).toBe(palettes.dark.textMuted);
    expect(c.errorText).toBe(palettes.dark.danger);
    expect(c.wordmark).toBe(palettes.dark.text);
    // The navy tab bar and advisory card stay navy.
    expect(c.brandDeep).toBe(colors.brandDeep);
  });
});
