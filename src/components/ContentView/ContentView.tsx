import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useShallow } from 'zustand/react/shallow';

import { CookieConsentGuard, cx } from '@jod/design-system';
import {
  JodDownload,
  JodFavorite,
  JodFavoriteFilled,
  JodOpenInNew,
  JodPrint,
  JodShare,
} from '@jod/design-system/icons';

import { useFeature } from '@/hooks/useFeatures/useFeatures';
import { useLoginLink } from '@/hooks/useLoginLink';
import { useModal } from '@/hooks/useModal';
import { useOhjaajaProfile } from '@/stores/useSessionManagerStore';
import { useSuosikitStore } from '@/stores/useSuosikitStore';
import { ContentDocument, ContentLink, type StructuredContent } from '@/types/cms-content';
import {
  getAdaptiveMediaSrc,
  getContentSegments,
  getDocuments,
  getImage,
  getIngress,
  getKeywords,
  getLinks,
} from '@/utils/cms';
import { getSearchUrl } from '@/utils/navigation';
import { getRichTextClasses } from '@/utils/rich-text';
import { getLinkTo } from '@/utils/routeUtils';
import { share } from '@/utils/share';

import { createLoginDialogFooter } from '../createLoginDialogFooter';
import { FeatureCard } from '../FeatureCard/FeatureCard';
import GuidanceCard from '../GuidanceCard/GuidanceCard';
import { MainLayout } from '../MainLayout/MainLayout';

interface ActionButtonProps {
  label: string;
  icon: React.ReactNode;
  className?: string;
  onClick: () => void;
}

const ActionButton = ({ label, icon, className = '', onClick, ...rest }: ActionButtonProps) => {
  return (
    <button
      aria-label={label}
      className={cx(
        'flex cursor-pointer items-center gap-x-3 p-2 text-button-sm text-nowrap focus:outline-accent',
        className,
      )}
      onClick={onClick}
      type="button"
      {...rest}
    >
      {icon}
      {label}
    </button>
  );
};

const Comments = React.lazy(() => import('@/components/Comments/Comments'));

interface DocumentsAndLinksProps {
  documents: ContentDocument[];
  links: ContentLink[];
}

interface ContentViewProps {
  content: StructuredContent;
  /** Shown above the title, e.g. a link to the listing of the content */
  label?: React.ReactNode;
  /** The date shown as the creation date, by default the date the content was created */
  dateCreated?: string;
  showPrintAction?: boolean;
}

/** The page of a content item from the CMS: an article or a news item. */
export const ContentView = ({
  content: data,
  label,
  dateCreated: createdAt = data.dateCreated,
  showPrintAction = true,
}: ContentViewProps) => {
  const user = useOhjaajaProfile();
  const {
    i18n: { language },
    t,
  } = useTranslation();

  const { showDialog, closeAllModals } = useModal();
  const location = useLocation();
  const state = location.state;
  const loginLink = useLoginLink({
    callbackURL: state?.callbackURL
      ? `/${language}/${state?.callbackURL}`
      : `/${language}/${t('slugs.profile.index')}/${t('slugs.profile.front')}`,
  });

  const commentsEnabled = useFeature('COMMENTS');

  const [suosikit, toggleSuosikki] = useSuosikitStore(useShallow((state) => [state.suosikit, state.toggleSuosikki]));

  const isFavorite = suosikit.some((suosikki) => suosikki.artikkeliErc === data.externalReferenceCode);
  const handleFavoriteClick = () => {
    if (!user) {
      showDialog({
        title: t('common:login'),
        description: t('login-for-favorites'),
        footer: createLoginDialogFooter(t, loginLink, closeAllModals),
        testId: 'login-dialog',
      });
    } else if (data.externalReferenceCode !== undefined) {
      void toggleSuosikki(data.externalReferenceCode);
    }
  };

  const dateCreated = createdAt
    ? new Intl.DateTimeFormat([language], {
        dateStyle: 'medium',
      }).format(new Date(createdAt))
    : '';
  const dateModified = data.dateModified
    ? new Intl.DateTimeFormat([language], { dateStyle: 'medium' }).format(new Date(data.dateModified))
    : '';

  const image = getImage(data);
  const contentSegments = getContentSegments(data);
  const links = getLinks(data);
  const documents = getDocuments(data);
  const keywords = getKeywords(data);
  const ingress = getIngress(data);

  const imageSrc = getAdaptiveMediaSrc(image?.id, image?.title, 'article');
  const imageAlt = image?.description;
  const imageCopyright = imageAlt?.split(' Kuva: ').length === 2 ? imageAlt?.split(' Kuva: ')[1] : undefined;

  const dates = (
    <div className="flex flex-col">
      <div className="flex" data-testid="content-created">
        <div className="mx-1">{t('content-details.date-created')}</div>
        <div className="mx-3">{dateCreated}</div>
      </div>
      <div className="flex" data-testid="content-modified">
        <div className="mx-1">{t('content-details.date-modified')}</div>
        <div className="mx-3">{dateModified}</div>
      </div>
    </div>
  );

  const doPrint = () => {
    globalThis.print();
  };

  return (
    <MainLayout
      featuredContentChildren={
        <>
          {user ? undefined : (
            <FeatureCard
              buttonText={t('profile.login-page.page-title')}
              level="h2"
              title={t('access-content-later-title')}
              content={t('access-content-later-content')}
              backgroundColor="var(--ds-color-primary-2-dark)"
              data-testid="access-content-later-card"
              linkComponent={getLinkTo(`/${language}/${t('slugs.profile.login')}`)}
            />
          )}
          <GuidanceCard />
        </>
      }
    >
      <title>{data.title}</title>
      {ingress && <meta name="description" content={ingress} />}
      <div className="col-span-2 flex flex-col gap-6 bg-white p-7 sm:gap-7" data-testid="content-details">
        {label}
        <h1 className="text-heading-1 wrap-break-word hyphens-auto" data-testid="content-title">
          {data.title}
        </h1>
        {/* Without an image, the actions are next to the dates. */}
        {image && <div className="-mt-6">{dates}</div>}
        <div className={cx('flex flex-col gap-5 sm:flex-row sm:gap-6', !image && '-mt-6')}>
          {image ? (
            <div className="flex flex-col">
              <div data-testid="content-image" className="max-h-[217px] max-w-[386px] shrink-0">
                <img src={imageSrc} alt={image.description} className="object-contain object-left" />
              </div>
              {imageCopyright && (
                <span className="block font-arial text-body-xs text-secondary-gray">@ {imageCopyright}</span>
              )}
            </div>
          ) : (
            dates
          )}

          <div
            className="flex flex-1 flex-row flex-wrap place-items-end justify-end gap-3 sm:flex-col sm:justify-start print:hidden"
            data-testid="content-actions"
          >
            <ActionButton
              label={isFavorite ? t('remove-from-favorites') : t('add-to-favorites')}
              icon={
                isFavorite ? (
                  <JodFavoriteFilled aria-hidden className="text-accent" />
                ) : (
                  <JodFavorite aria-hidden className="text-accent" />
                )
              }
              onClick={handleFavoriteClick}
              data-testid="action-favorite"
            ></ActionButton>
            <ActionButton
              label={t('common:share')}
              icon={<JodShare className="text-accent" />}
              onClick={() => share(t('front-page'), data.title, globalThis.location.href)}
              data-testid="action-share"
            />
            {showPrintAction && !!globalThis.print && (
              <ActionButton
                label={t('common:print')}
                icon={<JodPrint className="text-accent" />}
                onClick={doPrint}
                data-testid="action-print"
              />
            )}
          </div>
        </div>
        {contentSegments.length > 0 && (
          <div className={cx(getRichTextClasses('article'), 'font-arial')} data-testid="content-body">
            {contentSegments.map((segment) =>
              segment.type === 'html' ? (
                <div key={segment.html} dangerouslySetInnerHTML={{ __html: segment.html }} />
              ) : (
                <CookieConsentGuard key={segment.src} categories={['thirdPartyContent']} fallback>
                  <iframe
                    src={segment.src}
                    title="YouTube video player"
                    allowFullScreen
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="aspect-video w-full"
                  />
                </CookieConsentGuard>
              ),
            )}
          </div>
        )}

        <DocumentsAndLinks documents={documents} links={links} />
        {keywords.length > 0 && (
          <ul
            className="flex flex-row flex-wrap divide-x pt-3 text-attrib-value text-accent"
            data-testid="content-tags"
          >
            {keywords.map((tag) => (
              <li
                key={tag.id}
                className="border-border-gray px-2 first:pl-0 last:pr-0"
                data-testid={`content-tag-${tag.id}`}
              >
                <Link to={getSearchUrl(t, language, [`${tag.id}`])} data-testid={`content-tag-link-${tag.id}`}>
                  {tag.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {data.externalReferenceCode && commentsEnabled && (
        <Comments articleErc={data.externalReferenceCode} userId={user?.id} />
      )}
    </MainLayout>
  );
};

const DocumentsAndLinks = ({ documents, links }: DocumentsAndLinksProps) => {
  const hasDocumentsOrLinks = documents.length > 0 || links.length > 0;
  const { t } = useTranslation();
  return (
    hasDocumentsOrLinks && (
      <div className="w-full rounded-sm bg-bg-gray p-5" data-testid="content-attachments">
        <h2 className="text-heading-4" data-testid="content-attachments-title">
          {t('content-details.additional-content')}
        </h2>
        {documents.map((document) => (
          <a
            key={document.id}
            href={document.contentUrl}
            target="_blank"
            className="ml-4 flex items-center gap-3 text-heading-4 text-accent"
            data-testid={`content-document-${document.id}`}
            onClick={() => {
              globalThis._paq?.push(['trackEvent', 'ohjaaja.Tiedon käyttöaste', 'Lataus', document.title]);
            }}
          >
            {document.title} <JodDownload size={20} />
          </a>
        ))}
        {links.map((link, index) => (
          <a
            key={link.url}
            href={link.url}
            target="_blank"
            rel="external noopener noreferrer"
            className="ml-4 flex items-center gap-3 text-heading-4 text-accent"
            data-testid={`content-link-${index + 1}`}
          >
            {link.text} <JodOpenInNew size={20} ariaLabel={t('common:external-link')} />
          </a>
        ))}
      </div>
    )
  );
};
