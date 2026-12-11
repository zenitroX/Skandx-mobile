import { __glSlot as slot } from './glSlot';

describe('GL slot', () => {
  beforeEach(() => slot.reset());

  it('gives the slot to the first caller and queues the next', () => {
    slot.request('intro');
    slot.request('hero');
    expect(slot.owner()).toBe('intro');
    slot.release('intro');
    expect(slot.owner()).toBe('hero');
  });

  it('drops a waiting caller that unmounts before its turn', () => {
    slot.request('intro');
    slot.request('hero');
    slot.release('hero');
    slot.release('intro');
    expect(slot.owner()).toBeNull();
  });

  it('ignores a repeated request from the owner', () => {
    slot.request('intro');
    slot.request('intro');
    slot.release('intro');
    expect(slot.owner()).toBeNull();
  });
});
