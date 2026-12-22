import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { LangCode } from '@/i18n/config';
import { getContentStructureId, getNavigationTreeItems } from '@/services/navigation-loader';
import { NavigationItemType, NavigationTreeItem } from '@/types/cms-navigation';

import {
  getArticleCategoryTitlePathParts,
  getArticlePath,
  getContentPath,
  getItemPath,
  getMainCategory,
  getMainCategoryPath,
  getNewsListing,
  getNewsListingPath,
  getNewsPath,
} from './navigation-paths';

vi.mock('@/services/navigation-loader', () => ({
  getNavigationTreeItems: vi.fn(),
  getContentStructureId: vi.fn(),
}));

const NEWS_STRUCTURE_ID = 31890;

const createBaseNavigationTreeItem = (
  title: string,
  name: string,
  path: string,
  type: NavigationItemType,
  categoryId: number,
  articleId: number,
  lng: LangCode,
): NavigationTreeItem => {
  return {
    title,
    name,
    path,
    description: '',
    type,
    categoryId,
    articleId,
    externalReferenceCode: articleId ? `article-${articleId}` : `category-${categoryId}`,
    lng,
    children: [],
    hideFromHomePageNewestCarousel: false,
    hideFromHomePageMostViewedCarousel: false,
    hideFromMainCategoryPageNewestCarousel: false,
    hideFromMainCategoryPageMostViewedCarousel: false,
  };
};

const createNavigationTreeItemWithChildren = (
  baseItem: Omit<NavigationTreeItem, 'children'>,
  children: NavigationTreeItem[] = [],
): NavigationTreeItem => {
  return {
    ...baseItem,
    hideFromHomePageNewestCarousel: false,
    hideFromHomePageMostViewedCarousel: false,
    hideFromMainCategoryPageNewestCarousel: false,
    hideFromMainCategoryPageMostViewedCarousel: false,
    children,
  };
};

const mockTreeNavigationTreeItems = [
  createNavigationTreeItemWithChildren(
    createBaseNavigationTreeItem('Category 1', 'category-1', 'fi-category-1', 'CategoryListing', 1, 0, 'fi'),
    [
      createBaseNavigationTreeItem('Article-1', 'article-1', 'fi-article-1', 'Article', 0, 1, 'fi'),
      createBaseNavigationTreeItem('Article-2', 'article-2', 'fi-article-2', 'Article', 0, 2, 'fi'),
    ],
  ),
  createNavigationTreeItemWithChildren(
    createBaseNavigationTreeItem('Category 1', 'category-1', 'en-category-1', 'CategoryListing', 1, 0, 'en'),
    [
      createBaseNavigationTreeItem('Article-1', 'article-1', 'en-article-1', 'Article', 0, 1, 'en'),
      createBaseNavigationTreeItem('Article-2', 'article-2', 'en-article-2', 'Article', 0, 2, 'en'),
    ],
  ),
];

const newsListing = (lng: LangCode, path: string) =>
  createBaseNavigationTreeItem('Ajankohtaista', 'ajankohtaista', path, 'NewsListing', 0, 0, lng);

describe('Navigation Paths Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });
  describe('getArticlePath', () => {
    it('should return the article path', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const articlePath = getArticlePath(2, 'en');
      expect(articlePath).toBe('/en/en-category-1/en-article-2');
    });

    it('should return only language if article is not found', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const articlePath = getArticlePath(3, 'fi');
      expect(articlePath).toBe('/fi/');
    });
  });
  describe('getContentPath', () => {
    it('should return the navigation path of the content', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      expect(getContentPath({ id: 2 }, 'en')).toBe('/en/en-category-1/en-article-2');
    });

    it('should return only the language for content that is not in the navigation', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      expect(getContentPath({ id: 5 }, 'fi')).toBe('/fi/');
    });

    it('links a news item outside the navigation by its ERC', () => {
      (getNavigationTreeItems as Mock).mockReturnValue([newsListing('sv', 'aktuellt')]);
      vi.mocked(getContentStructureId).mockReturnValue(NEWS_STRUCTURE_ID);
      expect(
        getContentPath({ id: 5, externalReferenceCode: 'news-erc', contentStructureId: NEWS_STRUCTURE_ID }, 'sv'),
      ).toBe('/sv/artikkeli/news-erc');
    });

    it('links a news item in the navigation by its path in the navigation', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      vi.mocked(getContentStructureId).mockReturnValue(NEWS_STRUCTURE_ID);
      expect(
        getContentPath({ id: 2, externalReferenceCode: 'article-2', contentStructureId: NEWS_STRUCTURE_ID }, 'en'),
      ).toBe('/en/en-category-1/en-article-2');
    });
  });

  describe('news paths', () => {
    it('finds the news listing in its language, also under another item', () => {
      const parent = createBaseNavigationTreeItem('Parent', 'parent', 'vanhempi', 'CategoryMain', 1, 0, 'fi');
      parent.children = [newsListing('fi', 'ajankohtaista')];
      (getNavigationTreeItems as Mock).mockReturnValue([
        ...mockTreeNavigationTreeItems,
        parent,
        newsListing('sv', 'aktuellt'),
      ]);
      expect(getNewsListingPath('fi')).toBe('/fi/vanhempi/ajankohtaista');
      expect(getNewsListingPath('sv')).toBe('/sv/aktuellt');
      expect(getNewsListingPath('en')).toBeNull();
    });

    it('puts the news under the first news listing when none is the one of the CMS', () => {
      const parent = createBaseNavigationTreeItem('Parent', 'parent', 'vanhempi', 'CategoryMain', 1, 0, 'fi');
      const first = newsListing('fi', 'ajankohtaista');
      parent.children = [first];
      (getNavigationTreeItems as Mock).mockReturnValue([parent, newsListing('fi', 'toinen')]);
      expect(getNewsListing('fi')).toEqual({ item: first, path: '/fi/vanhempi/ajankohtaista' });
    });

    it('puts the news item at its slug in the language under the news listing', () => {
      (getNavigationTreeItems as Mock).mockReturnValue([newsListing('sv', 'aktuellt')]);
      const slug_i18n = { 'fi-FI': 'uusi-palvelu', 'sv-SE': 'ny-tjanst' };
      expect(getNewsPath({ slug_i18n }, 'sv')).toBe('/sv/aktuellt/ny-tjanst');
      // No news listing in Finnish
      expect(getNewsPath({ slug_i18n }, 'fi')).toBeNull();
      // No URL in English
      expect(getNewsPath({ slug_i18n }, 'en')).toBeNull();
    });
  });
  describe('getItemPath', () => {
    it('should return item path', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const itemPath = getItemPath('en', 'Article', 'article-2');
      expect(itemPath).toBe('en-article-2');
    });

    it('should return empty string if item is not found', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const itemPath = getItemPath('en', 'Article', 'article-3');
      expect(itemPath).toBe('');
    });
  });

  describe('getMainCategoryPath', () => {
    it('should return the main category path', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const mainCategoryPath = getMainCategoryPath('fi', 0);
      expect(mainCategoryPath).toBe('fi-category-1');
    });
    it('should return empty string if main category is not found', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const mainCategoryPath = getMainCategoryPath('fi', 1);
      expect(mainCategoryPath).toBe('');
    });
  });

  describe('getMainCategory', () => {
    it('does not count the news listing in the order of the main categories', () => {
      const newsListing = createBaseNavigationTreeItem('News', 'News', 'fi-news', 'NewsListing', 0, 0, 'fi');
      (getNavigationTreeItems as Mock).mockReturnValue([newsListing, ...mockTreeNavigationTreeItems]);
      expect(getMainCategory('fi', 0)).toEqual(mockTreeNavigationTreeItems[0]);
      expect(getMainCategoryPath('fi', 0)).toBe('fi-category-1');
    });

    it('should return the main category', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const mainCategory = getMainCategory('fi', 0);
      expect(mainCategory).toEqual(mockTreeNavigationTreeItems[0]);
    });

    it('should return null if main category is not found', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const mainCategory = getMainCategory('fi', 1);
      expect(mainCategory).toBeNull();
    });
  });

  describe('getArticleCategoryTitlePathParts', () => {
    it('should return the path parts of the article category', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const pathParts = getArticleCategoryTitlePathParts(1, 'fi');
      expect(pathParts).toEqual(['Category 1']);
    });
    it('should return an empty array if article is not found', () => {
      (getNavigationTreeItems as Mock).mockReturnValue(mockTreeNavigationTreeItems);
      const pathParts = getArticleCategoryTitlePathParts(3, 'fi');
      expect(pathParts).toEqual([]);
    });
  });
});
