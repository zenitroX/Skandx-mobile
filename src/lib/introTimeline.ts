// Timings for the intro (src/app/intro.tsx). Pure data so it can be unit tested.
// Full on first launch; a shorter version on later launches.

export type IntroMode = 'full' | 'short';

export interface IntroTimeline {
  /** The 3D X fades and scales in. */
  xIn: number;
  /** Delay before the scan line starts. */
  scanDelay: number;
  /** The scan line sweeps from top to bottom. */
  scan: number;
  /** The 3D X eases to face front, then crossfades into the flat wordmark X. */
  settle: number;
  /** Pause on the finished wordmark before it moves to the home header. */
  hold: number;
  /** The logo's shared transition to the home header. */
  handoff: number;
}

export const INTRO_TIMELINES: Record<IntroMode, IntroTimeline> = {
  full: { xIn: 450, scanDelay: 350, scan: 1100, settle: 400, hold: 150, handoff: 450 },
  short: { xIn: 180, scanDelay: 0, scan: 450, settle: 200, hold: 0, handoff: 400 },
};

/** Time from first frame until the wordmark is complete (before the hand-off). */
export function revealDuration(t: IntroTimeline): number {
  return t.scanDelay + t.scan + t.settle + t.hold;
}

/** Whole intro, including the move to the header. */
export function totalDuration(t: IntroTimeline): number {
  return revealDuration(t) + t.handoff;
}
