// Feature flags for motion. Each effect lives in its own component and checks its flag,
// so turning a flag off (or deleting the component) leaves a plain, working screen behind.
//
// v1 ships: tab motion, scroll motion, photo transition.
// The rest is built but off until it is decided.

export type FlagName =
  // v1
  | 'tabMotion'
  | 'scrollMotion'
  | 'photoTransition'
  // later
  | 'logoGlow'
  | 'share'
  | 'themeToggle'
  | 'themeCrossfade'
  | 'filterSheet';

export const flags: Record<FlagName, boolean> = {
  /** Sliding tab indicator, icon spring, screen fade/slide. Off: tabs switch instantly. */
  tabMotion: false,
  /** Card entrance, card press depth, collapsing blurred header, skeleton shimmer. */
  scrollMotion: true,
  /** Card photo grows into the detail gallery; swipe photos; drag down to close. */
  photoTransition: true,

  /** The X of the home wordmark glows softly now and then. */
  logoGlow: false,
  /** Share button with a tilt and a spring-up preview sheet. */
  share: false,
  /** Sun/moon toggle on the profile screen to override the system theme. */
  themeToggle: true,
  /** 300 ms crossfade of every themed colour when the theme changes. */
  themeCrossfade: false,
  /** Bottom filter sheet with a live price slider on the search screen. */
  filterSheet: false,
};
