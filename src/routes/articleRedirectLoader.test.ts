import { RouterContextProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getNewsByErc } from '@/services/cms-news-api';
import { getNavigationTreeItems } from '@/services/navigation-loader';
import { type NavigationTreeItem } from '@/types/cms-navigation';
import { type News } from '@/types/cms-news';

import articleRedirectLoader from './articleRedirectLoader';

vi.mock('@/i18n/config', () => ({ default: { language: 'fi' }, supportedLanguageCodes: ['fi', 'sv', 'en'] }));
vi.mock('@/services/cms-news-api', () => ({ getNewsByErc: vi.fn() }));
vi.mock('@/services/navigation-loader', () => ({ getNavigationTreeItems: vi.fn(), getContentStructureId: vi.fn() }));

const item = (type: NavigationTreeItem['type'], path: string, extra: Partial<NavigationTreeItem> = {}) =>
  ({ title: path, name: path, path, description: '', type, children: [], lng: 'fi', ...extra }) as NavigationTreeItem;

const news = (slug_i18n: News['slug_i18n']): News => ({
  id: 1,
  externalReferenceCode: 'news-erc',
  title: 'Uusi palvelu',
  datePublished: '2026-12-01T08:00:00Z',
  slug_i18n,
});

const redirect = async (articleErc: string, lng = 'fi') => {
  const url = new URL(`https://example.test/ohjaaja/${lng}/artikkeli/${articleErc}`);
  const response = (await articleRedirectLoader({
    request: new Request(url),
    params: { lng, articleErc },
    context: new RouterContextProvider(),
    url,
    pattern: '',
  })) as Response;
  return response.headers.get('Location');
};

describe('articleRedirectLoader', () => {
  beforeEach(() => {
    vi.mocked(getNewsByErc).mockReset();
    vi.mocked(getNavigationTreeItems).mockReturnValue([
      item('CategoryListing', 'kategoria', {
        children: [item('Article', 'artikkeli', { externalReferenceCode: 'a' })],
      }),
      item('NewsListing', 'ajankohtaista'),
    ]);
  });

  it('redirects to the article in the navigation without asking the CMS', async () => {
    expect(await redirect('a')).toBe('/fi/kategoria/artikkeli');
    expect(getNewsByErc).not.toHaveBeenCalled();
  });

  it('redirects to the news item with the ERC', async () => {
    vi.mocked(getNewsByErc).mockResolvedValue(news({ 'fi-FI': 'uusi-palvelu' }));
    expect(await redirect('news-erc')).toBe('/fi/ajankohtaista/uusi-palvelu');
    expect(getNewsByErc).toHaveBeenCalledWith('news-erc', 'fi');
  });

  it('redirects in the language of the URL, which i18n may not have changed to yet', async () => {
    vi.mocked(getNavigationTreeItems).mockReturnValue([item('NewsListing', 'aktuellt', { lng: 'sv' })]);
    vi.mocked(getNewsByErc).mockResolvedValue(news({ 'sv-SE': 'ny-tjanst' }));
    expect(await redirect('news-erc', 'sv')).toBe('/sv/aktuellt/ny-tjanst');
    expect(getNewsByErc).toHaveBeenCalledWith('news-erc', 'sv');
  });

  it('redirects to the news listing when the news item has no URL in the language', async () => {
    vi.mocked(getNewsByErc).mockResolvedValue(news({ 'sv-SE': 'ny-tjanst' }));
    expect(await redirect('news-erc')).toBe('/fi/ajankohtaista');
  });

  it('redirects to the front page for unknown content', async () => {
    vi.mocked(getNewsByErc).mockResolvedValue(undefined);
    expect(await redirect('unknown')).toBe('/fi');
  });

  it('redirects to the front page when the CMS fails', async () => {
    vi.mocked(getNewsByErc).mockRejectedValue(new Error('CMS API error: Forbidden'));
    expect(await redirect('expired')).toBe('/fi');
  });

  it('redirects to the front page without asking the CMS when there is no news listing', async () => {
    vi.mocked(getNavigationTreeItems).mockReturnValue([item('CategoryListing', 'kategoria')]);
    expect(await redirect('news-erc')).toBe('/fi');
    expect(getNewsByErc).not.toHaveBeenCalled();
  });
});
