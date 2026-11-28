import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import BrandMark from '../common/BrandMark.jsx';
import { useCart } from '../../context/CartContext.jsx';

const LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/menu', label: 'Menu' },
  { to: '/track', label: 'Track order' }
];

export default function Navbar() {
  const { itemCount } = useCart();
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(false);
  const location = useLocation();

  // Close the mobile menu after navigating.
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Small "bump" animation on the cart icon when the item count changes.
  useEffect(() => {
    if (itemCount === 0) return undefined;
    setBump(true);
    const timer = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(timer);
  }, [itemCount]);

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <BrandMark />

        <nav id="main-navigation" className={`navbar__links ${open ? 'is-open' : ''}`} aria-label="Main">
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className="navbar__link">
              {link.label}
            </NavLink>
          ))}
          <Link to="/staff" className="navbar__link navbar__link--muted">Staff</Link>
        </nav>

        <div className="navbar__actions">
          <Link to="/cart" className={`cart-button ${bump ? 'is-bumping' : ''}`} aria-label={`Cart, ${itemCount} item${itemCount === 1 ? '' : 's'}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 7h12l-1 12a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M9 7a3 3 0 0 1 6 0" fill="none" stroke="currentColor" strokeWidth="1.8" />
            </svg>
            <span className="cart-button__label">Cart</span>
            {itemCount > 0 && <span className="cart-button__count">{itemCount}</span>}
          </Link>
          <button
            type="button"
            className="navbar__toggle"
            aria-expanded={open}
            aria-controls="main-navigation"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            <span /><span /><span />
          </button>
        </div>
      </div>
    </header>
  );
}
