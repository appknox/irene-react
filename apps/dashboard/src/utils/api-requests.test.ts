import { describe, expect, it, vi } from 'vitest';
import { resolveAllApiRequests } from '@/utils/api-requests';

describe('resolveAllApiRequests', () => {
  it('sends a request for every item', async () => {
    const send = vi.fn().mockResolvedValue(undefined);

    await resolveAllApiRequests(['a', 'b', 'c'], send);

    expect(send).toHaveBeenCalledTimes(3);
    expect(send).toHaveBeenCalledWith('b');
  });

  it('sends the rest even when one is refused', async () => {
    const send = vi.fn((item: string) =>
      item === 'b' ? Promise.reject(new Error('refused')) : Promise.resolve()
    );

    await expect(resolveAllApiRequests(['a', 'b', 'c'], send)).rejects.toThrow('refused');
    expect(send).toHaveBeenCalledTimes(3);
  });

  it('throws the first refusal of several', async () => {
    const send = (item: string) =>
      item === 'a' ? Promise.resolve() : Promise.reject(new Error(`no ${item}`));

    await expect(resolveAllApiRequests(['a', 'b', 'c'], send)).rejects.toThrow('no b');
  });

  it('sends nothing for an empty list', async () => {
    const send = vi.fn().mockResolvedValue(undefined);

    await resolveAllApiRequests([], send);

    expect(send).not.toHaveBeenCalled();
  });
});
