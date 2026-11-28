import { Link } from 'react-router-dom';

export const BRAND = { name: 'Bean & Basalt', tagline: 'Coffee House' };

export default function BrandMark({ to = '/', light = false }) {
  return (
    <Link to={to} className={`brand ${light ? 'brand--light' : ''}`} aria-label={`${BRAND.name} home`}>
      <svg className="brand__logo" viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="19" fill="currentColor" />
        <path d="M13 17h14v6a7 7 0 0 1-14 0z" fill="var(--brand-logo-fill, #f7efe3)" />
        <path d="M27 19h2a3 3 0 0 1 0 6h-2.5" fill="none" stroke="var(--brand-logo-fill, #f7efe3)" strokeWidth="1.8" />
        <path d="M17 9.5c-1.4 2 1.4 3 0 5M22 9.5c-1.4 2 1.4 3 0 5" fill="none" stroke="var(--brand-logo-fill, #f7efe3)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className="brand__text">
        <span className="brand__name">{BRAND.name}</span>
        <span className="brand__tagline">{BRAND.tagline}</span>
      </span>
    </Link>
  );
}
