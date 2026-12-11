import { INTRO_TIMELINES, revealDuration, totalDuration } from './introTimeline';

describe('intro timeline', () => {
  it('runs the full intro in 2 to 3 seconds', () => {
    const total = totalDuration(INTRO_TIMELINES.full);
    expect(total).toBeGreaterThanOrEqual(2000);
    expect(total).toBeLessThanOrEqual(3000);
  });

  it('makes the later-launch intro clearly shorter', () => {
    expect(totalDuration(INTRO_TIMELINES.short)).toBeLessThan(totalDuration(INTRO_TIMELINES.full) / 2);
  });

  it('starts the X before the scan ends', () => {
    for (const t of Object.values(INTRO_TIMELINES)) {
      expect(t.xIn).toBeLessThan(t.scanDelay + t.scan);
      expect(revealDuration(t)).toBeLessThan(totalDuration(t));
    }
  });
});
