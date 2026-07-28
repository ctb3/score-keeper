import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function TopBar({
  title,
  subtitle,
  back,
  backLabel = 'Back',
  actions,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  back?: string;
  backLabel?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="topbar">
      <div className="topbar__row">
        {back && (
          <Link className="btn btn--icon" to={back} aria-label={backLabel}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path
                d="M12.5 4 7 10l5.5 6"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        )}
        <div className="topbar__title">
          {title}
          {subtitle && <div className="topbar__sub">{subtitle}</div>}
        </div>
        {actions}
      </div>
      {children}
    </header>
  );
}
