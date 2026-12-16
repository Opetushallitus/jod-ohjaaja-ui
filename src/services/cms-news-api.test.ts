import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getNews } from './cms-news-api';
import { getContentStructureId } from './navigation-loader';

const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

vi.mock('@/services/navigation-loader', () => ({
  getContentStructureId: vi.fn(),
}));

const fetchedUrl = () => new URL(mockFetch.mock.calls[0][0], 'http://localhost');

describe('CMS NEWS API', () => {
  beforeEach(() => {
    vi.mocked(getContentStructureId).mockReset();
    mockFetch.mockReset();
    mockFetch.mockResolvedValue({ ok: true, json: () => Promise.resolve({ items: [] }) });
  });

  it('fetches a page of the news, newest published first', async () => {
    vi.mocked(getContentStructureId).mockReturnValue(31890);

    await getNews(3, 10, 'sv');

    expect(getContentStructureId).toHaveBeenCalledWith('news');
    const url = fetchedUrl();
    expect(url.pathname).toBe('/ohjaaja/cms/o/headless-delivery/v1.0/sites/20117/structured-contents');
    expect(url.searchParams.get('filter')).toBe('contentStructureId eq 31890');
    expect(url.searchParams.get('sort')).toBe('datePublished:desc');
    expect(url.searchParams.get('flatten')).toBe('true');
    expect(url.searchParams.get('page')).toBe('3');
    expect(url.searchParams.get('pageSize')).toBe('10');
    expect(url.searchParams.get('fields')?.split(',')).toContain('datePublished');
    expect(mockFetch.mock.calls[0][1].headers['Accept-Language']).toBe('sv-SE');
  });

  it('returns an empty page without fetching when the CMS has no news structure', async () => {
    vi.mocked(getContentStructureId).mockReturnValue(undefined);

    const news = await getNews(1, 10);

    expect(mockFetch).not.toHaveBeenCalled();
    expect(news).toMatchObject({ items: [], totalCount: 0, page: 1, pageSize: 10 });
  });
});
