import { type News, type NewsPage } from '@/types/cms-news';

import { CMSError, fetchFromCMS } from './cms-api';

// The news API of the CMS makes the slugs of the news, the same as in its sitemap, so the UI never builds them

/** Returns undefined for a 404 of the CMS, and throws other errors. */
const undefinedIfNotFound = async <T>(request: Promise<T>): Promise<T | undefined> => {
  try {
    return await request;
  } catch (error) {
    if (error instanceof CMSError && error.status === 404) {
      return undefined;
    }
    throw error;
  }
};

/** Returns a page of the news with a URL in the language, newest published first. */
export const getNews = (page: number, pageSize: number, lang?: string): Promise<NewsPage> => {
  const queryParams = new URLSearchParams();
  queryParams.set('page', `${page}`);
  queryParams.set('pageSize', `${pageSize}`);
  return fetchFromCMS<NewsPage>(`/jod-news?${queryParams}`, lang);
};

/** Returns the news item at the slug in the language, or undefined if there is none. */
export const getNewsBySlug = (slug: string, lang: string): Promise<News | undefined> =>
  undefinedIfNotFound(fetchFromCMS<News>(`/jod-news/by-slug/${encodeURIComponent(slug)}`, lang));

/** The CMS news API takes at most this many ERCs at a time. */
const MAX_ERCS_PER_REQUEST = 100;

/**
 * Returns the news items with the ERCs, leaving out the ERCs of other content, e.g. articles. They are returned
 * whatever their languages are, so some may have no URL in the language.
 */
export const getNewsByErcs = async (ercs: string[], lang?: string): Promise<News[]> => {
  const batches = Array.from({ length: Math.ceil(ercs.length / MAX_ERCS_PER_REQUEST) }, (_, index) =>
    ercs.slice(index * MAX_ERCS_PER_REQUEST, (index + 1) * MAX_ERCS_PER_REQUEST),
  );
  const pages = await Promise.all(
    batches.map((batch) => {
      const queryParams = new URLSearchParams();
      queryParams.set('erc', batch.join(','));
      // With ERCs, the API returns all their news on one page, so there are no further pages to fetch
      return fetchFromCMS<NewsPage>(`/jod-news?${queryParams}`, lang);
    }),
  );
  return pages.flatMap(({ items }) => items).filter((news) => ercs.includes(news.externalReferenceCode));
};

/**
 * Returns the news item with the ERC, or undefined if there is no such news item, e.g. for an article. It is returned
 * whatever its languages are, so it may have no URL in the language.
 */
export const getNewsByErc = async (erc: string, lang?: string): Promise<News | undefined> =>
  (await getNewsByErcs([erc], lang))[0];
