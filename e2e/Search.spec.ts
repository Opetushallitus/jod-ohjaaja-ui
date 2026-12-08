import { crear, vahto } from './articles';
import { expect, test } from './fixtures';

test('searches from the header search field', async ({ page, isMobile, open }) => {
  await open();
  const header = page.getByTestId('app-header');
  if (isMobile) {
    // On narrow screens the search field opens from the search button.
    await header.getByRole('button', { name: 'Hae' }).click();
  }

  await header.getByRole('searchbox', { name: 'Hae Ohjaajan osiosta' }).fill('CREAR');
  await header.getByRole('button', { name: 'Hae' }).click();

  await expect(page).toHaveURL('/ohjaaja/fi/haku?q=CREAR');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'Etsi Ohjaajan osiosta' })).toBeVisible();
  await expect(main.getByText('Näytetään 1 tulos')).toBeVisible();
  await expect(main.getByRole('link', { name: new RegExp(crear.title) })).toBeVisible();
});

test('a new search on the search page updates the results', async ({ page, open }) => {
  await open('haku?q=CREAR');
  const main = page.getByRole('main');
  const searchField = main.getByRole('textbox', { name: 'Kirjoita hakusanat' });
  await expect(searchField).toHaveValue('CREAR');

  await searchField.fill('VAHTO');
  await main.getByRole('button', { name: 'Hae' }).click();

  await expect(page).toHaveURL('/ohjaaja/fi/haku?q=VAHTO');
  await expect(main.getByRole('link', { name: new RegExp(vahto.title) })).toBeVisible();
  await expect(main.getByRole('link', { name: new RegExp(crear.title) })).toBeHidden();
});

test('a too short search term is rejected', async ({ page, open }) => {
  await open('haku');
  const main = page.getByRole('main');

  await main.getByRole('textbox', { name: 'Kirjoita hakusanat' }).fill('ab');
  await main.getByRole('button', { name: 'Hae' }).click();

  await expect(main.getByText('Hakusanassa on oltava vähintään 3 merkkiä')).toBeVisible();
  await expect(page).toHaveURL('/ohjaaja/fi/haku');
});

test('an article keyword opens the search filtered by the keyword', async ({ page, isMobile, open }) => {
  await open(crear.path);

  await page.getByTestId('content-tags').getByRole('link', { name: 'Monialaisuus' }).click();

  await expect(page).toHaveURL('/ohjaaja/fi/haku?t=47796');
  const main = page.getByRole('main');
  await expect(main.getByText('Näytetään 1 tulos')).toBeVisible();
  await expect(main.getByRole('link', { name: new RegExp(crear.title) })).toBeVisible();
  if (isMobile) {
    // On narrow screens the filters are collapsed.
    await main.getByRole('button', { name: /^Suodata/ }).click();
  }
  const keywords = page.getByRole('group', { name: 'Asiasanat' });
  await expect(keywords.getByRole('checkbox', { name: 'Monialaisuus' })).toBeChecked();
  await expect(keywords.getByRole('checkbox', { name: 'Itsetuntemus' })).not.toBeChecked();
});

for (const { query, method } of [
  { query: 'ab', method: 'button' },
  { query: '  ab  ', method: 'enter' },
  { query: '', method: 'button' },
  { query: '   ', method: 'enter' },
]) {
  test(`short header search opens validation without searching: ${JSON.stringify(query)} via ${method}`, async ({
    page,
    open,
    isMobile,
  }) => {
    const searchRequests: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.endsWith('/structured-contents') && url.searchParams.has('search'))
        searchRequests.push(request.url());
    });
    await open();
    const header = page.getByTestId('app-header');
    if (isMobile) await header.getByRole('button', { name: 'Hae', exact: true }).click();
    const headerInput = header.getByRole('searchbox', { name: 'Hae Ohjaajan osiosta' });
    await headerInput.fill(query);
    if (method === 'enter') await headerInput.press('Enter');
    else await header.getByRole('button', { name: 'Hae', exact: true }).click();
    await expect(page).toHaveURL(`/ohjaaja/fi/haku?q=${query.trim()}`);
    const main = page.getByRole('main');
    await expect(main.getByRole('alert')).toHaveText('Hakusanassa on oltava vähintään 3 merkkiä');
    const input = main.getByRole('textbox', { name: 'Kirjoita hakusanat' });
    await expect(input).toHaveValue(query.trim());
    await expect(page.getByTestId('search-results-list')).toBeEmpty();
    await expect(page.getByTestId('search-results-count')).toBeHidden();
    expect(searchRequests).toEqual([]);

    await input.fill('  CREAR  ');
    await expect(main.getByRole('alert')).toBeHidden();
    await input.press('Enter');
    await expect(page).toHaveURL('/ohjaaja/fi/haku?q=CREAR');
    await expect(main.getByRole('link', { name: new RegExp(crear.title) })).toBeVisible();
  });
}

for (const path of ['haku', 'haku?q=', 'haku?q=ab']) {
  test(`direct short search clears previous results without requesting content: ${path}`, async ({ page, open }) => {
    await open('haku?q=CREAR');
    await expect(page.getByRole('main').getByRole('link', { name: new RegExp(crear.title) })).toBeVisible();
    const searchRequests: string[] = [];
    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.pathname.endsWith('/structured-contents') && url.searchParams.has('search'))
        searchRequests.push(request.url());
    });
    await open(path);
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1, name: 'Etsi Ohjaajan osiosta' })).toBeVisible();
    if (path.includes('?'))
      await expect(main.getByRole('alert')).toHaveText('Hakusanassa on oltava vähintään 3 merkkiä');
    else await expect(main.getByRole('alert')).toBeHidden();
    await expect(page.getByTestId('search-results-list')).toBeEmpty();
    await expect(page.getByTestId('search-results-count')).toBeHidden();
    expect(searchRequests).toEqual([]);
  });
}
