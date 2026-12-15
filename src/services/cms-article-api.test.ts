import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { NavigationTreeItem } from '@/types/cms-navigation';

import {
  getArticlesByErcs,
  getCategoryContent,
  getContentByArticleId,
  getNewestContent,
  searchContent,
} from './cms-article-api';
import { getContentStructureId, getNavigationTreeItems } from './navigation-loader';

// Mock fetch globally
const mockFetch = vi.fn();
globalThis.fetch = mockFetch;

vi.mock('@/services/navigation-loader', () => ({
  getNavigationTreeItems: vi.fn(),
  getContentStructureId: vi.fn(),
}));

const NEWS_STRUCTURE_ID = 31890;
const NOT_NEWS = `contentStructureId ne ${NEWS_STRUCTURE_ID}`;

const fetchedFilter = () => new URL(mockFetch.mock.calls[0][0], 'http://localhost').searchParams.get('filter');

describe('CMS ARTICLE API', () => {
  beforeEach(() => {
    vi.mocked(getContentStructureId).mockReset();
    mockFetch.mockClear();
    mockFetch.mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({}),
      }),
    );
  });

  it('should fetch content by article ID', async () => {
    await getContentByArticleId(123);
    expect(mockFetch).toHaveBeenCalledWith(
      '/ohjaaja/cms/o/headless-delivery/v1.0/structured-contents/123?nestedFields=embeddedTaxonomyCategory',
      expect.any(Object),
    );
  });

  it('should fetch newest content', async () => {
    await getNewestContent();
    const queryParams = new URLSearchParams();
    queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
    queryParams.set('page', `1`);
    queryParams.set('pageSize', `12`);
    queryParams.set('sort', 'dateCreated:desc');

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining(
        '/ohjaaja/cms/o/headless-delivery/v1.0/sites/20117/structured-contents?' + queryParams.toString(),
      ),
      expect.any(Object),
    );
  });

  it('should fetch category content', async () => {
    await getCategoryContent(456, 'dateCreated:desc');
    const queryParams = new URLSearchParams();
    queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
    queryParams.set('page', `1`);
    queryParams.set('pageSize', `500`);
    queryParams.set('sort', 'dateCreated:desc');
    queryParams.set('filter', `taxonomyCategoryIds/any(t:t eq 456)`);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining(
        '/ohjaaja/cms/o/headless-delivery/v1.0/sites/20117/structured-contents?' + queryParams.toString(),
      ),
      expect.any(Object),
    );
  });

  it('should search content', async () => {
    await searchContent('test', ['789'], 1, 10);
    const queryParams = new URLSearchParams();
    queryParams.set('page', `1`);
    queryParams.set('pageSize', `10`);
    queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
    queryParams.set('search', 'test');
    queryParams.set('filter', `taxonomyCategoryIds/any(t:t eq 789)`);

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining(
        '/ohjaaja/cms/o/headless-delivery/v1.0/sites/20117/structured-contents?' + queryParams.toString(),
      ),
      expect.any(Object),
    );
  });

  it('should only fetch the fields needed by the article lists', async () => {
    await getNewestContent();

    const url = new URL(mockFetch.mock.calls[0][0], 'http://localhost');
    expect(url.searchParams.get('fields')?.split(',')).toEqual(
      expect.arrayContaining(['id', 'title', 'contentFields.fieldReference', 'contentFields.contentFieldValue.data']),
    );
  });

  it('should fetch articles by IDs', async () => {
    const mockTreeNavigationTreeItems: NavigationTreeItem[] = [
      {
        name: 'article-1',
        title: 'Article 1',
        description: '',
        path: '',
        lng: 'fi',
        type: 'Article',
        externalReferenceCode: '101',
        articleId: 1001,
        children: [],
        hideFromHomePageNewestCarousel: false,
        hideFromHomePageMostViewedCarousel: false,
        hideFromMainCategoryPageNewestCarousel: false,
        hideFromMainCategoryPageMostViewedCarousel: false,
      },
      {
        name: 'article-2',
        title: 'Article 2',
        description: '',
        path: '',
        lng: 'fi',
        type: 'Article',
        externalReferenceCode: '102',
        articleId: 1002,
        children: [],
        hideFromHomePageNewestCarousel: false,
        hideFromHomePageMostViewedCarousel: false,
        hideFromMainCategoryPageNewestCarousel: false,
        hideFromMainCategoryPageMostViewedCarousel: false,
      },
      {
        name: 'article-2',
        title: 'Article 2',
        description: '',
        path: '',
        lng: 'sv',
        type: 'Article',
        externalReferenceCode: '102',
        articleId: 1002,
        children: [],
        hideFromHomePageNewestCarousel: false,
        hideFromHomePageMostViewedCarousel: false,
        hideFromMainCategoryPageNewestCarousel: false,
        hideFromMainCategoryPageMostViewedCarousel: false,
      },
    ];

    (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
    await getArticlesByErcs(['101', '102']);
    const queryParams = new URLSearchParams();
    queryParams.set('page', `1`);
    queryParams.set('pageSize', `500`);
    queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
    const ids = [1001, 1002].map((id) => `'${id}'`);
    const idFilter = `id in (${ids.join(', ')})`;
    queryParams.set('filter', idFilter);

    mockFetch.mock.calls.forEach((call) => console.log(call[0])); // Debugging line to see the actual URL called

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining(
        '/ohjaaja/cms/o/headless-delivery/v1.0/sites/20117/structured-contents?' + queryParams.toString(),
      ),
      expect.any(Object),
    );
  });

  it.each([
    ['no ERCs are given', []],
    ['none of the ERCs are found in the navigation', ['unknown']],
  ])('should not fetch articles by ERCs when %s', async (_, articleErcs) => {
    (getNavigationTreeItems as Mock).mockReturnValue([]);

    const result = await getArticlesByErcs(articleErcs);

    expect(mockFetch).not.toHaveBeenCalled();
    expect(result.items).toEqual([]);
  });

  describe('news exclusion', () => {
    beforeEach(() => {
      vi.mocked(getContentStructureId).mockImplementation((type) => (type === 'news' ? NEWS_STRUCTURE_ID : undefined));
    });

    it('should leave the news out of the newest content', async () => {
      await getNewestContent();
      expect(fetchedFilter()).toBe(NOT_NEWS);
      expect(getContentStructureId).toHaveBeenCalledWith('news');
    });

    it('should leave the news out of the newest content with the ignored categories', async () => {
      await getNewestContent([1, 2]);
      expect(fetchedFilter()).toBe(`${NOT_NEWS} and taxonomyCategoryIds/any(t:t ne 1 and t ne 2)`);
    });

    it('should leave the news out of the category content', async () => {
      await getCategoryContent(456, 'latest', [7]);
      expect(fetchedFilter()).toBe(
        `taxonomyCategoryIds/any(t:t eq 456) and ${NOT_NEWS} and taxonomyCategoryIds/any(t:t ne 7)`,
      );
    });

    it('should leave the news out of the search results', async () => {
      await searchContent('test', ['789', '790'], 1, 10);
      expect(fetchedFilter()).toBe(`taxonomyCategoryIds/any(t:t eq 789 or t eq 790) and ${NOT_NEWS}`);
    });

    it('should leave the news out of the search results without tags', async () => {
      await searchContent('test', [], 1, 10);
      expect(fetchedFilter()).toBe(NOT_NEWS);
    });

    it('should not filter the articles by ERCs by structure, as they are found in the navigation', async () => {
      (getNavigationTreeItems as Mock).mockReturnValue([
        {
          name: 'article-1',
          title: 'Article 1',
          description: '',
          path: '',
          lng: 'fi',
          type: 'Article',
          externalReferenceCode: '101',
          articleId: 1001,
          children: [],
          hideFromHomePageNewestCarousel: false,
          hideFromHomePageMostViewedCarousel: false,
          hideFromMainCategoryPageNewestCarousel: false,
          hideFromMainCategoryPageMostViewedCarousel: false,
        },
      ] satisfies NavigationTreeItem[]);
      await getArticlesByErcs(['101'], [3]);
      expect(fetchedFilter()).toBe(`id in ('1001') and taxonomyCategoryIds/any(t:t ne 3)`);
    });

    it('should keep the number of fetched items, as the news are left out by the CMS', async () => {
      await getNewestContent();
      const url = new URL(mockFetch.mock.calls[0][0], 'http://localhost');
      expect(url.searchParams.get('pageSize')).toBe('12');
    });

    it('should not filter by structure when the CMS has no news structure', async () => {
      vi.mocked(getContentStructureId).mockReturnValue(undefined);
      await getNewestContent();
      expect(fetchedFilter()).toBeNull();
    });

    it('should fetch the content structure ID for the article lists', async () => {
      await getNewestContent();
      const url = new URL(mockFetch.mock.calls[0][0], 'http://localhost');
      expect(url.searchParams.get('fields')?.split(',')).toContain('contentStructureId');
    });
  });
});
