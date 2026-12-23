import { useTranslation } from 'react-i18next';
import { useMatches, type UIMatch } from 'react-router';

import { isLoaderDataRouteHandle } from '@/types/route-handle';

type OhjaajaHandle = {
  title?: string;
  type?: string;
};

const getTitle = (match: UIMatch<unknown, unknown>): string | undefined => {
  const { handle } = match;
  if (isLoaderDataRouteHandle(handle)) {
    return match.loaderData === undefined ? undefined : handle.getBreadcrumbTitle(match.loaderData);
  }
  return (handle as OhjaajaHandle | undefined)?.title;
};

export const useBreadcrumbItems = () => {
  const matches = useMatches();
  const { t } = useTranslation();

  const validMatches = matches.filter((m) => getTitle(m) || m.id === 'root');
  return validMatches
    .map((match, index: number) => {
      const title = getTitle(match);
      const isLast = index === validMatches.length - 1;
      const isRoot = match.id === 'root';

      if (isLast && !title) {
        return;
      }
      return {
        label: isRoot ? t('front-page') : title,
        to: !isLast ? match.pathname : undefined,
      };
    })
    .filter((item) => item !== undefined) as { label: string; to: string | undefined }[];
};
