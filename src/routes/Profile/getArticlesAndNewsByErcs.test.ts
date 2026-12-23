import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getArticlesByErcs } from '@/services/cms-article-api';
import { getNewsByErcs } from '@/services/cms-news-api';
import { type StructuredContent, type StructuredContentPage } from '@/types/cms-content';
import { type News } from '@/types/cms-news';
import { getNewsListing } from '@/utils/navigation-paths';

import { getArticlesAndNewsByErcs } from './getArticlesAndNewsByErcs';

vi.mock('@/services/cms-article-api', () => ({ getArticlesByErcs: vi.fn() }));
vi.mock('@/services/cms-news-api', () => ({ getNewsByErcs: vi.fn() }));
vi.mock('@/utils/navigation-paths', () => ({ getNewsListing: vi.fn() }));

const article = (erc: string) => ({ id: 1, title: erc, externalReferenceCode: erc }) as StructuredContent;
const news = (erc: string) => ({ id: 2, title: erc, externalReferenceCode: erc }) as News;

describe('getArticlesAndNewsByErcs', () => {
  beforeEach(() => {
    vi.mocked(getArticlesByErcs).mockResolvedValue({
      items: [article('article'), article('news')],
    } as StructuredContentPage);
    vi.mocked(getNewsByErcs)
      .mockReset()
      .mockResolvedValue([news('news')]);
    vi.mocked(getNewsListing).mockReturnValue({ item: {} as never, path: '/fi/ajankohtaista' });
  });

  it('shows a news item that is also in the navigation only once, as a news item', async () => {
    const { articles, news: newsItems } = await getArticlesAndNewsByErcs(['article', 'news'], 'fi');

    expect(articles.map((item) => item.externalReferenceCode)).toEqual(['article']);
    expect(newsItems.map((item) => item.externalReferenceCode)).toEqual(['news']);
    expect(getNewsByErcs).toHaveBeenCalledWith(['article', 'news'], 'fi');
  });

  it('shows the articles when the news cannot be fetched', async () => {
    vi.mocked(getNewsByErcs).mockRejectedValue(new Error('CMS API error'));

    const { articles, news: newsItems } = await getArticlesAndNewsByErcs(['article', 'news'], 'fi');

    expect(articles).toHaveLength(2);
    expect(newsItems).toEqual([]);
  });

  it('does not fetch the news without a news listing', async () => {
    vi.mocked(getNewsListing).mockReturnValue(null);

    expect((await getArticlesAndNewsByErcs(['news'], 'fi')).news).toEqual([]);
    expect(getNewsByErcs).not.toHaveBeenCalled();
  });
});
