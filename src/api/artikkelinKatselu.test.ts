import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  addArtikkelinKatselu,
  getMostRecentViewedArtikkeliErcs,
  getMostViewedArtikkeliErcs,
} from './artikkelinKatselu';
import { client } from './client';

vi.mock('./client', () => ({
  client: {
    GET: vi.fn(),
    POST: vi.fn(),
  },
}));

describe('artikkelinKatselu', () => {
  beforeEach(() => {
    vi.mocked(client.GET)
      .mockReset()
      .mockResolvedValue({ data: { sisalto: ['a'] }, error: undefined } as never);
  });

  it('should get only the most viewed articles, not the news', async () => {
    expect(await getMostViewedArtikkeliErcs(['a', 'b'])).toEqual(['a']);

    expect(client.GET).toHaveBeenCalledWith(
      '/api/artikkeli/katselu/katsotuimmat',
      expect.objectContaining({
        params: { query: { filterByArtikkeliErcs: ['a', 'b'], tyyppi: ['ARTIKKELI'], koko: 30 } },
      }),
    );
  });

  it('should get only the recently viewed articles, not the news', async () => {
    expect(await getMostRecentViewedArtikkeliErcs()).toEqual({ sisalto: ['a'] });

    expect(client.GET).toHaveBeenCalledWith(
      '/api/artikkeli/viimeksi-katsellut',
      expect.objectContaining({ params: { query: { tyyppi: ['ARTIKKELI'] } } }),
    );
  });

  it('should show the content even if its view cannot be recorded', async () => {
    vi.mocked(client.POST).mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(addArtikkelinKatselu('a')).resolves.toBeUndefined();
  });
});
