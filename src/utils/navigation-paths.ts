import { generatePath } from 'react-router';

import i18n from '@/i18n/config';
import { getNavigationTreeItems } from '@/services/navigation-loader';
import { type StructuredContent } from '@/types/cms-content';
import { NavigationItemType, NavigationTreeItem } from '@/types/cms-navigation';
import { type News } from '@/types/cms-news';
import { getContentType } from '@/utils/cms';
import { getLocale } from '@/utils/navigation';

/*
 * Returns the path of the article with the given ID in the given language.
 * If the article is not found, the function should return the language path.
 */
export const getArticlePath = (articleId: number, lng: string): string => {
  const navigationItems = getNavigationTreeItems();

  const path =
    navigationItems
      .filter((item) => item.lng === lng)
      .map((item) => findArticlePath(item, articleId, lng))
      .find((path) => path !== null) ?? '';

  return `/${lng}/${path}`;
};

/** The ERC of the news listing that the CMS manages and puts the news under, e.g. in its sitemap. */
export const NEWS_LISTING_ERC = 'jod-ohjaaja-cms-navigation-news';

/*
 * Returns the news listing in the given language with its path, or null if there is none, e.g. while the NEWS feature
 * is off. It is the one the CMS manages, as in its sitemap, or without it the first one.
 */
export const getNewsListing = (lng: string): { item: NavigationTreeItem; path: string } | null => {
  const findInLanguage = (matches: (item: NavigationTreeItem) => boolean) =>
    getNavigationTreeItems()
      .filter((item) => item.lng === lng)
      .map((item) => findItemWithPath(item, matches))
      .find((found) => found !== null);
  const found =
    findInLanguage((item) => isNewsListing(item) && item.externalReferenceCode === NEWS_LISTING_ERC) ??
    findInLanguage(isNewsListing);
  return found ? { item: found.item, path: `/${lng}/${found.path}` } : null;
};

/* Returns the path of the news listing in the given language, e.g. /fi/ajankohtaista, or null if there is none. */
export const getNewsListingPath = (lng: string): string | null => getNewsListing(lng)?.path ?? null;

/* Returns the path of the news item in the given language, or null without its slug in it or a news listing. */
export const getNewsPath = (news: Pick<News, 'slug_i18n'>, lng: string): string | null => {
  const slug = news.slug_i18n[getLocale(lng)];
  const newsListingPath = slug ? getNewsListingPath(lng) : null;
  return newsListingPath ? `${newsListingPath}/${slug}` : null;
};

/*
 * Returns the path of the content in the navigation, or the language path if it is not found. A news item outside the
 * navigation is linked by its ERC, as only the news API of the CMS knows its URL.
 */
export const getContentPath = (
  content: Pick<StructuredContent, 'id' | 'externalReferenceCode' | 'contentStructureId'>,
  lng: string,
): string => {
  const articlePath = getArticlePath(content.id ?? 0, lng);
  return articlePath === `/${lng}/` && getContentType(content) === 'news' && content.externalReferenceCode
    ? generatePath(`/${lng}/${i18n.t('slugs.article.short', { lng })}`, { articleErc: content.externalReferenceCode })
    : articlePath;
};

/*
 * Returns the path of the item with the given type and name in the given language.
 * If the item is not found, the function should return an empty string.
 */
export const getItemPath = (lng: string, type: NavigationItemType, name: string): string => {
  const navigationItems = getNavigationTreeItems();

  return (
    navigationItems
      .filter((item) => item.lng === lng)
      .map((item) => findItemPath(item, type, name))
      .find((path) => path !== null) ?? ''
  );
};

/** The news listing is a top-level navigation item but not a main category, so it does not count in their order. */
const isNewsListing = (item: NavigationTreeItem) => item.type === 'NewsListing';

/*
 * Returns the path of the main category in the given language and order, not counting the news listing.
 * If the category is not found, the function should return an empty string.
 */
export const getMainCategoryPath = (lng: string, order: number): string => getMainCategory(lng, order)?.path ?? '';

/**
 * Get the main category of the navigation tree
 * @param lng The language code
 * @param order The order of the category
 * @returns The main category or null if not found
 */
export const getMainCategory = (lng: string, order: number): NavigationTreeItem | null => {
  const navigationItems = getNavigationTreeItems();
  const item = navigationItems
    .filter((item) => item.lng === lng && !isNewsListing(item))
    .find((_, index) => index === order);
  if (item) {
    return {
      ...item,
    };
  }
  return null;
};

/**
 * Get the path parts of the article category with the given ID in the given language.
 * If the article is not found, the function should return an empty array.
 * @param articleId The ID of the article
 * @param lng The language code
 * @returns The path parts of the article category or an empty array if not found
 */
export const getArticleCategoryTitlePathParts = (articleId: number, lng: string): string[] => {
  const navigationItems = getNavigationTreeItems();

  for (const item of navigationItems) {
    if (item.lng === lng) {
      const path = findArticleCategoryTitlePath(item, articleId);
      if (path.length > 0) {
        return path;
      }
    }
  }

  return [];
};

const findArticlePath = (item: NavigationTreeItem, articleId: number, lng: string): string | null => {
  if (item.articleId === articleId && item.lng === lng) {
    return item.path;
  }

  for (const child of item.children) {
    const path = findArticlePath(child, articleId, lng);
    if (path) {
      return `${item.path}/${path}`;
    }
  }

  return null;
};

/** The first item that matches, from the given item down, with its full path, or null if none matches. */
const findItemWithPath = (
  item: NavigationTreeItem,
  matches: (item: NavigationTreeItem) => boolean,
): { item: NavigationTreeItem; path: string } | null => {
  if (matches(item)) {
    return { item, path: item.path };
  }

  for (const child of item.children) {
    const found = findItemWithPath(child, matches);
    if (found) {
      return { item: found.item, path: `${item.path}/${found.path}` };
    }
  }

  return null;
};

const findItemPath = (item: NavigationTreeItem, type: NavigationItemType, name: string): string | null => {
  if (item.type === type && item.name === name) {
    return item.path;
  }

  for (const child of item.children) {
    const path = findItemPath(child, type, name);
    if (path) {
      return path;
    }
  }

  return null;
};

const findArticleCategoryTitlePath = (item: NavigationTreeItem, articleId: number): string[] => {
  for (const child of item.children) {
    if (child.articleId === articleId) {
      return [item.title];
    }
    const path = findArticleCategoryTitlePath(child, articleId);
    if (path.length > 0) {
      return [item.title, ...path];
    }
  }

  return [];
};
