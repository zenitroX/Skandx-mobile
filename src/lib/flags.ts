// Feature flags for motion and 3D. Each effect lives in its own component and checks its flag,
// so turning a flag off (or deleting the component) leaves a plain, working screen behind.
//
// v1 ships: intro, tab motion, scroll motion, like burst, photo transition.
// The rest is built but off until it is decided.

export type FlagName =
  // v1
  | 'intro'
  | 'tabMotion'
  | 'scrollMotion'
  | 'likeBurst'
  | 'photoTransition'
  // later
  | 'homeHero3D'
  | 'logoGlow'
  | 'share'
  | 'themeToggle'
  | 'themeCrossfade'
  | 'searchScan'
  | 'filterSheet';

export const flags: Record<FlagName, boolean> = {
  /** Intro screen: 3D X, scan-line reveal, logo hand-off to the home header. */
  intro: true,
  /** Sliding tab indicator, icon scale, screen fade/slide, tab haptics. */
  tabMotion: true,
  /** Card entrance, card press depth, collapsing blurred header, skeleton shimmer. */
  scrollMotion: true,
  /** Like: Skia dot burst and haptics (the heart itself always animates). */
  likeBurst: true,
  /** Card photo grows into the detail gallery; swipe photos; drag down to close. */
  photoTransition: true,

  /** A slowly rotating 3D shape on the home screen (React Three Fiber). */
  homeHero3D: false,
  /** The X of the home wordmark glows softly now and then. */
  logoGlow: false,
  /** Share button with a tilt and a spring-up preview sheet. */
  share: false,
  /** Sun/moon toggle on the profile screen to override the system theme. */
  themeToggle: false,
  /** 300 ms crossfade of every themed colour when the theme changes. */
  themeCrossfade: false,
  /** A scan line sweeps across the search results while they load. */
  searchScan: false,
  /** Bottom filter sheet with a live price slider on the search screen. */
  filterSheet: false,
};
