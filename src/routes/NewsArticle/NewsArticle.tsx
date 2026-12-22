import { useTranslation } from 'react-i18next';
import { isRouteErrorResponse, Link, useLoaderData, useRouteError } from 'react-router';

import { ContentView } from '@/components';
import NoMatch from '@/routes/Root/NoMatch';
import { getNewsListingPath } from '@/utils/navigation-paths';

import { type LoaderData } from './loader';

const NewsArticle = () => {
  const {
    i18n: { language },
  } = useTranslation();
  const { news, newsListingTitle } = useLoaderData<LoaderData>();
  const newsListingPath = getNewsListingPath(language);

  return (
    <ContentView
      content={news}
      dateCreated={news.datePublished ?? news.dateCreated}
      showPrintAction={false}
      label={
        newsListingPath && (
          <Link
            to={newsListingPath}
            className="self-start rounded-full bg-primary-2-light-2 px-3 py-1 font-arial text-body-sm text-primary-gray hover:underline print:hidden"
            data-testid="news-article-listing-link"
          >
            {newsListingTitle}
          </Link>
        )
      }
    />
  );
};

/** A news item that does not exist, e.g. one that was removed, shows the not found page. */
export const NewsArticleErrorBoundary = () => {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NoMatch />;
  }
  throw error;
};

export default NewsArticle;
