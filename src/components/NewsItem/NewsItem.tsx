import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { JodFavoriteFilled } from '@jod/design-system/icons';

import { type News } from '@/types/cms-news';
import { getNewsPath } from '@/utils/navigation-paths';

interface NewsItemProps {
  news: News;
  language: string;
  headingLevel: 'h2' | 'h3';
  testId?: string;
  onRemoveFavorite?: () => void;
}

export const NewsItem = ({ news, language, headingLevel: Heading, testId, onRemoveFavorite }: NewsItemProps) => {
  const { t } = useTranslation();
  const path = getNewsPath(news, language);
  return (
    <article className="flex items-start justify-between gap-5" data-testid={testId}>
      <div className="flex min-w-0 flex-col gap-2">
        {news.datePublished && (
          <time dateTime={news.datePublished} className="font-semibold text-body-xs text-secondary-gray">
            {new Intl.DateTimeFormat([language], {
              day: 'numeric',
              month: 'numeric',
              year: 'numeric',
            }).format(new Date(news.datePublished))}
          </time>
        )}
        <Heading className="text-heading-3">
          {path ? (
            <Link to={path} className="hover:underline">
              {news.title}
            </Link>
          ) : (
            news.title
          )}
        </Heading>
        {news.ingress && <p className="line-clamp-2 text-body-sm">{news.ingress}</p>}
      </div>
      {onRemoveFavorite && (
        <button
          type="button"
          className="-mt-4 -mr-4 -mb-3 -ml-3 shrink-0 cursor-pointer p-3"
          aria-label={t('remove-from-favorites')}
          onClick={onRemoveFavorite}
        >
          <JodFavoriteFilled aria-hidden size={24} className="text-accent" />
        </button>
      )}
    </article>
  );
};
