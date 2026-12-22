import { LoaderFunction, replace } from 'react-router';

import i18n, { type LangCode, supportedLanguageCodes } from '@/i18n/config';
import { getNewsByErc } from '@/services/cms-news-api';
import { getNavigationTreeItems } from '@/services/navigation-loader';
import { NavigationTreeItem } from '@/types/cms-navigation';
import { getNewsListingPath, getNewsPath } from '@/utils/navigation-paths';

/** Redirects /{lng}/artikkeli/{erc} to the page of the article or news item, or to the front page without either. */
export default (async ({ params: { lng, articleErc } }) => {
  // The language of the URL, as the root loader may not have changed the language of i18n yet
  const language = supportedLanguageCodes.includes(lng as LangCode) ? (lng as LangCode) : i18n.language;
  const articlePath = findArticlePath(getNavigationTreeItems(), articleErc);
  if (articlePath) {
    return replace(encodeURI(`/${language}/${articlePath}${globalThis.location.hash}`));
  }

  const newsPath = await findNewsPath(articleErc, language);
  return newsPath ? replace(`${newsPath}${globalThis.location.hash}`) : replace(`/${language}`);
}) satisfies LoaderFunction;

/** The path of the news item, or the news listing if it has no URL in the language; null if there is no such news. */
const findNewsPath = async (articleErc: string | undefined, language: string): Promise<string | null> => {
  const newsListingPath = getNewsListingPath(language);
  if (!articleErc || newsListingPath === null) {
    return null;
  }
  try {
    const news = await getNewsByErc(articleErc, language);
    return news ? (getNewsPath(news, language) ?? newsListingPath) : null;
  } catch {
    return null;
  }
};

const findArticlePath = (
  navigationItems: readonly NavigationTreeItem[],
  articleErc: string | undefined,
): string | null => {
  for (const item of navigationItems) {
    if (item.type === 'Article' && item.externalReferenceCode === articleErc) {
      return item.path;
    }
    if (item.children) {
      const childPath = findArticlePath(item.children, articleErc);
      if (childPath) {
        return `${item.path}/${childPath}`;
      }
    }
  }
  return null;
};
