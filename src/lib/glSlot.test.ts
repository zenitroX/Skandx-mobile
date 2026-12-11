import { __glSlot as slot } from './glSlot';

describe('GL slot', () => {
  beforeEach(() => slot.reset());

  it('gives the slot to the first caller and queues the next', () => {
    slot.request('first');
    slot.request('hero');
    expect(slot.owner()).toBe('first');
    slot.release('first');
    expect(slot.owner()).toBe('hero');
  });

  it('drops a waiting caller that unmounts before its turn', () => {
    slot.request('first');
    slot.request('hero');
    slot.release('hero');
    slot.release('first');
    expect(slot.owner()).toBeNull();
  });

  it('ignores a repeated request from the owner', () => {
    slot.request('first');
    slot.request('first');
    slot.release('first');
    expect(slot.owner()).toBeNull();
  });
});
