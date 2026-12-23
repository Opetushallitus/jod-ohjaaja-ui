import { replace } from 'react-router';

import { getNews } from '@/services/cms-news-api';
import { type NavigationTreeItem } from '@/types/cms-navigation';

export const NEWS_PAGE_SIZE = 10;

const getNewsListingLoader =
  ({ title, description, lng }: Pick<NavigationTreeItem, 'title' | 'description' | 'lng'>) =>
  async ({ request }: { request: Request }) => {
    const page = Math.max(1, Math.floor(Number(new URL(request.url).searchParams.get('p'))) || 1);
    const news = await getNews(page, NEWS_PAGE_SIZE, lng);
    // A page past the last one, e.g. after a language change to a language with fewer news, opens the last page.
    // The URL is the listing's own, as there may be several news listings.
    if (page > 1 && page > news.lastPage) {
      const lastPageUrl = new URL(request.url);
      if (news.lastPage > 1) {
        lastPageUrl.searchParams.set('p', `${news.lastPage}`);
      } else {
        lastPageUrl.searchParams.delete('p');
      }
      throw replace(lastPageUrl.href);
    }
    return { title, description, news };
  };

export type LoaderData = Awaited<ReturnType<ReturnType<typeof getNewsListingLoader>>>;
export default getNewsListingLoader;
