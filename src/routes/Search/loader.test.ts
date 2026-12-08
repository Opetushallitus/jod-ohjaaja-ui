import { RouterContextProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { searchContent } from '@/services/cms-article-api';

import { SEARCH_PAGE_SIZE } from './constants';
import loader from './loader';

vi.mock('@/services/cms-article-api', () => ({ searchContent: vi.fn() }));
const searchMock = vi.mocked(searchContent);
const load = (query: string) => {
  const url = new URL(`https://example.test/ohjaaja/fi/haku${query}`);
  return loader({
    request: new Request(url),
    params: { lng: 'fi' },
    context: new RouterContextProvider(),
    url,
    pattern: '',
  });
};

beforeEach(() => {
  vi.clearAllMocks();
  searchMock.mockResolvedValue({
    actions: {},
    facets: [],
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: SEARCH_PAGE_SIZE,
    lastPage: 1,
  });
});

describe('search loader', () => {
  it.each(['?q=ab', '?q=', '?q=%20%20%20', '?q=%20ab%20', '?q=ab&t=47796'])(
    'does not request content for a short text query: %s',
    async (query) => {
      const result = await load(query);
      expect(searchMock).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        hasSearched: false,
        showMinLengthError: true,
        data: { items: [], totalCount: 0 },
      });
      expect(result.search).toBe(new URLSearchParams(query).get('q')?.trim());
    },
  );

  it('opens the initial page without searching or showing a validation error', async () => {
    const result = await load('');
    expect(searchMock).not.toHaveBeenCalled();
    expect(result).toMatchObject({ search: '', hasSearched: false, showMinLengthError: false });
  });

  it('trims valid text and preserves tags and pagination', async () => {
    const result = await load('?q=%20abc%20&t=47796&p=2');
    expect(searchMock).toHaveBeenCalledExactlyOnceWith('abc', ['47796'], 2, SEARCH_PAGE_SIZE, 'fi');
    expect(result).toMatchObject({ search: 'abc', hasSearched: true, showMinLengthError: false });
  });

  it('preserves searches from article keyword links without a text query', async () => {
    const result = await load('?t=47796');
    expect(searchMock).toHaveBeenCalledExactlyOnceWith('', ['47796'], 1, SEARCH_PAGE_SIZE, 'fi');
    expect(result).toMatchObject({ hasSearched: true, showMinLengthError: false });
  });
});
