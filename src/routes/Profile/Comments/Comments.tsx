import React from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { useLoaderData } from 'react-router';

import { useMediaQueries } from '@jod/design-system';

import { CategoryList, EmptyStateWithCategoryLinks, MainLayout, SortMenu } from '@/components';
import { ProfileNavigation } from '@/components/MainLayout/ProfileNavigation';
import { NewsGroup } from '@/components/NewsGroup/NewsGroup';
import { SuggestNewContent } from '@/components/SuggestNewContent/SuggestNewContent';
import { getArticlesAndNewsByErcs } from '@/routes/Profile/getArticlesAndNewsByErcs';
import { getNavigationTreeItems } from '@/services/navigation-loader';
import { useIsLoggedIn } from '@/stores/useSessionManagerStore';
import { StructuredContent } from '@/types/cms-content';
import { type News } from '@/types/cms-news';
import { isSort, Sort } from '@/types/sort';
import { groupArticlesByCategory, sortKommenttiArticles } from '@/utils/cms';

import { LoaderData } from './loader';

const Comments = () => {
  const {
    t,
    i18n: { language },
  } = useTranslation();

  const { lg } = useMediaQueries();
  const [articlesByCategory, setArticlesByCategory] = React.useState<Record<string, StructuredContent[]> | null>(null);
  const [news, setNews] = React.useState<News[]>([]);
  const isLoggedIn = useIsLoggedIn();

  const { omatKommentit } = useLoaderData<LoaderData>();

  const [sort, setSort] = React.useState<Sort>('latest');

  const sortOptions = [
    { label: t('profile.comments.sort.a-z'), value: 'a-z' },
    { label: t('profile.comments.sort.z-a'), value: 'z-a' },
    { label: t('profile.comments.sort.latest'), value: 'latest' },
    { label: t('profile.comments.sort.oldest'), value: 'oldest' },
  ];

  React.useEffect(() => {
    const navigationTreeItems = getNavigationTreeItems().filter((item) => item.lng === language);

    const fetchArticles = async () => {
      const ercs = omatKommentit.map((kommentti) => kommentti.artikkeliErc);
      const { articles, news: fetchedNews } = await getArticlesAndNewsByErcs(ercs, language);
      setArticlesByCategory(articles.length === 0 ? null : groupArticlesByCategory(articles, navigationTreeItems));
      setNews(fetchedNews);
    };
    if (omatKommentit.length > 0) {
      void fetchArticles();
    } else {
      setArticlesByCategory(null);
      setNews([]);
    }
  }, [omatKommentit, language]);

  const handleSelectSort = (value: string) => {
    if (isSort(value)) {
      setSort(value);
    }
  };

  const getSortedArticles = () => {
    if (!articlesByCategory) return {};

    return Object.fromEntries(
      Object.entries(articlesByCategory).map(([k, v]) => [k, sortKommenttiArticles(v, sort, omatKommentit)]),
    );
  };

  const visibleArticlesByCategory = getSortedArticles();
  const visibleNews = sortKommenttiArticles([...news], sort, omatKommentit);

  return (
    <MainLayout navChildren={<ProfileNavigation />} asideChildren={lg && <SuggestNewContent />}>
      <div data-testid="comments-route">
        <title>{t('profile.comments.title')}</title>
        <h1 className="mb-6 text-heading-1-mobile lg:text-heading-1" data-testid="comments-title">
          {t('profile.comments.title')}
        </h1>
        <p className="mb-8 text-body-lg" data-testid="comments-description">
          <Trans i18nKey="profile.comments.description" />
        </p>
        {omatKommentit.length > 0 && (
          <div className="mb-5 grid grid-cols-2 gap-5">
            <p className="col-span-2 text-body-md lg:col-span-1" data-testid="comments-count">
              {t('profile.comments.comment-count', { count: omatKommentit.length })}
            </p>
            {visibleArticlesByCategory && (
              <SortMenu
                label={t('profile.comments.sort.label')}
                sort={sort}
                onSortChange={handleSelectSort}
                options={sortOptions}
              />
            )}
          </div>
        )}
        <div data-testid="comments-content">
          {omatKommentit.length > 0 ? (
            <>
              <NewsGroup news={visibleNews} testId="comments" />
              {Object.entries(visibleArticlesByCategory).map(([category, articles]) => (
                <CategoryList
                  key={category}
                  category={category}
                  articles={articles}
                  isLoggedIn={isLoggedIn}
                  testId={`comments-category-${category}`}
                />
              ))}
            </>
          ) : (
            <EmptyStateWithCategoryLinks emptyStateText={t('profile.comments.no-comments')} testIdPrefix="comments" />
          )}
        </div>
        {!lg && <SuggestNewContent />}
      </div>
    </MainLayout>
  );
};

export default Comments;
