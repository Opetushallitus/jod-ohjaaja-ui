import type { ContentField, StructuredContent } from '../src/types/cms-content';
import { crear } from './articles';
import { type FakeBackend, type FakeNews, navigation } from './backend';
import { expect, expectBreadcrumb, test } from './fixtures';

const NEWS_STRUCTURE_ID = navigation.contentStructures['jod-ohjaaja-cms-news']!;

const field = (fieldReference: string, data: string, nestedContentFields: ContentField[] = []): ContentField => ({
  fieldReference,
  contentFieldValue: { data },
  dataType: 'string',
  label: fieldReference,
  name: fieldReference,
  nestedContentFields,
  repeatable: false,
});

interface TestNews {
  /** The news item in the news API of the CMS, with its URLs. */
  news: FakeNews;
  /** The content of the news item in headless delivery. */
  content: StructuredContent;
}

/**
 * News published on consecutive days, the newest first: "Uutinen 1" on 12.12.2026, "Uutinen 12" on 1.12.2026. They are
 * in Finnish only, with an ingress, a body and a link to more information.
 */
const createNews = (count: number): TestNews[] =>
  Array.from({ length: count }, (_, index) => {
    const id = 90000 + index;
    const title = `Uutinen ${index + 1}`;
    const ingress = `Uutisen ${index + 1} tiivistelmä`;
    const externalReferenceCode = `e2e-news-${index + 1}`;
    const datePublished = new Date(Date.UTC(2026, 11, count - index, 9)).toISOString();
    return {
      news: {
        id,
        externalReferenceCode,
        datePublished,
        titles: { 'fi-FI': title },
        ingress,
        slug_i18n: { 'fi-FI': `uutinen-${index + 1}` },
      },
      content: {
        id,
        title,
        contentStructureId: NEWS_STRUCTURE_ID,
        externalReferenceCode,
        dateCreated: datePublished,
        dateModified: datePublished,
        datePublished,
        availableLanguages: ['fi-FI'],
        contentFields: [
          field('ingress', ingress),
          field('content', `<p>Uutisen ${index + 1} sisältö.</p>`),
          field('link', '', [field('linktext', 'Lue lisää'), field('linkurl', 'https://example.com/lisaa')]),
        ],
      },
    };
  });

const addNews = (backend: FakeBackend, count: number) => {
  backend.features.NEWS = true;
  const items = createNews(count);
  backend.news.push(...items.map(({ news }) => news));
  backend.articles.push(...items.map(({ content }) => content));
  return items;
};

test('news listing is not in the menu or the routes when the NEWS feature is off', async ({ page, open }) => {
  await open();
  await page.getByTestId('open-nav-menu').click();
  const menu = page.getByRole('navigation', { name: 'Päänavigaatio' });
  await expect(menu.getByRole('link', { name: 'Ohjaajan tietosisällöt' })).toBeVisible();
  await expect(menu.getByRole('link', { name: 'Ajankohtaista' })).toBeHidden();

  await open('ajankohtaista');
  await expect(page.getByRole('heading', { level: 1, name: 'Hups! Sivua ei löytynyt' })).toBeVisible();
});

test('news listing opens from the menu and lists the news newest first', async ({ page, isMobile, open, backend }) => {
  addNews(backend, 3);
  await open();

  await page.getByTestId('open-nav-menu').click();
  const menu = page.getByRole('navigation', { name: 'Päänavigaatio' });
  await menu.getByRole('link', { name: 'Ajankohtaista' }).click();

  await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'Ajankohtaista' })).toBeVisible();
  await expect(main.getByText('Ajankohtaista Ohjaajan osiosta.')).toBeVisible();
  await expect(main.getByText('3 ilmoitusta')).toBeVisible();
  await expect(main.getByRole('heading', { level: 2 })).toHaveText(['Uutinen 1', 'Uutinen 2', 'Uutinen 3']);
  await expect(main.getByRole('listitem').first()).toContainText('3.12.2026');
  await expect(main.getByRole('listitem').first()).toContainText('Uutisen 1 tiivistelmä');
  await expectBreadcrumb(page, isMobile, ['Ohjaajan osio', 'Ajankohtaista']);
});

test('news listing is paginated', async ({ page, open, backend }) => {
  addNews(backend, 12);
  await open('ajankohtaista');

  const main = page.getByRole('main');
  await expect(main.getByText('12 ilmoitusta')).toBeVisible();
  await expect(main.getByRole('heading', { level: 2 })).toHaveCount(10);

  await main.getByRole('button', { name: 'Sivu 2' }).click();

  await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista?p=2');
  await expect(main.getByRole('heading', { level: 2 })).toHaveText(['Uutinen 11', 'Uutinen 12']);
});

test('a page past the last one opens the last page of the same news listing', async ({ page, open, backend }) => {
  addNews(backend, 12);
  const [newsListing] = backend.navigation.navigationItems;
  backend.navigation.navigationItems.push({
    ...structuredClone(newsListing),
    id: 42501,
    externalReferenceCode: 'e2e-another-news-listing',
    name: 'Toinen',
    name_i18n: { 'fi-FI': 'Toinen', 'en-US': 'Another', 'sv-SE': 'Annan' },
    slug: 'toinen',
    slug_i18n: { 'fi-FI': 'toinen', 'en-US': 'another', 'sv-SE': 'annan' },
  });

  await open('ajankohtaista?p=5');
  await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista?p=2');
  await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(['Uutinen 11', 'Uutinen 12']);

  await open('toinen?p=5');
  await expect(page).toHaveURL('/ohjaaja/fi/toinen?p=2');
  await expect(page.getByRole('heading', { level: 1, name: 'Toinen' })).toBeVisible();
});

test('news listing lists the news that have a URL in its language', async ({ page, isMobile, open, backend }) => {
  const [{ news }] = addNews(backend, 2);
  news.titles['sv-SE'] = 'Ny tjänst';
  news.slug_i18n['sv-SE'] = 'ny-tjanst';

  await open('aktuellt', 'sv');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'Aktuellt' })).toBeVisible();
  await expect(main.getByText('1 meddelande')).toBeVisible();
  await main.getByRole('link', { name: 'Ny tjänst' }).click();
  await expect(page).toHaveURL('/ohjaaja/sv/aktuellt/ny-tjanst');
  await expect(page.getByRole('heading', { level: 1, name: 'Ny tjänst' })).toBeVisible();

  await open('news', 'en');
  await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  await expect(page.getByRole('main').getByText('No announcements')).toBeVisible();
  await expectBreadcrumb(page, isMobile, ['Guidance practitioner section', 'News'], 'Trail of breadcrumbs');
});

test.describe('news page', () => {
  test('opens from the news listing and shows the news item', async ({ page, isMobile, open, backend }) => {
    const [, { content }] = addNews(backend, 2);
    // A news item may be written before it is published: the page shows when it was published.
    content.dateCreated = new Date(Date.UTC(2026, 10, 20, 9)).toISOString();
    await open('ajankohtaista');

    await page.getByRole('main').getByRole('link', { name: 'Uutinen 2' }).click();

    await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista/uutinen-2');
    await expect(page).toHaveTitle('Uutinen 2');
    const news = page.getByTestId('content-details');
    await expect(news.getByRole('heading', { level: 1, name: 'Uutinen 2' })).toBeVisible();
    await expect(news.getByTestId('content-created')).toHaveText(/Luotu:\s*1\.12\.2026$/);
    await expect(news.getByTestId('content-body')).toHaveText('Uutisen 2 sisältö.');
    // The ingress is shown in the listing and in the description of the page, not on the page itself.
    await expect(news).not.toContainText('Uutisen 2 tiivistelmä');
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Uutisen 2 tiivistelmä');
    await expect(news.getByRole('heading', { name: 'Lisätietoja' })).toBeVisible();
    await expect(news.getByRole('link', { name: /^Lue lisää/ })).toHaveAttribute('href', 'https://example.com/lisaa');
    await expect(news.getByRole('button', { name: 'Tallenna suosikiksi' })).toBeVisible();
    await expect(news.getByRole('button', { name: 'Jaa' })).toBeVisible();
    await expect(news.getByRole('button', { name: 'Tulosta' })).toHaveCount(0);
    if (!isMobile) {
      // Without an image the actions are on the right of the dates.
      const dates = (await news.getByTestId('content-created').boundingBox())!;
      const favorite = (await news.getByTestId('action-favorite').boundingBox())!;
      expect(favorite.x).toBeGreaterThan(dates.x + dates.width);
      expect(Math.abs(favorite.y - dates.y)).toBeLessThan(dates.height);
    }
    await expectBreadcrumb(page, isMobile, ['Ohjaajan osio', 'Ajankohtaista', 'Uutinen 2']);

    await news.getByRole('link', { name: 'Ajankohtaista' }).click();
    await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista');
  });

  test('records the view of the news item', async ({ page, open, backend }) => {
    const [{ news }] = addNews(backend, 1);
    backend.signIn();

    await open('ajankohtaista/uutinen-1');

    await expect(page.getByRole('heading', { level: 1, name: 'Uutinen 1' })).toBeVisible();
    await expect.poll(() => backend.viewedArticleErcs).toEqual([news.externalReferenceCode]);
  });

  test('prints the news item without the actions', async ({ page, open, backend }) => {
    addNews(backend, 1);
    await open('ajankohtaista/uutinen-1');
    const news = page.getByTestId('content-details');
    await expect(news.getByRole('heading', { level: 1, name: 'Uutinen 1' })).toBeVisible();

    await page.emulateMedia({ media: 'print' });

    await expect(news.getByTestId('content-body')).toBeVisible();
    await expect(news.getByTestId('content-actions')).toBeHidden();
    await expect(news.getByTestId('news-article-listing-link')).toBeHidden();
  });

  test('changes the language to the translation, or to the news listing without one', async ({
    page,
    open,
    backend,
  }) => {
    const [{ news }] = addNews(backend, 1);
    news.titles = { 'fi-FI': 'Uusi palvelu', 'sv-SE': 'Ny tjänst' };
    news.slug_i18n = { 'fi-FI': 'uusi-palvelu', 'sv-SE': 'ny-tjanst' };
    await open('ajankohtaista/uusi-palvelu');
    await expect(page.getByRole('heading', { level: 1, name: 'Uusi palvelu' })).toBeVisible();

    await page.getByTestId('language-button-trigger').click();
    await page.getByRole('link', { name: 'På svenska' }).click();

    await expect(page).toHaveURL('/ohjaaja/sv/aktuellt/ny-tjanst');
    await expect(page.getByRole('heading', { level: 1, name: 'Ny tjänst' })).toBeVisible();

    await page.getByTestId('language-button-trigger').click();
    await page.getByRole('link', { name: 'In English' }).click();

    await expect(page).toHaveURL('/ohjaaja/en/news');
    await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  });

  test('the link to the content by its ERC opens the news item', async ({ page, open, backend }) => {
    const [{ news }] = addNews(backend, 1);

    await open(`artikkeli/${news.externalReferenceCode}`);

    await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista/uutinen-1');
    await expect(page.getByRole('heading', { level: 1, name: 'Uutinen 1' })).toBeVisible();

    // Without a URL in the language, the link opens the news listing.
    await open(`artikkeli/${news.externalReferenceCode}`, 'sv');
    await expect(page).toHaveURL('/ohjaaja/sv/aktuellt');
  });

  test('an unknown news item shows the not found page', async ({ page, open, backend }) => {
    addNews(backend, 1);

    await open('ajankohtaista/tuntematon');

    await expect(page.getByRole('heading', { level: 1, name: 'Hups! Sivua ei löytynyt' })).toBeVisible();
  });

  test('news page is not available when the NEWS feature is off', async ({ page, open, backend }) => {
    const [{ news }] = addNews(backend, 1);
    backend.features.NEWS = false;

    await open('ajankohtaista/uutinen-1');
    await expect(page.getByRole('heading', { level: 1, name: 'Hups! Sivua ei löytynyt' })).toBeVisible();

    await open(`artikkeli/${news.externalReferenceCode}`);
    await expect(page).toHaveURL('/ohjaaja/fi');
  });

  test('the news stay under the news listing of the CMS when another one is above it', async ({
    page,
    open,
    backend,
  }) => {
    addNews(backend, 1);
    const [newsListing] = backend.navigation.navigationItems;
    backend.navigation.navigationItems.unshift({
      ...structuredClone(newsListing),
      id: 42501,
      externalReferenceCode: 'e2e-another-news-listing',
      name: 'Toinen',
      name_i18n: { 'fi-FI': 'Toinen', 'en-US': 'Another', 'sv-SE': 'Annan' },
      slug: 'toinen',
      slug_i18n: { 'fi-FI': 'toinen', 'en-US': 'another', 'sv-SE': 'annan' },
    });

    await open('ajankohtaista/uutinen-1');
    await expect(page.getByRole('heading', { level: 1, name: 'Uutinen 1' })).toBeVisible();

    await open('toinen');
    await expect(page.getByRole('heading', { level: 1, name: 'Toinen' })).toBeVisible();
  });

  test('navigation items under the news listing keep their pages', async ({ page, open, backend }) => {
    addNews(backend, 1);
    const [newsListing, categoryListing] = backend.navigation.navigationItems;
    newsListing.children.push({
      ...structuredClone(categoryListing),
      id: 42502,
      name: 'Arkisto',
      name_i18n: { 'fi-FI': 'Arkisto', 'en-US': 'Archive', 'sv-SE': 'Arkiv' },
      slug: 'arkisto',
      slug_i18n: { 'fi-FI': 'arkisto', 'en-US': 'archive', 'sv-SE': 'arkiv' },
      children: [],
    });

    await open('ajankohtaista/arkisto');
    await expect(page.getByRole('heading', { level: 1, name: 'Arkisto' })).toBeVisible();

    await open('ajankohtaista/uutinen-1');
    await expect(page.getByRole('heading', { level: 1, name: 'Uutinen 1' })).toBeVisible();
  });
});

test.describe('home page news', () => {
  test('shows the three newest news beside the login card and links to the news listing', async ({
    page,
    open,
    backend,
  }) => {
    addNews(backend, 4);
    await open();

    const home = page.getByTestId('home-content');
    await expect(home.getByRole('heading', { level: 2 })).toHaveText([
      'Uudet sisällöt',
      'Suositut sisällöt',
      'Ajankohtaista',
      'Kirjaudu Ohjaajan osioon',
    ]);
    const feed = page.getByTestId('news-feed');
    await expect(feed.getByRole('heading', { level: 3 })).toHaveText(['Uutinen 1', 'Uutinen 2', 'Uutinen 3']);
    await expect(feed.getByRole('listitem').first()).toContainText('4.12.2026');

    await feed.getByRole('link', { name: 'Katso kaikki ajankohtaiset' }).click();
    await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista');
  });

  test('shows the news beside the favorites card for a signed-in user', async ({ page, open, backend }) => {
    backend.signIn();
    addNews(backend, 1);
    await open();

    await expect(page.getByTestId('home-content').getByRole('heading', { level: 2 }).first()).toHaveText(
      'Suositut sisällöt',
    );
    const feed = page.getByTestId('news-feed');
    await expect(feed.getByRole('heading', { level: 2 })).toHaveText(['Ajankohtaista', 'Suosikit']);
    await expect(page.getByTestId('home-content').getByRole('heading', { level: 2 }).nth(3)).toHaveText(
      'Uudet sisällöt',
    );
  });

  test('is not shown without news', async ({ page, open, backend }) => {
    backend.features.NEWS = true;
    await open();

    await expect(page.getByRole('heading', { level: 2, name: 'Kirjaudu Ohjaajan osioon' })).toBeVisible();
    await expect(page.getByTestId('news-feed')).toBeHidden();
  });

  test('is not shown while the NEWS feature is off', async ({ page, open, backend }) => {
    addNews(backend, 1);
    backend.features.NEWS = false;
    await open();

    await expect(page.getByRole('heading', { level: 2, name: 'Kirjaudu Ohjaajan osioon' })).toBeVisible();
    await expect(page.getByTestId('news-feed')).toBeHidden();
  });
});

test.describe('favorite and commented news', () => {
  test.beforeEach(({ backend }) => {
    backend.signIn();
  });

  test('a news item saved as a favorite is in the favorites under the news listing', async ({
    page,
    open,
    backend,
  }) => {
    const [{ news }] = addNews(backend, 4);
    backend.suosikit.push(
      { id: 's1', artikkeliErc: crear.erc, luotu: '2026-12-10T00:00:00Z' },
      { id: 's2', artikkeliErc: 'e2e-news-3', luotu: '2026-12-11T00:00:00Z' },
      { id: 's3', artikkeliErc: 'e2e-news-2', luotu: '2026-12-12T00:00:00Z' },
    );
    await open('ajankohtaista/uutinen-1');

    await page.getByTestId('content-details').getByRole('button', { name: 'Tallenna suosikiksi' }).click();
    await expect(page.getByText('Suosikki lisätty.')).toBeVisible();
    expect(backend.suosikit.at(-1)?.artikkeliErc).toBe(news.externalReferenceCode);

    await open('ohjaajan-profiili/suosikit');
    const main = page.getByRole('main');
    await expect(main.getByText('Olet tallentanut 4 suosikkia.')).toBeVisible();
    await expect(page.getByTestId('favorites-content').getByRole('heading', { level: 2 })).toHaveText([
      'Ajankohtaista (3)',
      'Asiakastyön tueksi (1)',
    ]);
    const newsTitles = page.getByTestId('favorites-news-group-items').getByRole('heading', { level: 3 });
    await expect(newsTitles).toHaveText(['Uutinen 1', 'Uutinen 2', 'Uutinen 3']);

    await main.getByRole('button', { name: 'Järjestä' }).click();
    await page.getByRole('radio', { name: 'Vanhimmasta uusimpaan' }).click();
    await expect(newsTitles).toHaveText(['Uutinen 3', 'Uutinen 2', 'Uutinen 1']);
    await page.keyboard.press('Escape');

    await main.getByRole('link', { name: 'Uutinen 2' }).click();
    await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista/uutinen-2');
  });

  test('a news item can be removed from the favorites in the listing', async ({ page, open, backend }) => {
    addNews(backend, 2);
    backend.suosikit.push(
      { id: 's1', artikkeliErc: 'e2e-news-1', luotu: '2026-12-11T00:00:00Z' },
      { id: 's2', artikkeliErc: 'e2e-news-2', luotu: '2026-12-12T00:00:00Z' },
    );
    await open('ohjaajan-profiili/suosikit');

    const items = page.getByTestId('favorites-news-group-items').getByRole('listitem');
    await items.filter({ hasText: 'Uutinen 1' }).getByRole('button', { name: 'Poista suosikeista' }).click();

    await expect(page.getByText('Suosikki poistettu.')).toBeVisible();
    await expect(items.getByRole('heading', { level: 3 })).toHaveText(['Uutinen 2']);
    await expect(page.getByRole('heading', { level: 2, name: 'Ajankohtaista (1)' })).toBeVisible();
    expect(backend.suosikit.map(({ artikkeliErc }) => artikkeliErc)).toEqual(['e2e-news-2']);
  });

  test('a commented news item is in the own comments under the news listing', async ({ page, open, backend }) => {
    addNews(backend, 1);
    await open('ajankohtaista/uutinen-1');

    const comments = page.getByTestId('comments');
    await comments.getByRole('textbox').fill('Kommentti uutiseen');
    await comments.getByRole('button', { name: 'Lähetä' }).click();
    await expect(comments.getByTestId('comment-text')).toHaveText(['Kommentti uutiseen']);

    await open('ohjaajan-profiili/omat-kommentit');
    const main = page.getByRole('main');
    await expect(main.getByText('Olet jättänyt kommentteja 1 sisältöön.')).toBeVisible();
    await expect(main.getByRole('heading', { level: 2, name: 'Ajankohtaista (1)' })).toBeVisible();

    await main.getByRole('link', { name: 'Uutinen 1' }).click();
    await expect(page).toHaveURL('/ohjaaja/fi/ajankohtaista/uutinen-1');
    await expect(page.getByTestId('comments').getByTestId('comment-text')).toHaveText(['Kommentti uutiseen']);
  });

  test('the comments of a news item are hidden when the COMMENTS feature is off', async ({ page, open, backend }) => {
    addNews(backend, 1);
    backend.features.COMMENTS = false;
    const featureChecked = page.waitForResponse('**/api/feature/COMMENTS');
    await open('ajankohtaista/uutinen-1');
    await featureChecked;

    await expect(page.getByTestId('content-details')).toBeVisible();
    await expect(page.getByTestId('comments')).toBeHidden();
  });
});
