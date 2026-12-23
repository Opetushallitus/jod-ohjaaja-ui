import { Link } from 'react-router';

import { type News } from '@/types/cms-news';
import { getNewsPath } from '@/utils/navigation-paths';

interface NewsItemProps {
  news: News;
  language: string;
  headingLevel: 'h2' | 'h3';
  testId?: string;
}

export const NewsItem = ({ news, language, headingLevel: Heading, testId }: NewsItemProps) => {
  const path = getNewsPath(news, language);
  return (
    <article className="flex flex-col gap-2" data-testid={testId}>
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
    </article>
  );
};
