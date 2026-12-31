import React from 'react';
import { useTranslation } from 'react-i18next';
import { useShallow } from 'zustand/react/shallow';

import { useMediaQueries } from '@jod/design-system';
import { JodSettings } from '@jod/design-system/icons';

import { CategoryList, EmptyStateWithCategoryLinks, MainLayout, SortMenu } from '@/components';
import { ButtonMenu } from '@/components/ButtonMenu/ButtonMenu';
import { ProfileNavigation } from '@/components/MainLayout/ProfileNavigation';
import { NewsGroup } from '@/components/NewsGroup/NewsGroup';
import { SuggestNewContent } from '@/components/SuggestNewContent/SuggestNewContent';
import { getArticlesAndNewsByErcs } from '@/routes/Profile/getArticlesAndNewsByErcs';
import TagFilterList from '@/routes/Search/TagFilterList';
import { getNavigationTreeItems } from '@/services/navigation-loader';
import { useIsLoggedIn } from '@/stores/useSessionManagerStore';
import { useSuosikitStore } from '@/stores/useSuosikitStore';
import { type Category, type StructuredContent } from '@/types/cms-content';
import { type News } from '@/types/cms-news';
import { isSort, type Sort } from '@/types/sort';
import { filterArticlesByTags, getKeywords, groupArticlesByCategory, sortSuosikkiArticles } from '@/utils/cms';

const Favorites = () => {
  const {
    t,
    i18n: { language },
  } = useTranslation();

  const { lg } = useMediaQueries();
  const [articlesByCategory, setArticlesByCategory] = React.useState<Record<string, StructuredContent[]> | null>(null);
  const [news, setNews] = React.useState<News[]>([]);
  const [selectedTagIds, setSelectedTagIds] = React.useState<string[]>([]);
  const isLoggedIn = useIsLoggedIn();

  const [sort, setSort] = React.useState<Sort>('a-z');
  const [suosikit, toggleSuosikki] = useSuosikitStore(useShallow((state) => [state.suosikit, state.toggleSuosikki]));

  const sortOptions = [
    { label: t('profile.favorites.sort.a-z'), value: 'a-z' },
    { label: t('profile.favorites.sort.z-a'), value: 'z-a' },
    { label: t('profile.favorites.sort.latest'), value: 'latest' },
    { label: t('profile.favorites.sort.oldest'), value: 'oldest' },
    { label: t('profile.favorites.sort.latest-added'), value: 'latest-added-to-favorites' },
  ];

  React.useEffect(() => {
    const navigationTreeItems = getNavigationTreeItems().filter((item) => item.lng === language);

    const fetchArticles = async () => {
      const ercs = suosikit.map((suosikki) => suosikki.artikkeliErc);
      const { articles, news: fetchedNews } = await getArticlesAndNewsByErcs(ercs, language);
      setArticlesByCategory(articles.length === 0 ? null : groupArticlesByCategory(articles, navigationTreeItems));
      setNews(fetchedNews);
    };
    if (suosikit.length > 0) {
      void fetchArticles();
    } else {
      setArticlesByCategory(null);
      setNews([]);
    }
  }, [suosikit, language]);

  const handleTagSelectionChange = (tag: Category) => {
    const updatedTagIds = selectedTagIds.includes(`${tag.id}`)
      ? selectedTagIds.filter((id) => id !== `${tag.id}`)
      : [...selectedTagIds, `${tag.id}`];
    setSelectedTagIds(updatedTagIds);
  };

  const handleSelectSort = (value: string) => {
    if (isSort(value)) {
      setSort(value);
    }
  };

  const getFilteredAndSortedArticles = () => {
    if (!articlesByCategory) return {};
    if (selectedTagIds.length === 0)
      return Object.fromEntries(
        Object.entries(articlesByCategory).map(([k, v]) => [k, sortSuosikkiArticles(v, sort, suosikit)]),
      );

    return Object.entries(articlesByCategory).reduce(
      (acc, [category, articles]) => {
        const filteredArticles = filterArticlesByTags(articles, selectedTagIds);
        if (filteredArticles.length > 0) {
          acc[category] = sortSuosikkiArticles(filteredArticles, sort, suosikit);
        }
        return acc;
      },
      {} as Record<string, StructuredContent[]>,
    );
  };

  const visibleArticlesByCategory = getFilteredAndSortedArticles();
  // A removed news item is hidden right away, as another click before the refetch would add it back
  const favoriteNews = news.filter((item) =>
    suosikit.some((suosikki) => suosikki.artikkeliErc === item.externalReferenceCode),
  );
  // The news have no tags, so they are left out while filtering by tags
  const visibleNews =
    selectedTagIds.length === 0 ? sortSuosikkiArticles(favoriteNews, sort, suosikit, (item) => item.datePublished) : [];

  const tags = visibleArticlesByCategory
    ? Object.entries(visibleArticlesByCategory)
        .reduce((acc, [_, articles]) => {
          const categoryTags = articles.flatMap(getKeywords);
          acc.push(...categoryTags);
          return acc;
        }, [] as Category[])
        .filter((tag, index, self) => {
          //remove duplicates
          return index === self.findIndex((t) => t.id === tag.id);
        })
        .sort((a, b) => a.name.localeCompare(b.name))
    : null;

  return (
    <MainLayout
      navChildren={<ProfileNavigation />}
      asideChildren={
        lg && (
          <>
            {
              <div className="rounded-lg bg-white p-6" data-testid="favorites-tag-sidebar">
                <span className="mt-2 mb-4 flex text-body-sm" data-testid="favorites-tag-title" id="favorites-tag-list">
                  {t('search.tag-list.title')}
                </span>
                <TagFilterList
                  tags={tags ?? []}
                  selectedTagIds={selectedTagIds}
                  onTagSelectionChange={handleTagSelectionChange}
                  ariaLabelId="favorites-tag-list"
                  emptyText={t('profile.favorites.no-tags')}
                />
              </div>
            }
            <SuggestNewContent />
          </>
        )
      }
    >
      <div data-testid="favorites-route">
        <title>{t('profile.favorites.title')}</title>
        <h1 className="mb-6 text-heading-1-mobile lg:text-heading-1" data-testid="favorites-title">
          {t('profile.favorites.title')}
        </h1>
        <p className="mb-8 text-body-lg" data-testid="favorites-description">
          {t('profile.favorites.description')}
        </p>
        {suosikit.length > 0 && (
          <div className="mb-5 grid grid-cols-2 gap-5">
            <p className="col-span-2 font-arial text-body-md lg:col-span-1" data-testid="favorites-count">
              {t('profile.favorites.favorite-count', { count: suosikit.length })}
            </p>
            {visibleArticlesByCategory && (
              <SortMenu
                label={t('profile.favorites.sort.label')}
                sort={sort}
                onSortChange={handleSelectSort}
                options={sortOptions}
              />
            )}
            {!lg && visibleArticlesByCategory && (
              <ButtonMenu
                triggerIcon={<JodSettings size={18} />}
                triggerLabel={t('profile.favorites.filter')}
                className="relative justify-items-end"
                menuClassName="right-0"
                data-testid="favorites-filter-menu"
              >
                <span className="sr-only" id="favorites-tag-list">
                  {t('search.tag-list.title')}
                </span>
                <TagFilterList
                  tags={tags ?? []}
                  selectedTagIds={selectedTagIds}
                  onTagSelectionChange={handleTagSelectionChange}
                  mode="accordion"
                  ariaLabelId="favorites-tag-list"
                />
              </ButtonMenu>
            )}
          </div>
        )}
        <div data-testid="favorites-content">
          {suosikit.length > 0 ? (
            <>
              <NewsGroup
                news={visibleNews}
                testId="favorites"
                onRemoveFavorite={(item) => void toggleSuosikki(item.externalReferenceCode)}
              />
              {Object.entries(visibleArticlesByCategory).map(([category, articles]) => (
                <CategoryList
                  key={category}
                  category={category}
                  articles={articles}
                  isLoggedIn={isLoggedIn}
                  data-testid={`favorites-category-${category}`}
                />
              ))}
            </>
          ) : (
            <EmptyStateWithCategoryLinks
              emptyStateText={t('profile.favorites.no-favorites')}
              testIdPrefix="favorites"
            />
          )}
        </div>
        {!lg && <SuggestNewContent />}
      </div>
    </MainLayout>
  );
};

export default Favorites;
