import { replace } from 'react-router';

import { getNews } from '@/services/cms-news-api';
import { type NavigationTreeItem } from '@/types/cms-navigation';
import { getNewsListingPath } from '@/utils/navigation-paths';

export const NEWS_PAGE_SIZE = 10;

const getNewsListingLoader =
  ({ title, description, lng }: Pick<NavigationTreeItem, 'title' | 'description' | 'lng'>) =>
  async ({ request }: { request: Request }) => {
    const page = Math.max(1, Math.floor(Number(new URL(request.url).searchParams.get('p'))) || 1);
    const news = await getNews(page, NEWS_PAGE_SIZE, lng);
    // A page past the last one, e.g. after a language change to a language with fewer news, opens the last page
    const newsListingPath = getNewsListingPath(lng);
    if (page > 1 && page > news.lastPage && newsListingPath) {
      throw replace(news.lastPage > 1 ? `${newsListingPath}?p=${news.lastPage}` : newsListingPath);
    }
    return { title, description, news };
  };

export type LoaderData = Awaited<ReturnType<ReturnType<typeof getNewsListingLoader>>>;
export default getNewsListingLoader;
