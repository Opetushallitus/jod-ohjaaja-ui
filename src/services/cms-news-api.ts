import { type StructuredContentPage } from '@/types/cms-content';

import { fetchFromCMS, SCOPE_ID } from './cms-api';
import { getContentStructureId } from './navigation-loader';

// Fields needed by the news listing. The body cannot be left out, because the CMS cannot filter content fields by name.
const NEWS_LIST_FIELDS = [
  'id',
  'title',
  'externalReferenceCode',
  'datePublished',
  'contentStructureId',
  'contentFields.fieldReference',
  'contentFields.contentFieldValue.data',
].join(',');

/**
 * Returns a page of the news, newest first. The news are sorted by their publication date, so an updated news item
 * keeps its place in the list.
 */
export const getNews = (page: number, pageSize: number, lang?: string): Promise<StructuredContentPage> => {
  const newsStructureId = getContentStructureId('news');
  // Without the news structure the filter would be left out and the CMS would return all the content.
  if (newsStructureId === undefined) {
    return Promise.resolve({ actions: {}, facets: [], items: [], lastPage: 1, page: 1, pageSize, totalCount: 0 });
  }

  const queryParams = new URLSearchParams();
  queryParams.set('page', `${page}`);
  queryParams.set('pageSize', `${pageSize}`);
  // The news are in a folder of their own, and without flattening the CMS returns only the content of the root folder.
  queryParams.set('flatten', 'true');
  queryParams.set('filter', `contentStructureId eq ${newsStructureId}`);
  queryParams.set('sort', 'datePublished:desc');
  queryParams.set('fields', NEWS_LIST_FIELDS);

  return fetchFromCMS<StructuredContentPage>(
    `/headless-delivery/v1.0/sites/${SCOPE_ID}/structured-contents?${queryParams}`,
    lang,
  );
};
