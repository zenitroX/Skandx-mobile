import { signOutEverywhere } from './signOut';

describe('signOutEverywhere', () => {
  it('stops after a successful global sign-out', async () => {
    const signOut = jest.fn().mockResolvedValue({ error: null });
    await signOutEverywhere({ signOut });
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('still signs this device out when the server revoke fails, then reports it', async () => {
    const failure = new Error('network');
    const signOut = jest.fn()
      .mockResolvedValueOnce({ error: failure })
      .mockResolvedValueOnce({ error: null });
    await expect(signOutEverywhere({ signOut })).rejects.toBe(failure);
    expect(signOut).toHaveBeenLastCalledWith({ scope: 'local' });
  });
});
