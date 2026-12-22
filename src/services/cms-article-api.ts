import { type StructuredContent, type StructuredContentPage } from '@/types/cms-content';
import { type NavigationTreeItem } from '@/types/cms-navigation';
import { type Sort } from '@/types/sort';

import { fetchFromCMS, SCOPE_ID } from './cms-api';
import { getContentStructureId, getNavigationTreeItems } from './navigation-loader';

// Fields needed by the article lists and cards, the rest of the article (e.g. actions and taxonomy references) is left out.
// The article body cannot be left out, because the CMS cannot filter content fields by their name.
const ARTICLE_LIST_FIELDS = [
  'id',
  'title',
  'externalReferenceCode',
  'dateCreated',
  'contentStructureId',
  'taxonomyCategoryBriefs.taxonomyCategoryId',
  'taxonomyCategoryBriefs.taxonomyCategoryName',
  'taxonomyCategoryBriefs.embeddedTaxonomyCategory',
  'contentFields.fieldReference',
  'contentFields.contentFieldValue.data',
  'contentFields.contentFieldValue.image.id',
  'contentFields.contentFieldValue.image.title',
].join(',');

const EMPTY_PAGE: StructuredContentPage = Object.freeze({
  actions: {},
  facets: [],
  items: [],
  lastPage: 1,
  page: 1,
  pageSize: 0,
  totalCount: 0,
});

/** Joins the given filter conditions with `and`, leaving out the missing ones. */
const buildFilter = (...conditions: (string | undefined)[]): string | undefined => {
  const presentConditions = conditions.filter((condition): condition is string => !!condition);
  return presentConditions.length > 0 ? presentConditions.join(' and ') : undefined;
};

const setFilter = (queryParams: URLSearchParams, ...conditions: (string | undefined)[]) => {
  const filter = buildFilter(...conditions);
  if (filter) {
    queryParams.set('filter', filter);
  }
};

const excludedCategoriesCondition = (categoryIds?: number[]) =>
  categoryIds && categoryIds.length > 0
    ? `taxonomyCategoryIds/any(t:t ne ${categoryIds.join(' and t ne ')})`
    : undefined;

/** Leaves out the news, which are shown only in their own listing. */
const excludeNewsCondition = () => {
  const newsStructureId = getContentStructureId('news');
  return newsStructureId === undefined ? undefined : `contentStructureId ne ${newsStructureId}`;
};

export const getContentByArticleId = async (articleId: number, lang?: string) => {
  const queryParams = new URLSearchParams();
  queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
  return fetchFromCMS<StructuredContent>(
    `/headless-delivery/v1.0/structured-contents/${articleId}?${queryParams}`,
    lang,
  );
};

export const getNewestContent = (ignoreCategoryIds?: number[]) => {
  const queryParams = new URLSearchParams();
  queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
  queryParams.set('page', `1`);
  queryParams.set('pageSize', `12`);
  queryParams.set('sort', 'dateCreated:desc');
  setFilter(queryParams, excludeNewsCondition(), excludedCategoriesCondition(ignoreCategoryIds));
  queryParams.set('fields', ARTICLE_LIST_FIELDS);

  return fetchFromCMS<StructuredContentPage>(
    `/headless-delivery/v1.0/sites/${SCOPE_ID}/structured-contents?${queryParams}`,
  );
};

export const getCategoryContent = (
  categoryId: number,
  sort?: Omit<Sort, 'latest-added-to-favorites'>,
  ignoreCategoryIds?: number[],
) => {
  const queryParams = new URLSearchParams();
  queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
  queryParams.set('page', `1`);
  queryParams.set('pageSize', `500`);
  if (sort) {
    queryParams.set('sort', getSortApiParam(sort));
  }

  setFilter(
    queryParams,
    `taxonomyCategoryIds/any(t:t eq ${categoryId})`,
    excludeNewsCondition(),
    excludedCategoriesCondition(ignoreCategoryIds),
  );
  queryParams.set('fields', ARTICLE_LIST_FIELDS);

  return fetchFromCMS<StructuredContentPage>(
    `/headless-delivery/v1.0/sites/${SCOPE_ID}/structured-contents?${queryParams}`,
  );
};

const getSortApiParam = (sort: Omit<Sort, 'latest-added-to-favorites'>) => {
  switch (sort) {
    case 'a-z':
      return 'title:asc';
    case 'z-a':
      return 'title:desc';
    case 'latest':
      return 'dateCreated:desc';
    case 'oldest':
      return 'dateCreated:asc';
    default:
      return 'dateCreated:desc';
  }
};

export const searchContent = (searchTerm: string, tagIds: string[], page: number, pageSize: number, lang?: string) => {
  const queryParams = new URLSearchParams();
  queryParams.set('page', `${page}`);
  queryParams.set('pageSize', `${pageSize}`);
  queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
  queryParams.set('search', searchTerm);
  setFilter(
    queryParams,
    tagIds.length > 0 ? `taxonomyCategoryIds/any(t:t eq ${tagIds.join(' or t eq ')})` : undefined,
    excludeNewsCondition(),
  );
  queryParams.set('fields', ARTICLE_LIST_FIELDS);

  return fetchFromCMS<StructuredContentPage>(
    `/headless-delivery/v1.0/sites/${SCOPE_ID}/structured-contents?${queryParams}`,
    lang,
  );
};

export const getArticlesByErcs = (articleErcs: string[], excludedCategories: number[] = []) => {
  const articleIds = getArticleIds(articleErcs).map((id) => `'${id}'`);
  // An empty `id in ()` filter is ignored by the CMS, which would return all articles.
  if (articleIds.length === 0) {
    return Promise.resolve(EMPTY_PAGE);
  }
  const queryParams = new URLSearchParams();
  queryParams.set('page', `1`);
  queryParams.set('pageSize', `500`);
  queryParams.set('nestedFields', 'embeddedTaxonomyCategory');
  setFilter(queryParams, `id in (${articleIds.join(', ')})`, excludedCategoriesCondition(excludedCategories));
  queryParams.set('fields', ARTICLE_LIST_FIELDS);

  return fetchFromCMS<StructuredContentPage>(
    `/headless-delivery/v1.0/sites/${SCOPE_ID}/structured-contents?${queryParams}`,
  );
};

export const getArticleIds = (articleErcs: string[]): number[] => {
  return findArticleIds(getNavigationTreeItems(), articleErcs);
};

const findArticleIds = (navigationItems: readonly NavigationTreeItem[], articleErcs: string[]): number[] => {
  const ids = navigationItems
    .filter(
      (item) =>
        item.type === 'Article' && item.externalReferenceCode && articleErcs.includes(item.externalReferenceCode),
    )
    .map((item) => item.articleId)
    .filter((id): id is number => id !== undefined);

  return [...ids, ...navigationItems.flatMap((item) => findArticleIds(item.children, articleErcs))].filter(
    (id, index, self) => self.indexOf(id) === index,
  );
};
