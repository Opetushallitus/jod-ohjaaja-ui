import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@jod/design-system';

import { NewsItem } from '@/components/NewsItem/NewsItem';
import { type News } from '@/types/cms-news';
import { getNewsListing } from '@/utils/navigation-paths';

interface NewsGroupProps {
  news: News[];
  testId?: string;
  onRemoveFavorite?: (news: News) => void;
}

/** The news among the favorites or the commented content, under the title of the news listing like a category. */
export const NewsGroup = ({ news, testId, onRemoveFavorite }: NewsGroupProps) => {
  const {
    t,
    i18n: { language },
  } = useTranslation();
  const [visibleCount, setVisibleCount] = React.useState(3);
  const newsListing = getNewsListing(language);

  if (!newsListing || news.length === 0) {
    return null;
  }

  const getTestId = (suffix: string) => (testId ? `${testId}-${suffix}` : suffix);

  return (
    <div className="mb-5" data-testid={getTestId('news-group')}>
      <h2 className="mb-5 text-heading-3" data-testid={getTestId('news-group-title')}>
        {newsListing.item.title} ({news.length})
      </h2>
      <ul className="flex flex-col rounded-md bg-white px-5 py-3" data-testid={getTestId('news-group-items')}>
        {news.slice(0, visibleCount).map((item) => (
          <li
            key={item.id}
            className="border-b border-border-gray py-5 last:border-b-0 first:[&_button]:-translate-y-3"
          >
            <NewsItem
              news={item}
              language={language}
              headingLevel="h3"
              onRemoveFavorite={onRemoveFavorite && (() => onRemoveFavorite(item))}
            />
          </li>
        ))}
      </ul>
      {visibleCount < news.length && (
        <div className="flex flex-row justify-start pt-7 pl-2">
          <Button
            onClick={() => setVisibleCount((count) => count + 3)}
            label={t('content-list.show-more')}
            variant="plain"
            serviceVariant="ohjaaja"
            testId={getTestId('news-group-show-more')}
          />
        </div>
      )}
    </div>
  );
};
