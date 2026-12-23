import { getArticlesByErcs } from '@/services/cms-article-api';
import { getNewsByErcs } from '@/services/cms-news-api';
import { getNewsListing } from '@/utils/navigation-paths';

/** The favorite or commented articles and news, each item once: a news item also in the navigation is a news item. */
export const getArticlesAndNewsByErcs = async (ercs: string[], language: string) => {
  const [articles, news] = await Promise.all([
    getArticlesByErcs(ercs),
    // The articles are shown even if the news cannot be fetched
    getNewsListing(language) ? getNewsByErcs(ercs, language).catch(() => []) : [],
  ]);
  const newsErcs = new Set(news.map((item) => item.externalReferenceCode));
  return {
    articles: articles.items.filter((article) => !newsErcs.has(article.externalReferenceCode ?? '')),
    news,
  };
};
