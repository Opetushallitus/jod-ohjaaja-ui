import { beforeEach, describe, expect, it, vi } from 'vitest';

import { addArtikkelinKatselu } from '@/api/artikkelinKatselu';
import { CMSError } from '@/services/cms-api';
import { getContentByArticleId } from '@/services/cms-article-api';
import { getNewsBySlug } from '@/services/cms-news-api';

import getNewsArticleLoader, { type LoaderData, newsArticleHandle } from './loader';

vi.mock('@/api/artikkelinKatselu', () => ({ addArtikkelinKatselu: vi.fn() }));
vi.mock('@/services/cms-article-api', () => ({ getContentByArticleId: vi.fn() }));
vi.mock('@/services/cms-news-api', () => ({ getNewsBySlug: vi.fn() }));

const found = {
  id: 7,
  title: 'Ny tjänst',
  externalReferenceCode: 'news-erc',
  datePublished: '2026-12-01T08:00:00Z',
  slug_i18n: { 'fi-FI': 'uusi-palvelu', 'sv-SE': 'ny-tjanst' },
};

const load = (newsSlug: string) => {
  const url = new URL(`https://example.test/ohjaaja/sv/aktuellt/${newsSlug}`);
  return getNewsArticleLoader({ title: 'Aktuellt', lng: 'sv' })({
    request: new Request(url),
    params: { newsSlug },
    context: null,
    url,
    pattern: '',
  });
};

describe('news article loader', () => {
  beforeEach(() => {
    vi.mocked(getNewsBySlug).mockReset();
    vi.mocked(getContentByArticleId).mockReset();
    vi.mocked(addArtikkelinKatselu).mockReset();
  });

  it('loads the news item at the slug in the language of the route and records the view', async () => {
    vi.mocked(getNewsBySlug).mockResolvedValue(found);
    vi.mocked(getContentByArticleId).mockResolvedValue({ id: 7, title: 'Ny tjänst' });

    const result = await load('ny-tjanst');

    expect(getNewsBySlug).toHaveBeenCalledWith('ny-tjanst', 'sv');
    expect(getContentByArticleId).toHaveBeenCalledWith(7, 'sv');
    expect(addArtikkelinKatselu).toHaveBeenCalledWith('news-erc');
    expect(result).toEqual({
      news: { id: 7, title: 'Ny tjänst' },
      slugs: { 'fi-FI': 'uusi-palvelu', 'sv-SE': 'ny-tjanst' },
      newsListingTitle: 'Aktuellt',
    });
  });

  it('responds with not found for an unknown slug, without recording a view', async () => {
    vi.mocked(getNewsBySlug).mockResolvedValue(undefined);

    await expect(load('tuntematon')).rejects.toMatchObject({ init: { status: 404 } });
    expect(addArtikkelinKatselu).not.toHaveBeenCalled();
    expect(getContentByArticleId).not.toHaveBeenCalled();
  });

  it.each([403, 404])('responds with not found when the CMS does not give the content: %i', async (status) => {
    vi.mocked(getNewsBySlug).mockResolvedValue(found);
    vi.mocked(getContentByArticleId).mockRejectedValue(new CMSError(status, 'Error'));

    await expect(load('ny-tjanst')).rejects.toMatchObject({ init: { status: 404 } });
  });

  it('rethrows other errors of the CMS', async () => {
    vi.mocked(getNewsBySlug).mockRejectedValue(new CMSError(500, 'Internal Server Error'));

    await expect(load('ny-tjanst')).rejects.toBeInstanceOf(CMSError);
  });
});

describe('news article route handle', () => {
  const data = {
    news: { id: 7, title: 'Ny tjänst' },
    slugs: { 'fi-FI': 'uusi-palvelu-aanet', 'sv-SE': 'ny-tjanst' },
    newsListingTitle: 'Aktuellt',
  } satisfies LoaderData;

  it('shows the title of the news item in the breadcrumb', () => {
    expect(newsArticleHandle.getBreadcrumbTitle(data)).toBe('Ny tjänst');
  });

  it('is at its slug in each language it has a URL in', () => {
    expect(newsArticleHandle.getLocalizedPathSegment('fi', data)).toBe('uusi-palvelu-aanet');
    expect(newsArticleHandle.getLocalizedPathSegment('sv', data)).toBe('ny-tjanst');
    expect(newsArticleHandle.getLocalizedPathSegment('en', data)).toBeNull();
  });
});
