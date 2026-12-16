import type { StructuredContent } from '../src/types/cms-content';
import { navigation, type FakeBackend } from './backend';
import { expect, expectBreadcrumb, test } from './fixtures';

const NEWS_STRUCTURE_ID = navigation.contentStructures['jod-ohjaaja-cms-news']!;

/** News published on consecutive days, the newest first: "Uutinen 1" on 12.12.2026, "Uutinen 12" on 1.12.2026. */
const createNews = (count: number): StructuredContent[] =>
  Array.from({ length: count }, (_, index) => {
    const datePublished = new Date(Date.UTC(2026, 11, count - index, 9)).toISOString();
    return {
      id: 90000 + index,
      title: `Uutinen ${index + 1}`,
      contentStructureId: NEWS_STRUCTURE_ID,
      externalReferenceCode: `e2e-news-${index + 1}`,
      dateCreated: datePublished,
      dateModified: datePublished,
      datePublished,
      contentFields: [
        {
          fieldReference: 'ingress',
          contentFieldValue: { data: `Uutisen ${index + 1} tiivistelmä` },
          dataType: 'string',
          label: 'Tiivistelmä',
          name: 'ingress',
          nestedContentFields: [],
          repeatable: false,
        },
      ],
    };
  });

const addNews = (backend: FakeBackend, count: number) => {
  backend.features.NEWS = true;
  const news = createNews(count);
  backend.articles.push(...news);
  return news;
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

test('an updated news item keeps its place in the news listing', async ({ open, page, backend }) => {
  const news = addNews(backend, 3);
  news[2].dateModified = new Date(Date.UTC(2026, 11, 14)).toISOString();
  await open('ajankohtaista');

  await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText([
    'Uutinen 1',
    'Uutinen 2',
    'Uutinen 3',
  ]);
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

test('news listing works in the other languages', async ({ page, isMobile, open, backend }) => {
  addNews(backend, 1);

  await open('aktuellt', 'sv');
  await expect(page.getByRole('heading', { level: 1, name: 'Aktuellt' })).toBeVisible();
  await expect(page.getByRole('main').getByText('1 meddelande')).toBeVisible();

  await open('news', 'en');
  await expect(page.getByRole('heading', { level: 1, name: 'News' })).toBeVisible();
  await expect(page.getByRole('main').getByText('1 announcement')).toBeVisible();
  await expectBreadcrumb(page, isMobile, ['Guidance practitioner section', 'News'], 'Trail of breadcrumbs');
});
