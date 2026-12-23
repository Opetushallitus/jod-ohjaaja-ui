import { useTranslation } from 'react-i18next';

import { getLinkTo } from '@/utils/routeUtils';

import { FeatureCard } from '../FeatureCard/FeatureCard';

export const LoginBanner = ({ className = 'col-span-3 lg:col-span-2' }: { className?: string }) => {
  const {
    t,
    i18n: { language },
  } = useTranslation();
  return (
    <div className={className}>
      <FeatureCard
        linkComponent={getLinkTo(`/${language}/${t('slugs.profile.login')}`)}
        buttonText={t('log-in-to-the-service-button')}
        level="h2"
        title={t('log-in-to-the-service-title')}
        content={t('log-in-to-the-service-content')}
        backgroundColor="var(--ds-color-primary-2-dark)"
        testId="login-banner-card"
      />
    </div>
  );
};
