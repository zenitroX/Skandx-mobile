import { sharePending } from './sharePending';

describe('sharePending', () => {
  it('runs the call once while it is pending', async () => {
    const pending = new Map<string, Promise<number>>();
    const start = jest.fn(() => Promise.resolve(7));
    const results = await Promise.all([
      sharePending(pending, 'code', start),
      sharePending(pending, 'code', start),
    ]);
    expect(results).toEqual([7, 7]);
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('starts again once the call has settled, so a used code reaches the server', async () => {
    const pending = new Map<string, Promise<number>>();
    const start = jest.fn(() => Promise.resolve(7));
    await sharePending(pending, 'code', start);
    await sharePending(pending, 'code', start);
    expect(start).toHaveBeenCalledTimes(2);
    expect(pending.size).toBe(0);
  });

  it('forgets a failed call too', async () => {
    const pending = new Map<string, Promise<number>>();
    const start = jest.fn<Promise<number>, []>()
      .mockImplementationOnce(() => Promise.reject(new Error('used')))
      .mockImplementationOnce(() => Promise.resolve(1));
    await expect(sharePending(pending, 'code', start)).rejects.toThrow('used');
    await expect(sharePending(pending, 'code', start)).resolves.toBe(1);
    expect(start).toHaveBeenCalledTimes(2);
  });
});
