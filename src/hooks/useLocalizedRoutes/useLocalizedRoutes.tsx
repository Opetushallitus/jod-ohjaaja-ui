import { type TFunction } from 'i18next';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { generatePath, useMatches, useParams, useSearchParams } from 'react-router';

import { LangCode } from '@/i18n/config';
import { isNavigationItemType } from '@/types/cms-navigation';
import { isLoaderDataRouteHandle } from '@/types/route-handle';
import { getItemPath } from '@/utils/navigation-paths';

const getRouteSegment = (id: string, lng: string, t: TFunction): string | undefined => {
  if (id === 'root') {
    return lng;
  }
  const pathParts = id.split('|');
  if (pathParts.length < 2) {
    return undefined;
  }
  if (pathParts.length === 2) {
    // Replace path parameters with translations
    return pathParts[0].replace(/{([^{}]*)}/g, (_m, translationKey: string) => t(translationKey, { lng }));
  }
  const [type, name] = pathParts;
  return isNavigationItemType(type) ? getItemPath(lng as LangCode, type, name) : undefined;
};

export const useLocalizedRoutes = () => {
  const matches = useMatches();
  const params = useParams();
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();

  // Generate localized path in given language
  const generateLocalizedPath = React.useCallback(
    (lng: string) => {
      const pathnameParts: string[] = [];
      for (const match of matches) {
        const { id, handle } = match;
        if (isLoaderDataRouteHandle(handle)) {
          const segment =
            match.loaderData === undefined ? null : handle.getLocalizedPathSegment(lng as LangCode, match.loaderData);
          if (segment === null) {
            // The page is not in the language: open the page above it, without the query of this page
            return generatePath(`/${pathnameParts.join('/')}`, params);
          }
          pathnameParts.push(segment);
        } else {
          const segment = getRouteSegment(id, lng, t);
          if (segment !== undefined) {
            pathnameParts.push(segment);
          }
        }
      }

      const path = generatePath(`/${pathnameParts.join('/')}`, params);

      // Append current query parameters if any exist
      const queryString = searchParams.toString();
      if (queryString) {
        return `${path}?${queryString}`;
      }

      return path;
    },
    [matches, params, searchParams, t],
  );

  return { generateLocalizedPath };
};
