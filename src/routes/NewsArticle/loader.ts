import { data, type LoaderFunction } from 'react-router';

import { addArtikkelinKatselu } from '@/api/artikkelinKatselu';
import { components } from '@/api/schema';
import { CMSError } from '@/services/cms-api';
import { getContentByArticleId } from '@/services/cms-article-api';
import { getNewsBySlug } from '@/services/cms-news-api';
import { type NavigationTreeItem } from '@/types/cms-navigation';
import { type LoaderDataRouteHandle } from '@/types/route-handle';
import { getLocale } from '@/utils/navigation';

/** Loads the news item at its slug from the news API of the CMS and its content from headless delivery. */
const getNewsArticleLoader = ({ title: newsListingTitle, lng }: Pick<NavigationTreeItem, 'title' | 'lng'>) =>
  (async ({ params: { newsSlug } }) => {
    try {
      const found = newsSlug ? await getNewsBySlug(newsSlug, lng) : undefined;
      if (!found) {
        throw data(null, { status: 404 });
      }
      const [news] = await Promise.all([
        getContentByArticleId(found.id, lng),
        addArtikkelinKatselu(found.externalReferenceCode),
      ]);
      return { news, slugs: found.slug_i18n, newsListingTitle };
    } catch (error) {
      // Headless delivery may no longer give a news item that the news API still has cached, e.g. an expired one
      if (error instanceof CMSError && (error.status === 403 || error.status === 404)) {
        throw data(null, { status: 404 });
      }
      throw error;
    }
  }) satisfies LoaderFunction<components['schemas']['OhjaajaCsrfDto'] | null>;

export type LoaderData = Awaited<ReturnType<ReturnType<typeof getNewsArticleLoader>>>;

/** Without a slug in a language, e.g. when not translated into it, the language change opens the news listing. */
export const newsArticleHandle: LoaderDataRouteHandle<LoaderData> = {
  getBreadcrumbTitle: ({ news }) => news.title,
  getLocalizedPathSegment: (lng, { slugs }) => slugs[getLocale(lng)] || null,
};

export default getNewsArticleLoader;
