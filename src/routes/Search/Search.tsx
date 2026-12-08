import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLoaderData, useNavigate } from 'react-router';

import { SearchBar, useMediaQueries } from '@jod/design-system';
import { JodSettings } from '@jod/design-system/icons';

import { MainLayout } from '@/components';
import { ButtonMenu } from '@/components/ButtonMenu/ButtonMenu';
import { SearchResults } from '@/components/SearchResults/SearchResults';
import { useTags } from '@/hooks/useTags';
import { type Category } from '@/types/cms-content';
import { getSearchUrl } from '@/utils/navigation';

import { LoaderData } from './loader';
import TagFilterList from './TagFilterList';

const SearchPage = ({ data, search, tagIds, showMinLengthError, hasSearched }: LoaderData) => {
  const { lg } = useMediaQueries();
  const { tags, loading: tagsLoading } = useTags();
  const {
    t,
    i18n: { language },
  } = useTranslation();
  const navigate = useNavigate();
  const [searchValue, setSearchValue] = React.useState(search);
  const [hasSubmitError, setHasSubmitError] = React.useState(showMinLengthError);

  const handleLoadPage = (pageNumber: number) => {
    void navigate(getSearchUrl(t, language, tagIds, search, pageNumber));
  };

  const handleSearch = (value: string) => {
    const trimmedValue = value.trim();
    if (trimmedValue.length < 3) {
      setHasSubmitError(true);
      return;
    }
    setHasSubmitError(false);
    globalThis._paq?.push(['trackEvent', 'ohjaaja.Haku', 'Hakusana', trimmedValue]);
    void navigate(getSearchUrl(t, language, tagIds, trimmedValue));
  };

  const handleInputChange = (value: string) => {
    setSearchValue(value);
    setHasSubmitError(false);
  };

  const handleTagSelectionChange = (tag: Category) => {
    const selectedTagIds = tagIds?.includes(`${tag.id}`)
      ? tagIds.filter((id) => id !== `${tag.id}`)
      : [...(tagIds ?? []), `${tag.id}`];
    void navigate(getSearchUrl(t, language, selectedTagIds, searchValue));
  };

  const contents = data.items;
  const totalCount = data.totalCount;
  const currentPage = data.page;
  const pageSize = data.pageSize;

  return (
    <MainLayout
      asideChildren={
        lg &&
        !tagsLoading && (
          <div className="rounded-lg bg-white p-6" data-testid="search-tag-sidebar">
            <span className="mt-2 mb-4 flex text-body-sm" data-testid="search-tag-title" id="search-tag-list">
              {t('search.tag-list.title')}
            </span>
            <TagFilterList
              tags={tags}
              selectedTagIds={tagIds}
              ariaLabelId="search-tag-list"
              onTagSelectionChange={handleTagSelectionChange}
            />
          </div>
        )
      }
    >
      <div data-testid="search-route">
        <title>{t('search.title')}</title>
        <h1 className="mb-5 text-heading-1-mobile sm:text-heading-1" data-testid="search-title">
          {t('search.title')}
        </h1>
        <p className="mb-6 text-body-lg" data-testid="search-description">
          {t('search.description')}
        </p>
        <SearchBar
          id="search"
          className="mb-7"
          value={searchValue}
          onChange={handleInputChange}
          onSubmit={handleSearch}
          placeholder={t('search.placeholder')}
          searchLabel={t('search.button')}
          clearLabel={t('search.clear')}
          errorMessage={hasSubmitError ? t('search.min-length', { count: 3, minLength: 3 }) : undefined}
          serviceVariant="ohjaaja"
          testId="search"
        />

        <SearchResults
          hasSearched={hasSearched}
          contents={contents}
          totalCount={totalCount}
          currentPage={currentPage}
          pageSize={pageSize}
          loadPage={handleLoadPage}
          filterMenu={
            !lg &&
            !tagsLoading && (
              <ButtonMenu
                triggerLabel={t('search.filter', { count: tagIds.length })}
                triggerIcon={<JodSettings size={18} />}
                menuClassName="right-0"
                data-testid="search-filter-menu"
              >
                <span className="sr-only" id="search-tag-list">
                  {t('search.tag-list.title')}
                </span>
                <TagFilterList
                  tags={tags}
                  selectedTagIds={tagIds}
                  ariaLabelId="search-tag-list"
                  onTagSelectionChange={handleTagSelectionChange}
                  mode="accordion"
                />
              </ButtonMenu>
            )
          }
        />
      </div>
    </MainLayout>
  );
};

const Search = () => {
  const loaderData = useLoaderData<LoaderData>();
  // Reinitialize input validation when a different search is opened, including browser back/forward.
  return <SearchPage key={`${loaderData.showMinLengthError}:${loaderData.search}`} {...loaderData} />;
};

export default Search;
