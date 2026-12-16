import { getNews } from '@/services/cms-news-api';
import { type NavigationTreeItem } from '@/types/cms-navigation';

export const NEWS_PAGE_SIZE = 10;

const getNewsListingLoader =
  ({ title, description, lng }: Pick<NavigationTreeItem, 'title' | 'description' | 'lng'>) =>
  async ({ request }: { request: Request }) => {
    const page = Math.max(1, Math.floor(Number(new URL(request.url).searchParams.get('p'))) || 1);
    const news = await getNews(page, NEWS_PAGE_SIZE, lng);
    return { title, description, news };
  };

export type LoaderData = Awaited<ReturnType<ReturnType<typeof getNewsListingLoader>>>;
export default getNewsListingLoader;
