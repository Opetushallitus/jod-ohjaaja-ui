import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getNews, getNewsByErc, getNewsByErcs, getNewsBySlug } from './cms-news-api';

const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

const fetchedUrl = () => new URL(mockFetch.mock.calls[0][0], 'http://localhost');
const respond = (body: unknown) => mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve(body) });

const news = {
  id: 7,
  externalReferenceCode: 'news-erc',
  title: 'Ny tjänst',
  ingress: 'Ingress',
  datePublished: '2026-12-01T08:00:00Z',
  slug_i18n: { 'fi-FI': 'uusi-palvelu', 'sv-SE': 'ny-tjanst' },
};

describe('CMS news API', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('fetches a page of the news in the language', async () => {
    const page = { items: [news], page: 3, pageSize: 10, totalCount: 21, lastPage: 3 };
    respond(page);

    expect(await getNews(3, 10, 'sv')).toEqual(page);

    const url = fetchedUrl();
    expect(url.pathname).toBe('/ohjaaja/cms/o/jod-news');
    expect(url.searchParams.get('page')).toBe('3');
    expect(url.searchParams.get('pageSize')).toBe('10');
    expect(mockFetch.mock.calls[0][1].headers['Accept-Language']).toBe('sv-SE');
  });

  describe('getNewsBySlug', () => {
    it('finds the news item at the slug in the language', async () => {
      respond(news);

      expect(await getNewsBySlug('ny-tjanst', 'sv')).toEqual(news);

      expect(fetchedUrl().pathname).toBe('/ohjaaja/cms/o/jod-news/by-slug/ny-tjanst');
      expect(mockFetch.mock.calls[0][1].headers['Accept-Language']).toBe('sv-SE');
    });

    it('encodes the slug', async () => {
      respond(news);
      await getNewsBySlug('a/b?c', 'fi');
      expect(mockFetch.mock.calls[0][0]).toBe('/ohjaaja/cms/o/jod-news/by-slug/a%2Fb%3Fc');
    });

    it('returns undefined for an unknown slug', async () => {
      mockFetch.mockResolvedValue({ ok: false, status: 404, statusText: 'Not Found' });
      expect(await getNewsBySlug('tuntematon', 'fi')).toBeUndefined();
    });

    it('rejects when the CMS fails', async () => {
      mockFetch.mockResolvedValue({ ok: false, status: 500, statusText: 'Internal Server Error' });
      await expect(getNewsBySlug('ny-tjanst', 'sv')).rejects.toThrow('CMS API error: Internal Server Error');
    });
  });

  describe('getNewsByErcs', () => {
    it('fetches the news with the ERCs in the language', async () => {
      respond({ items: [news], page: 1, pageSize: 1, totalCount: 1, lastPage: 1 });

      expect(await getNewsByErcs(['news-erc', 'article-erc'], 'sv')).toEqual([news]);

      expect(fetchedUrl().searchParams.get('erc')).toBe('news-erc,article-erc');
      expect(mockFetch.mock.calls[0][1].headers['Accept-Language']).toBe('sv-SE');
    });

    it('fetches more than 100 ERCs in batches', async () => {
      respond({ items: [news], page: 1, pageSize: 1, totalCount: 1, lastPage: 1 });
      const ercs = Array.from({ length: 101 }, (_, index) => (index === 100 ? 'news-erc' : `erc-${index}`));

      await getNewsByErcs(ercs, 'fi');

      const batches = mockFetch.mock.calls.map(([url]) =>
        new URL(url, 'http://localhost').searchParams.get('erc')!.split(','),
      );
      expect(batches.map((batch) => batch.length)).toEqual([100, 1]);
      expect(batches[1]).toEqual(['news-erc']);
    });

    it('fetches nothing without ERCs', async () => {
      expect(await getNewsByErcs([], 'fi')).toEqual([]);
      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe('getNewsByErc', () => {
    it('finds the news item with the ERC', async () => {
      respond({ items: [news], page: 1, pageSize: 1, totalCount: 1, lastPage: 1 });

      expect(await getNewsByErc('news-erc', 'fi')).toEqual(news);

      const url = fetchedUrl();
      expect(url.pathname).toBe('/ohjaaja/cms/o/jod-news');
      expect(url.searchParams.get('erc')).toBe('news-erc');
    });

    it('returns undefined for content that is not a news item', async () => {
      respond({ items: [], page: 1, pageSize: 1, totalCount: 0, lastPage: 1 });
      expect(await getNewsByErc('article-erc', 'fi')).toBeUndefined();
    });
  });
});
