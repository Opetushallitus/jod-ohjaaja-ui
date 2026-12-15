import { LangCode } from '@/i18n/config';

export const NavigationItemTypeArray = [
  'Article',
  'CategoryListing',
  'CategoryMain',
  'NewsListing',
  'StudyProgramsListing',
] as const;
export type NavigationItemType = (typeof NavigationItemTypeArray)[number];
export const isNavigationItemType = (value: unknown): value is NavigationItemType =>
  value !== undefined && typeof value === 'string' && NavigationItemTypeArray.includes(value as NavigationItemType);

export interface CMSNavigationItemLocalization {
  'fi-FI': string;
  'en-US': string;
  'sv-SE': string;
}

export interface CMSNavigationItem {
  id: number;
  name: string;
  name_i18n: CMSNavigationItemLocalization;
  /** URL path segment built by the CMS from name */
  slug: string;
  /** URL path segments built by the CMS from name_i18n, missing for languages without a name */
  slug_i18n: Partial<CMSNavigationItemLocalization>;
  description: string;
  description_i18n: CMSNavigationItemLocalization;
  hideFromHomePageNewestCarousel: boolean;
  hideFromHomePageMostViewedCarousel: boolean;
  hideFromMainCategoryPageNewestCarousel: boolean;
  hideFromMainCategoryPageMostViewedCarousel: boolean;
  type: NavigationItemType;
  articleId: number | null;
  categoryId: number | null;
  externalReferenceCode?: string;
  parentNavigationId: number;
  children: CMSNavigationItem[];
}
/** External reference codes of the CMS content structures, by the content type they tell. */
export const CONTENT_STRUCTURE_ERCS = {
  article: 'jod-ohjaaja-cms-article',
  news: 'jod-ohjaaja-cms-news',
  studyProgram: 'ohjaaja-study-program',
} as const;
export type ContentType = keyof typeof CONTENT_STRUCTURE_ERCS;

export interface CMSNavigationMenu {
  id: number;
  siteId: number;
  navigationItems: CMSNavigationItem[];
  /** IDs of the content structures by their external reference codes, without the ones that do not exist */
  contentStructures: Partial<Record<string, number>>;
}

export interface NavigationTreeItem {
  title: string;
  name: string;
  path: string;
  description: string;
  hideFromHomePageNewestCarousel: boolean;
  hideFromHomePageMostViewedCarousel: boolean;
  hideFromMainCategoryPageNewestCarousel: boolean;
  hideFromMainCategoryPageMostViewedCarousel: boolean;
  type: NavigationItemType;
  children: NavigationTreeItem[];
  categoryId?: number;
  articleId?: number;
  externalReferenceCode?: string;
  lng: LangCode;
}

export interface RouteMatchHandle {
  type: NavigationItemType;
  title: string;
  description: string;
}

export const isRouteMatchHandle = (value: unknown): value is RouteMatchHandle =>
  value !== null && value !== undefined && typeof value === 'object' && 'type' in value && 'title' in value;
