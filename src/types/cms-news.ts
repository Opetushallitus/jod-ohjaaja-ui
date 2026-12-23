import { type CMSNavigationItemLocalization } from './cms-navigation';

/** A published news item from the news API of the CMS (jod-news), in the requested language. */
export interface News {
  /** The ID of the news item's structured content in headless delivery. */
  id: number;
  externalReferenceCode: string;
  /** In the requested language, or in Finnish if the news item is not translated into it. */
  title: string;
  ingress?: string | null;
  datePublished: string;
  /** The slug of the news item under the news listing, only in the languages it has a URL in. */
  slug_i18n: Partial<CMSNavigationItemLocalization>;
}

/** A page of the news, newest first. Pages are numbered from 1. */
export interface NewsPage {
  items: News[];
  page: number;
  pageSize: number;
  totalCount: number;
  lastPage: number;
}
