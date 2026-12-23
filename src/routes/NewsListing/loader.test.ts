import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getNews } from '@/services/cms-news-api';

import getNewsListingLoader, { NEWS_PAGE_SIZE } from './loader';

vi.mock('@/services/cms-news-api', () => ({ getNews: vi.fn() }));

const load = (query: string, path = '/ohjaaja/fi/ajankohtaista') =>
  getNewsListingLoader({ title: 'Ajankohtaista', description: '<p>Kuvaus</p>', lng: 'fi' })({
    request: new Request(`https://example.test${path}${query}`),
  });

describe('news listing loader', () => {
  beforeEach(() => {
    vi.mocked(getNews).mockReset();
    vi.mocked(getNews).mockResolvedValue({
      items: [],
      lastPage: 1,
      page: 1,
      pageSize: NEWS_PAGE_SIZE,
      totalCount: 0,
    });
  });

  it('loads the first page by default, in the language of the route', async () => {
    const result = await load('');
    expect(getNews).toHaveBeenCalledWith(1, NEWS_PAGE_SIZE, 'fi');
    expect(result).toMatchObject({ title: 'Ajankohtaista', description: '<p>Kuvaus</p>' });
  });

  it('loads the page given in the URL', async () => {
    vi.mocked(getNews).mockResolvedValue({ items: [], lastPage: 5, page: 3, pageSize: NEWS_PAGE_SIZE, totalCount: 45 });
    await load('?p=3');
    expect(getNews).toHaveBeenCalledWith(3, NEWS_PAGE_SIZE, 'fi');
  });

  it.each(['?p=0', '?p=-2', '?p=abc'])('loads the first page for an invalid page: %s', async (query) => {
    await load(query);
    expect(getNews).toHaveBeenCalledWith(1, NEWS_PAGE_SIZE, 'fi');
  });

  it.each([
    [3, 'https://example.test/ohjaaja/fi/toinen?p=3'],
    [1, 'https://example.test/ohjaaja/fi/toinen'],
  ])('redirects a page past the last one to the last page: %i', async (lastPage, location) => {
    vi.mocked(getNews).mockResolvedValue({
      items: [],
      lastPage,
      page: 5,
      pageSize: NEWS_PAGE_SIZE,
      totalCount: lastPage * NEWS_PAGE_SIZE,
    });

    // Another news listing than the one the CMS manages stays on its own URL
    const response = await load('?p=5', '/ohjaaja/fi/toinen').catch((error: unknown) => error);

    expect(response).toBeInstanceOf(Response);
    expect((response as Response).headers.get('Location')).toBe(location);
  });
});
