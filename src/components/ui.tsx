import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { ScreenId } from '../data/modules';
import { useNav, type RouteParams } from '../state/nav';
import { Icon, StarIcon } from './Icon';

export function ProgressBar({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <div className="progress__fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function StatPill({ icon, value, title }: { icon: ReactNode; value: ReactNode; title: string }) {
  return (
    <div className="stat-pill" title={title} aria-label={`${title}: ${value}`}>
      {icon}
      <span>{value}</span>
    </div>
  );
}

export function StarRating({ value, size = 18 }: { value: number; size?: number }) {
  return (
    <span className="star-rating" aria-label={`${value} of 3 stars`}>
      {[1, 2, 3].map((n) => (
        <StarIcon key={n} size={size} filled={n <= value} />
      ))}
    </span>
  );
}

/** Title row with a back button for inner screens. */
export function ScreenHeader({
  title,
  subtitle,
  back = 'home',
  backParams,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: ScreenId;
  backParams?: RouteParams;
  children?: ReactNode;
}) {
  const { navigate } = useNav();
  return (
    <header className="screen-header">
      <button className="icon-btn" onClick={() => navigate(back, backParams)} aria-label="Back">
        <Icon name="back" />
      </button>
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children && <div className="screen-header__actions">{children}</div>}
    </header>
  );
}

/**
 * Dialog rendered into <body> through a portal, so it always covers the whole
 * screen (a parent with backdrop-filter or transform would otherwise trap a
 * position:fixed element inside itself).
 */
export function Modal({ children, onClose }: { children: ReactNode; onClose?: () => void }) {
  return createPortal(
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
