import { LoaderFunction } from 'react-router';

import { getMostViewedArtikkeliErcs } from '@/api/artikkelinKatselu';
import { getBestMatchingArticles } from '@/api/kiinnostukset';
import { components } from '@/api/schema';
import i18n, { LangCode } from '@/i18n/config';
import { getArticlesByErcs, getNewestContent } from '@/services/cms-article-api';
import { getNews } from '@/services/cms-news-api';
import { getNavigationTreeItems } from '@/services/navigation-loader';
import { type StructuredContent } from '@/types/cms-content';
import { deferred } from '@/utils/deferred';
import { getExcludedCategoryIds } from '@/utils/navigation';
import { getNewsListingPath } from '@/utils/navigation-paths';

const NEWS_COUNT = 3;

const loader = (({ context }) => {
  const isLoggedIn = !!context;
  const language = i18n.language;

  const navigationItems = getNavigationTreeItems();
  const excludeCategoriesFromNewestContent = getExcludedCategoryIds(
    navigationItems,
    'hideFromHomePageNewestCarousel',
    language as LangCode,
  );
  const excludeCategoriesFromMostViewedContent = getExcludedCategoryIds(
    navigationItems,
    'hideFromHomePageMostViewedCarousel',
    language as LangCode,
  );

  // The content is not awaited, so that the page can be rendered while the carousels are still loading.
  const newestContent = deferred(getNewestContent(excludeCategoriesFromNewestContent).then(({ items }) => items));
  const mostViewedContent = deferred(
    getMostViewedArtikkeliErcs().then(async (articleErcs) => {
      const articles = await getArticlesByErcs(articleErcs, excludeCategoriesFromMostViewedContent);
      return articleErcs
        .map((erc) => articles.items.find((article) => article.externalReferenceCode === erc))
        .filter((a): a is StructuredContent => !!a);
    }),
  );
  const bestMatchingContent = deferred(isLoggedIn ? getBestMatchingArticles() : Promise.resolve([]));

  const news = getNewsListingPath(language)
    ? deferred(getNews(1, NEWS_COUNT, language).then(({ items }) => items))
    : null;

  return { newestContent, mostViewedContent, bestMatchingContent, news, isLoggedIn };
}) satisfies LoaderFunction<components['schemas']['OhjaajaCsrfDto'] | null>;

export type LoaderData = Awaited<ReturnType<typeof loader>>;
export default loader;
