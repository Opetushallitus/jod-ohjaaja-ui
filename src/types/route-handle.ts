import { type LangCode } from '@/i18n/config';

/**
 * The handle of a route whose page is known only from the data of its loader, e.g. a news item, which is not in the
 * navigation.
 */
export interface LoaderDataRouteHandle<T = unknown> {
  /** The title of the page in the breadcrumb. */
  getBreadcrumbTitle: (data: T) => string | undefined;
  /** The path segment of the page in the given language, or null if the page is not in the language. */
  getLocalizedPathSegment: (lng: LangCode, data: T) => string | null;
}

export const isLoaderDataRouteHandle = (value: unknown): value is LoaderDataRouteHandle =>
  typeof value === 'object' && value !== null && 'getLocalizedPathSegment' in value;
