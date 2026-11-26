import { useTranslation } from 'react-i18next';

import { cx } from '@jod/design-system';
import { JodOpenInNew } from '@jod/design-system/icons';

interface ExternalLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children?: React.ReactNode;
  className?: string;
}

export const ExternalLink = ({ href, children, className = '', ...rest }: ExternalLinkProps) => {
  const { t } = useTranslation();
  return (
    <a
      href={href}
      className={cx('inline-flex text-accent underline', className)}
      target="_blank"
      rel="noopener noreferrer"
      {...rest}
    >
      {children}
      <JodOpenInNew size={18} ariaLabel={t('common:external-link')} />
    </a>
  );
};
