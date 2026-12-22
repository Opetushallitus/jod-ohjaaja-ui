import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useNavigate } from 'react-router';

import { EmptyState, type PageChangeDetails, Pagination } from '@jod/design-system';

import { MainLayout } from '@/components';
import { type News } from '@/types/cms-news';
import { getNewsPath } from '@/utils/navigation-paths';
import { getRichTextClasses } from '@/utils/rich-text';

import { type LoaderData } from './loader';

const NewsItem = ({ news, language }: { news: News; language: string }) => {
  const path = getNewsPath(news, language);
  return (
    <article className="flex flex-col gap-2" data-testid={`news-listing-item-${news.id}`}>
      {news.datePublished && (
        <time dateTime={news.datePublished} className="font-semibold text-body-xs text-secondary-gray">
          {new Intl.DateTimeFormat([language], { day: 'numeric', month: 'numeric', year: 'numeric' }).format(
            new Date(news.datePublished),
          )}
        </time>
      )}
      <h2 className="text-heading-3">
        {path ? (
          <Link to={path} className="hover:underline">
            {news.title}
          </Link>
        ) : (
          news.title
        )}
      </h2>
      {news.ingress && <p className="text-body-sm">{news.ingress}</p>}
    </article>
  );
};

const NewsListing = () => {
  const {
    t,
    i18n: { language },
  } = useTranslation();
  const navigate = useNavigate();
  const { title, description, news } = useLoaderData<LoaderData>();

  const handlePageChange = ({ page }: PageChangeDetails) => {
    void navigate({ search: page > 1 ? `?p=${page}` : '' });
  };

  return (
    <MainLayout>
      <title>{title}</title>
      <div data-testid="news-listing-route">
        <h1 className="mb-5 text-heading-1-mobile sm:text-heading-1" data-testid="news-listing-title">
          {title}
        </h1>
        {description && (
          <div
            className={getRichTextClasses()}
            dangerouslySetInnerHTML={{ __html: description }}
            data-testid="news-listing-description"
          />
        )}
        <section className="my-6" data-testid="news-listing-content">
          {news.totalCount === 0 ? (
            <EmptyState text={t('news-listing.count', { count: 0 })} />
          ) : (
            <>
              <p className="mb-5 font-arial text-body-sm text-secondary-gray" data-testid="news-listing-count">
                {t('news-listing.count', { count: news.totalCount })}
              </p>
              <ul className="flex flex-col rounded-md bg-white px-5 py-3" data-testid="news-listing-list">
                {news.items.map((item) => (
                  <li key={item.id} className="border-b border-border-gray py-5 last:border-b-0">
                    <NewsItem news={item} language={language} />
                  </li>
                ))}
              </ul>
            </>
          )}
          {news.totalCount > news.pageSize && (
            <div className="pt-6" data-testid="news-listing-pagination">
              <Pagination
                currentPage={news.page}
                pageSize={news.pageSize}
                totalItems={news.totalCount}
                siblingCount={5}
                onPageChange={handlePageChange}
                serviceVariant="ohjaaja"
                translations={{
                  nextTriggerLabel: t('pagination.next'),
                  prevTriggerLabel: t('pagination.previous'),
                  itemLabel: ({ page }) => t('pagination.page', { page }),
                }}
                testId="pagination"
              />
            </div>
          )}
        </section>
      </div>
    </MainLayout>
  );
};

export default NewsListing;
