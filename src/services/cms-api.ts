import i18n, { LangCode } from '@/i18n/config';
import { getAcceptLanguageHeader } from '@/utils/cms';

const BASE_CMS_URL = '/ohjaaja/cms/o';
export const SCOPE_ID = '20117'; // This is the ID of the site in Liferay

/** An error response of the CMS, e.g. 404 for content that does not exist. */
export class CMSError extends Error {
  readonly status: number;

  constructor(status: number, statusText: string) {
    super(`CMS API error: ${statusText}`);
    this.status = status;
  }
}

export const fetchFromCMS = async <T>(endpoint: string, lang?: string): Promise<T> => {
  const response = await fetch(`${BASE_CMS_URL}${endpoint}`, {
    headers: {
      Accept: 'application/json',
      ...getAcceptLanguageHeader((lang ?? i18n.language) as LangCode),
    },
  });

  if (!response.ok) {
    throw new CMSError(response.status, response.statusText);
  }

  return response.json();
};
