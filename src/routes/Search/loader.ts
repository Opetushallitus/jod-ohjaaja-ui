import { LoaderFunction } from 'react-router';

import i18n from '@/i18n/config';
import { searchContent } from '@/services/cms-article-api';
import { type StructuredContentPage } from '@/types/cms-content';

import { SEARCH_PAGE_SIZE } from './constants';

const getCurrentLanguage = (langFromUrl?: string) => {
  const fallbackLng = i18n.options.fallbackLng;
  const fallbackLngStr = Array.isArray(fallbackLng) ? fallbackLng[0] : fallbackLng;
  return langFromUrl ?? fallbackLngStr ?? 'fi';
};

const loader = (async ({ request, params }) => {
  const lang = getCurrentLanguage(params.lng);
  const searchParams = new URL(request.url).searchParams;
  const search = (searchParams.get('q') ?? '').trim();
  const tagIds = searchParams.getAll('t');
  const page = Number(searchParams.get('p')) || 1;
  const showMinLengthError = searchParams.has('q') && search.length < 3;
  // Article keyword links intentionally search by tags without a text query.
  const hasSearched = search.length >= 3 || (!searchParams.has('q') && tagIds.length > 0);
  const data: StructuredContentPage = hasSearched
    ? await searchContent(search, tagIds, page, SEARCH_PAGE_SIZE, lang)
    : { actions: {}, facets: [], items: [], lastPage: 1, page: 1, pageSize: SEARCH_PAGE_SIZE, totalCount: 0 };
  return { data, search, tagIds, showMinLengthError, hasSearched };
}) satisfies LoaderFunction;
export type LoaderData = Awaited<ReturnType<typeof loader>>;
export default loader;
