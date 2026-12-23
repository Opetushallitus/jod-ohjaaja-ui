import React from 'react';
import { useTranslation } from 'react-i18next';
import { Await } from 'react-router';

import { Button } from '@jod/design-system';
import { JodArrowRight } from '@jod/design-system/icons';

import { NewsItem } from '@/components/NewsItem/NewsItem';
import { type News } from '@/types/cms-news';
import { getNewsListing } from '@/utils/navigation-paths';
import { getLinkTo } from '@/utils/routeUtils';

/** The column classes of the card, given to the card to render. */
type RenderCard = (className: string) => React.ReactNode;

const CARD_ALONE_CLASS_NAME = 'col-span-3 lg:col-span-2';
const CARD_BESIDE_CLASS_NAME = 'col-span-3 content-end lg:col-span-1';

const NewsFeedLayout = ({ children, renderCard }: { children: React.ReactNode; renderCard: RenderCard }) => (
  <div className="col-span-3 grid grid-cols-3 gap-6 xl:gap-7" data-testid="news-feed">
    <div className="col-span-3 lg:col-span-2">{children}</div>
    {renderCard(CARD_BESIDE_CLASS_NAME)}
  </div>
);

const NewsFeedSkeleton = ({ title, renderCard }: { title: string; renderCard: RenderCard }) => (
  <NewsFeedLayout renderCard={renderCard}>
    <div aria-busy="true" data-testid="news-feed-skeleton">
      <h2 className="mb-5 text-heading-2-mobile sm:text-heading-2">{title}</h2>
      <div className="flex flex-col gap-5 rounded bg-white p-6" aria-hidden="true">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="animate-pulse flex flex-col gap-2">
            <div className="w-20 h-4 rounded bg-bg-gray-2" />
            <div className="h-6 w-4/5 rounded bg-bg-gray-2" />
            <div className="h-4 rounded bg-bg-gray-2" />
          </div>
        ))}
      </div>
    </div>
  </NewsFeedLayout>
);

interface NewsFeedProps {
  /** The newest news, or null when there is no news listing, e.g. while the NEWS feature is off. */
  news: Promise<News[]> | null;
  /** The card shown beside the news, or alone when there are none. */
  renderCard: RenderCard;
}

/** The newest news on the home page with a link to the news listing. */
export const NewsFeed = ({ news, renderCard }: NewsFeedProps) => {
  const {
    t,
    i18n: { language },
  } = useTranslation();
  const newsListing = getNewsListing(language);

  if (!news || !newsListing) {
    return renderCard(CARD_ALONE_CLASS_NAME);
  }

  const { item, path } = newsListing;
  return (
    <React.Suspense fallback={<NewsFeedSkeleton title={item.title} renderCard={renderCard} />}>
      {/* The news are left out after an error, like when there are none */}
      <Await resolve={news} errorElement={renderCard(CARD_ALONE_CLASS_NAME)}>
        {(resolvedNews: News[]) =>
          resolvedNews.length === 0 ? (
            renderCard(CARD_ALONE_CLASS_NAME)
          ) : (
            <NewsFeedLayout renderCard={renderCard}>
              <h2 className="mb-5 text-heading-2-mobile sm:text-heading-2" data-testid="news-feed-title">
                {item.title}
              </h2>
              <div className="flex flex-col gap-5 rounded bg-white p-6">
                <ul className="flex flex-col" data-testid="news-feed-list">
                  {resolvedNews.map((newsItem) => (
                    <li
                      key={newsItem.id}
                      className="border-b border-border-gray py-5 first:pt-0 last:border-b-0 last:pb-0"
                    >
                      <NewsItem news={newsItem} language={language} headingLevel="h3" />
                    </li>
                  ))}
                </ul>
                <Button
                  label={t('home.all-news')}
                  linkComponent={getLinkTo(path)}
                  variant="gray"
                  serviceVariant="ohjaaja"
                  icon={<JodArrowRight aria-hidden />}
                  iconSide="right"
                  className="w-fit lg:self-end"
                  testId="news-feed-listing-link"
                />
              </div>
            </NewsFeedLayout>
          )
        }
      </Await>
    </React.Suspense>
  );
};
