// Feature flags for motion and UI toggles.

export type FlagName =
  | 'scrollMotion'
  | 'themeToggle'
  | 'themeCrossfade';

export const flags: Record<FlagName, boolean> = {
  /** Card entrance, card press depth, collapsing blurred header, skeleton shimmer. */
  scrollMotion: true,
  /** Sun/moon toggle on the profile screen to override the system theme. */
  themeToggle: true,
  /** 300 ms crossfade of every themed colour when the theme changes. */
  themeCrossfade: false,
};
