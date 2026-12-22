import { replace, RouteObject } from 'react-router';

import { NoteStackProvider } from '@jod/design-system';

import { withOhjaajaContext } from '@/auth';
import { ModalProvider } from '@/hooks/useModal';
import i18n, { supportedLanguageCodes } from '@/i18n/config';
import { Article, getArticleLoader } from '@/routes/Article';
import { getNavigationTreeItems } from '@/services/navigation-loader';
import { NavigationTreeItem } from '@/types/cms-navigation';
import { getNewsListing } from '@/utils/navigation-paths';

import articleRedirectLoader from './articleRedirectLoader';
import { getCategoryListingLoader } from './CategoryListing';
import CategoryListing from './CategoryListing/CategoryListing';
import { CategoryMain, getMainCategoryContentLoader } from './CategoryMain';
import { Home, homeLoader } from './Home';
import LoginPage from './LoginPage/LoginPage';
import { getNewsArticleLoader, NewsArticle, newsArticleHandle, NewsArticleErrorBoundary } from './NewsArticle';
import { getNewsListingLoader, NewsListing } from './NewsListing';
import { Comments, Details, Favorites, ownCommentsLoader, Preferences, Profile, profileDetailsLoader } from './Profile';
import ProfileFront from './Profile/ProfileFront/ProfileFront';
import { ErrorBoundary, NoMatch, Root, rootLoader } from './Root';
import { Search, searchLoader } from './Search';

// Routes are created on demand because the translations used in the slugs are loaded asynchronously.
const createProfileRoutes = () =>
  supportedLanguageCodes.map(
    (lng) =>
      ({
        id: `{slugs.profile.index}|${lng}`,
        path: i18n.t('slugs.profile.index', { lng }),
        element: <Profile />,
        handle: {
          title: i18n.t('profile.front.title', { lng }),
        },
        loader: withOhjaajaContext(() => null),
        children: [
          {
            index: true,
            loader: () => replace(i18n.t('slugs.profile.front', { lng })),
          },
          {
            id: `{slugs.profile.front}|${lng}`,
            path: i18n.t('slugs.profile.front', { lng }),
            element: <ProfileFront />,
          },
          {
            id: `{slugs.profile.details}|${lng}`,
            path: i18n.t('slugs.profile.details', { lng }),
            element: <Details />,
            handle: {
              title: i18n.t('profile.details.title', { lng }),
            },
            loader: withOhjaajaContext(profileDetailsLoader, true),
          },
          {
            id: `{slugs.profile.favorites}|${lng}`,
            path: i18n.t('slugs.profile.favorites', { lng }),
            element: <Favorites />,
            handle: {
              title: i18n.t('profile.favorites.title', { lng }),
            },
          },
          {
            id: `{slugs.profile.comments}|${lng}`,
            path: i18n.t('slugs.profile.comments', { lng }),
            element: <Comments />,
            handle: {
              title: i18n.t('profile.comments.title', { lng }),
            },
            loader: withOhjaajaContext(ownCommentsLoader, true),
          },
          {
            id: `{slugs.profile.preferences}|${lng}`,
            path: i18n.t('slugs.profile.preferences', { lng }),
            element: <Preferences />,
            handle: {
              title: i18n.t('profile.preferences.title', { lng }),
            },
          },
        ],
      }) as RouteObject,
  );

const createShortArticleRoutes = () =>
  supportedLanguageCodes.map(
    (lng) =>
      ({
        id: `article-short|${lng}`,
        path: i18n.t('slugs.article.short', { lng }),
        loader: articleRedirectLoader,
        element: <div></div>,
      }) as RouteObject,
  );

const createProfileLoginPageRoutes = () =>
  supportedLanguageCodes.map(
    (lng) =>
      ({
        id: `{slugs.profile.login}|${lng}`,
        path: i18n.t('slugs.profile.login', { lng }),
        element: <LoginPage />,
        handle: {
          title: i18n.t('common:login', { lng }),
        },
      }) as RouteObject,
  );

const createRootRoute = (): RouteObject => ({
  id: 'root',
  path: '/:lng',
  loader: withOhjaajaContext(rootLoader, false),
  element: (
    <NoteStackProvider>
      <ModalProvider>
        <Root />
      </ModalProvider>
    </NoteStackProvider>
  ),
  errorElement: <ErrorBoundary />,
  children: [
    {
      index: true,
      element: <Home />,
      loader: withOhjaajaContext(homeLoader, false),
    },
    ...createProfileRoutes(),
    ...createShortArticleRoutes(),
    ...createProfileLoginPageRoutes(),
    { path: '*', element: <NoMatch /> },
  ],
});

const createSearchRoutes = (): RouteObject[] =>
  supportedLanguageCodes.map((lng) => ({
    id: `{slugs.search}|${lng}`,
    path: i18n.t('slugs.search', { lng }),
    handle: {
      title: i18n.t('search.title', { lng }),
    },
    element: <Search />,
    loader: searchLoader,
  }));

let routes: RouteObject[] = [];

export const getRoutes = (): RouteObject[] => {
  if (routes.length === 0) {
    routes = createRoutes();
  }

  return routes;
};

const createRoutes = (): RouteObject[] => {
  const navigationTreeItems = getNavigationTreeItems();

  const routes = navigationTreeItems.map(getRoute);
  const rootRoute = createRootRoute();
  rootRoute.children?.push(...routes, ...createSearchRoutes());
  return [
    {
      path: '/',
      loader: () => replace(`/${i18n.language}`),
    },
    rootRoute,
  ];
};

const getRoute = (navigationTreeItem: NavigationTreeItem): RouteObject => {
  const route = {
    id: `${navigationTreeItem.type}|${navigationTreeItem.name}|${navigationTreeItem.lng}`,
    path: navigationTreeItem.path,
    handle: {
      type: navigationTreeItem.type,
      title: navigationTreeItem.title,
      description: navigationTreeItem.description,
    },
  };

  if (getNewsListing(navigationTreeItem.lng)?.item === navigationTreeItem) {
    // The news are not in the navigation, so their route is after the navigation items under the listing
    return {
      ...route,
      children: [
        { index: true, element: getElement(navigationTreeItem), loader: getLoader(navigationTreeItem) },
        ...navigationTreeItem.children.map(getRoute),
        createNewsArticleRoute(navigationTreeItem),
      ],
    };
  } else if (navigationTreeItem.children.length === 0) {
    return {
      ...route,
      loader: getLoader(navigationTreeItem),
      element: getElement(navigationTreeItem),
    };
  } else {
    return {
      ...route,
      children: [
        {
          index: true,
          element: getElement(navigationTreeItem),
          loader: getLoader(navigationTreeItem),
        },
        ...navigationTreeItem.children.map(getRoute),
      ],
    };
  }
};

const createNewsArticleRoute = (newsListing: NavigationTreeItem): RouteObject => ({
  id: `NewsArticle|${newsListing.lng}`,
  path: ':newsSlug',
  handle: newsArticleHandle,
  loader: withOhjaajaContext(getNewsArticleLoader(newsListing), false),
  element: <NewsArticle />,
  errorElement: <NewsArticleErrorBoundary />,
});

const getLoader = (navigationTreeItem: NavigationTreeItem) => {
  switch (navigationTreeItem.type) {
    case 'CategoryMain':
      return withOhjaajaContext(
        getMainCategoryContentLoader(navigationTreeItem.categoryId ?? 0, navigationTreeItem.type),
        false,
      );
    case 'CategoryListing':
    case 'StudyProgramsListing':
      return withOhjaajaContext(
        getCategoryListingLoader(navigationTreeItem.categoryId ?? 0, navigationTreeItem.type),
        false,
      );
    case 'NewsListing':
      return withOhjaajaContext(getNewsListingLoader(navigationTreeItem), false);
    case 'Article':
      return withOhjaajaContext(
        getArticleLoader(navigationTreeItem.articleId ?? 0, navigationTreeItem.externalReferenceCode),
        false,
      );
  }
};

const getElement = (navigationTreeItem: NavigationTreeItem) => {
  switch (navigationTreeItem.type) {
    case 'CategoryMain':
      return <CategoryMain />;
    case 'CategoryListing':
    case 'StudyProgramsListing':
      return <CategoryListing />;
    case 'NewsListing':
      return <NewsListing />;
    case 'Article':
      return <Article />;
  }
  return undefined;
};
