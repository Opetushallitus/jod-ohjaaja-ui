import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

import { ContentCard, EmptyState, type PageChangeDetails, Pagination } from '@jod/design-system';

import { type LangCode } from '@/i18n/config';
import { type StructuredContent } from '@/types/cms-content';
import { findContentValueByName, getKeywords } from '@/utils/cms';
import { getSearchUrl } from '@/utils/navigation';
import { getArticleCategoryTitlePathParts, getArticlePath } from '@/utils/navigation-paths';

interface SearchResultsProps {
  contents: StructuredContent[];
  totalCount: number;
  pageSize: number;
  currentPage: number;
  loadPage: (page: number) => void;
  filterMenu?: React.ReactNode;
  hasSearched?: boolean;
}

export const SearchResults = ({
  contents,
  totalCount,
  pageSize,
  currentPage,
  loadPage,
  filterMenu,
  hasSearched = true,
}: SearchResultsProps) => {
  const {
    t,
    i18n: { language },
  } = useTranslation();

  const handleOnPageChange = (details: PageChangeDetails) => {
    loadPage(details.page);
  };

  const pageCount = Math.ceil(totalCount / pageSize);

  return (
    <div data-testid="search-results">
      <div className="mb-7 flex flex-row items-center justify-between" data-testid="search-results-header">
        {hasSearched &&
          (totalCount === 0 ? (
            <EmptyState text={t('search-results.article-count', { count: totalCount })} />
          ) : (
            <p className="font-arial text-body-sm text-primary-gray" data-testid="search-results-count">
              {t('search-results.article-count', { count: totalCount })}
            </p>
          ))}
        {filterMenu}
      </div>
      <div className="flex flex-col flex-wrap gap-3 sm:gap-3" data-testid="search-results-list">
        {contents.map((content, index) => {
          const ingress = findContentValueByName(content, 'ingress')?.data;
          const id = `${content.id ?? ''}`;
          const to = getArticlePath(content.id ?? 0, language as LangCode);
          const path = getArticleCategoryTitlePathParts(content.id ?? 0, language as LangCode);
          const keywords = getKeywords(content);
          const isLastItem = index === contents.length - 1;

          return (
            <React.Fragment key={id}>
              <ContentCard
                title={content.title ?? ''}
                description={ingress ?? ''}
                path={path}
                to={to}
                linkComponent={Link}
                tags={keywords.map((keyword) => ({
                  label: keyword.name,
                  to: getSearchUrl(t, language, [`${keyword.id}`]),
                }))}
                testId={`search-result-card-${content.title?.replace(/\s+/g, '-').toLowerCase()}`}
              />
              {!isLastItem && <div className="border-b border-border-gray" />}
            </React.Fragment>
          );
        })}
      </div>
      {contents.length > 0 && pageCount > 1 && (
        <div className="pt-4" data-testid="search-results-pagination">
          <Pagination
            currentPage={currentPage}
            pageSize={pageSize}
            totalItems={totalCount}
            siblingCount={5}
            onPageChange={handleOnPageChange}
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
    </div>
  );
};
