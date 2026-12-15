import { isFeatureEnabled } from '@/api/features';
import { supportedLanguageCodes } from '@/i18n/config';
import {
  CMSNavigationItem,
  CMSNavigationMenu,
  CONTENT_STRUCTURE_ERCS,
  type ContentType,
  NavigationTreeItem,
} from '@/types/cms-navigation';
import { getNavigationItems } from '@/utils/navigation';

import { getNavigations } from './cms-navigation-api';

let navigationItems: NavigationTreeItem[] = [];
let contentStructures: CMSNavigationMenu['contentStructures'] = {};

/** Leaves out the news listing and everything under it while the NEWS feature is off. */
const withoutNewsListing = (items: CMSNavigationItem[]): CMSNavigationItem[] =>
  items
    .filter((item) => item.type !== 'NewsListing')
    .map((item) => ({ ...item, children: withoutNewsListing(item.children) }));

export const loadNavigation = async () => {
  if (navigationItems.length > 0) return;

  const [navigationMenu, newsEnabled]: [CMSNavigationMenu, boolean] = await Promise.all([
    getNavigations(),
    isFeatureEnabled('NEWS'),
  ]);
  const cmsNavigationItems = newsEnabled
    ? navigationMenu.navigationItems
    : withoutNewsListing(navigationMenu.navigationItems);

  contentStructures = navigationMenu.contentStructures ?? {};
  navigationItems = supportedLanguageCodes.flatMap((lng) =>
    cmsNavigationItems.map((navigationItem) => getNavigationItems(navigationItem, lng)),
  );
};

const assertNavigationLoaded = () => {
  if (navigationItems.length === 0) {
    throw new Error('Navigation has not been loaded yet. Call loadNavigation() first.');
  }
};

export const getNavigationTreeItems = (): readonly NavigationTreeItem[] => {
  assertNavigationLoaded();
  return navigationItems;
};

/** The ID of the content structure of the given content type, or undefined if the CMS does not have it. */
export const getContentStructureId = (type: ContentType): number | undefined => {
  assertNavigationLoaded();
  return contentStructures[CONTENT_STRUCTURE_ERCS[type]];
};
