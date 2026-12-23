import { components } from '@/api/schema';
import { type LangCode } from '@/i18n/config';
import { getContentStructureId } from '@/services/navigation-loader';
import type { Category, ContentLink, StructuredContent } from '@/types/cms-content';
import { type ContentType, type NavigationTreeItem } from '@/types/cms-navigation';
import { type Sort } from '@/types/sort';

import { getCategoryArticleIds } from './navigation';
import { sanitizeHtml } from './rich-text';

type ContentName = 'ingress' | 'content' | 'image' | 'document' | 'link';
type ContentSegment = { type: 'html'; html: string } | { type: 'youtube'; src: string };

const AdaptiveMediaSizes = {
  card_horizontal: 'Card-Horizontal',
  card_vertical: 'Card-Vertical',
  article: 'Article',
};

/**
 * Finds the content value from Liferay strucured content by label
 * @param item Structured content item
 * @param {ContentLabel} label Content label
 * @returns {ContentFieldValue | undefined} Content value
 */
export const findContentValueByName = (item: StructuredContent, name: ContentName) => {
  return item.contentFields?.find((field) => field.fieldReference === name)?.contentFieldValue;
};

/**
 * Tells the type of the content by its structure. Content of an unknown structure is an article.
 * @param content Structured content item, with its contentStructureId
 * @returns {ContentType} The content type
 */
export const getContentType = (content: Pick<StructuredContent, 'contentStructureId'>): ContentType => {
  const { contentStructureId } = content;
  if (contentStructureId !== undefined) {
    if (contentStructureId === getContentStructureId('news')) {
      return 'news';
    }
    if (contentStructureId === getContentStructureId('studyProgram')) {
      return 'studyProgram';
    }
  }
  return 'article';
};

/**
 * Get the Accept-Language header based on the language code
 * @param {LangCode} language Language code
 * @returns {Record<string, string>} Accept-Language header
 */
export const getAcceptLanguageHeader = (language: LangCode) => {
  let resourceLangCode = 'fi-FI';

  if (language === 'en') {
    resourceLangCode = 'en-US';
  } else if (language === 'sv') {
    resourceLangCode = 'sv-SE';
  }

  return { 'Accept-Language': resourceLangCode };
};

/**
 * Generates the URL for an adaptive media image in Liferay.
 *
 * @param fileId - The ID of the Liferay image file entry.
 * @param fileName - The name of the file.
 * @param size - The desired image size, as a key of AdaptiveMediaSizes.
 * @returns The adaptive media image URL or an empty string if inputs are invalid.
 */
export const getAdaptiveMediaSrc = (
  fileId: number | undefined,
  fileName: string | undefined,
  size: keyof typeof AdaptiveMediaSizes,
): string => {
  if (fileId === undefined || fileName === undefined) {
    return '';
  }

  const mediaSize = AdaptiveMediaSizes[size];
  return `/ohjaaja/cms/o/adaptive-media/image/${fileId}/${mediaSize}/${fileName}`;
};

/**
 * Get the title of the structured content
 *
 * @param item - The structured content
 * @returns The title of the structured content
 */
export const getTitle = (item: StructuredContent) => {
  return item.title;
};

/**
 * Get the ingress of the structured content
 *
 * @param item - The structured content
 * @returns The ingress of the structured content or an empty string if not found
 */
export const getIngress = (item: StructuredContent) => {
  return findContentValueByName(item, 'ingress')?.data ?? '';
};

/**
 * Get the image of the structured content
 *
 * @param item - The structured content
 * @returns The image of the structured content or undefined if not found
 */
export const getImage = (item: StructuredContent) => {
  return findContentValueByName(item, 'image')?.image;
};

/**
 * Parse content into segments, splitting at YouTube embeds so they can be wrapped in CookieConsentGuard.
 */
export const getContentSegments = (item: StructuredContent): ContentSegment[] => {
  const raw = sanitizeHtml(findContentValueByName(item, 'content')?.data, { variant: 'article' });
  if (!raw) {
    return [];
  }

  const div = document.createElement('div');
  div.innerHTML = raw;

  const segments: ContentSegment[] = [];
  const pending: ChildNode[] = [];

  const flushPending = () => {
    if (pending.length === 0) {
      return;
    }
    const wrapper = document.createElement('div');
    pending.forEach((n) => wrapper.appendChild(n.cloneNode(true)));
    segments.push({ type: 'html', html: wrapper.innerHTML });
    pending.length = 0;
  };

  for (const node of Array.from(div.childNodes)) {
    let isYoutube = false;
    if (node instanceof HTMLElement && node.classList.contains('embed-responsive')) {
      try {
        const url = new URL(node.dataset.embedId ?? '');
        if (['youtube.com', 'www.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'].includes(url.hostname)) {
          flushPending();
          segments.push({ type: 'youtube', src: url.toString() });
          isYoutube = true;
        }
      } catch {
        // not a valid URL, fall through to html
      }
    }
    if (!isYoutube) {
      pending.push(node);
    }
  }

  flushPending();

  return segments;
};

/**
 * Get the links of the structured content
 *
 * @param item - The structured content
 * @returns The links of the structured content or an empty array if not found
 */
export const getLinks = (item: StructuredContent): ContentLink[] => {
  const links = item.contentFields
    ?.filter((field) => field.fieldReference === 'link')
    .map((linkContentField) => {
      const text = linkContentField.nestedContentFields.find((field) => field.fieldReference === 'linktext')
        ?.contentFieldValue?.data;
      const url = linkContentField.nestedContentFields.find((field) => field.fieldReference === 'linkurl')
        ?.contentFieldValue?.data;

      if (text === undefined || text.trim() === '' || url === undefined || url.trim() === '') {
        return null;
      }
      return { text, url };
    })
    .filter((link) => link !== null);

  return links ?? [];
};

/**
 * Get the documents of the structured content
 *
 * @param item - The structured content
 * @returns The documents of the structured content or an empty array if not found
 */
export const getDocuments = (item: StructuredContent) => {
  const documents = item.contentFields
    ?.filter((field) => field.fieldReference === 'document')
    .map((documentContentField) => documentContentField.contentFieldValue.document)
    .filter((document) => document !== undefined);

  return documents ?? [];
};

/**
 * Get the keywords of the structured content
 *
 * @param item - The structured content
 * @returns The keywords of the structured content or an empty array if not found
 */
export const getKeywords = (item: StructuredContent): Category[] => {
  return (
    item.taxonomyCategoryBriefs
      ?.filter((categoryBrief) => categoryBrief?.embeddedTaxonomyCategory?.type === 'TAG')
      .map((categoryBrief) => ({
        id: categoryBrief.taxonomyCategoryId,
        name: categoryBrief.taxonomyCategoryName,
        name_i18n: categoryBrief.embeddedTaxonomyCategory?.name_i18n ?? {},
        type: 'TAG',
      })) ?? []
  );
};

/**
 * Group articles by their category based on the navigation tree
 *
 * @param articles
 * @param navigationTreeItems
 * @returns An object where the keys are category titles and the values are arrays of articles
 *          belonging to those categories
 */
export const groupArticlesByCategory = (articles: StructuredContent[], navigationTreeItems: NavigationTreeItem[]) => {
  return navigationTreeItems.reduce(
    (acc, item) => {
      const categoryArticleIds = getCategoryArticleIds(item);
      const categoryArticles = articles.filter((article) => article.id && categoryArticleIds.includes(article.id));
      if (categoryArticles.length > 0) {
        acc[item.title] = categoryArticles;
      }
      return acc;
    },
    {} as Record<string, StructuredContent[]>,
  );
};

/**
 * Filter articles by their tags
 * @param articles The articles to filter
 * @param tagIds The tags to filter by
 * @returns The filtered articles
 */
export const filterArticlesByTags = (articles: StructuredContent[], tagIds: string[]) => {
  return articles.filter((article) => {
    const articleTags = getKeywords(article);
    return articleTags.some((tag) => tagIds.includes(`${tag.id}`));
  });
};

/** An article or a news item in the lists of the favorites and comments pages. */
interface SortableContent {
  title: string;
  externalReferenceCode?: string;
  dateCreated?: string;
}

/**
 * Sort articles based on the selected criteria
 * @param articles The articles to sort
 * @param sort The sorting criteria
 * @param suosikit The user's favorite articles - optional
 * @param getDate The date of an article for sorting by the newest or oldest, by default the creation date
 * @returns The sorted articles
 */
export const sortSuosikkiArticles = <T extends SortableContent>(
  articles: T[],
  sort: Sort,
  suosikit?: components['schemas']['SuosikkiDto'][],
  getDate: (item: T) => string | undefined = (item) => item.dateCreated,
) => {
  switch (sort) {
    case 'a-z':
      return articles.sort((a, b) => {
        return a.title.localeCompare(b.title);
      });
    case 'z-a':
      return articles.sort((a, b) => {
        return b.title.localeCompare(a.title);
      });
    case 'latest':
      return articles.sort((a, b) => {
        return new Date(getDate(b) ?? Date.now()).getTime() - new Date(getDate(a) ?? Date.now()).getTime();
      });
    case 'oldest':
      return articles.sort((a, b) => {
        return new Date(getDate(a) ?? Date.now()).getTime() - new Date(getDate(b) ?? Date.now()).getTime();
      });
    case 'latest-added-to-favorites':
      if (!suosikit) return articles;
      return articles.sort((a, b) => {
        const aDate = suosikit.find((suosikki) => suosikki.artikkeliErc === a.externalReferenceCode)?.luotu;
        const bDate = suosikit.find((suosikki) => suosikki.artikkeliErc === b.externalReferenceCode)?.luotu;
        return new Date(bDate ?? Date.now()).getTime() - new Date(aDate ?? Date.now()).getTime();
      });
    default:
      return articles;
  }
};

export const sortKommenttiArticles = <T extends SortableContent>(
  articles: T[],
  sort: Sort,
  kommentit?: components['schemas']['KommentoidutArtikkelitDto'][],
) => {
  switch (sort) {
    case 'a-z':
      return articles.sort((a, b) => {
        return a.title.localeCompare(b.title);
      });
    case 'z-a':
      return articles.sort((a, b) => {
        return b.title.localeCompare(a.title);
      });
    case 'latest':
      if (!kommentit) return articles;
      return articles.sort((a, b) => {
        const aDate = kommentit.find(
          (kommentti) => kommentti.artikkeliErc === a.externalReferenceCode,
        )?.uusinKommenttiAika;
        const bDate = kommentit.find(
          (kommentti) => kommentti.artikkeliErc === b.externalReferenceCode,
        )?.uusinKommenttiAika;
        return new Date(bDate ?? Date.now()).getTime() - new Date(aDate ?? Date.now()).getTime();
      });
    case 'oldest':
      if (!kommentit) return articles;
      return articles.sort((a, b) => {
        const aDate = kommentit.find(
          (kommentti) => kommentti.artikkeliErc === a.externalReferenceCode,
        )?.vanhinKommenttiAika;
        const bDate = kommentit.find(
          (kommentti) => kommentti.artikkeliErc === b.externalReferenceCode,
        )?.vanhinKommenttiAika;
        return new Date(aDate ?? Date.now()).getTime() - new Date(bDate ?? Date.now()).getTime();
      });
    default:
      return articles;
  }
};
