import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import BrandMark from '../components/common/BrandMark.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const NAV = [
  { to: '/staff', label: 'Dashboard', end: true, icon: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 4v4h6V4z' },
  { to: '/staff/orders', label: 'Orders', icon: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3' },
  { to: '/staff/menu', label: 'Menu items', icon: 'M5 4h14v16H5zM9 8h6M9 12h6M9 16h4' }
];

export default function StaffLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname]);

  const handleLogout = () => {
    logout();
    navigate('/staff/login', { replace: true });
  };

  return (
    <div className="staff">
      <a className="skip-link" href="#staff-content">Skip to content</a>

      <header className="staff-topbar">
        <BrandMark to="/staff" light />
        <button type="button" className="staff-topbar__toggle" aria-expanded={open} aria-controls="staff-sidebar" onClick={() => setOpen((v) => !v)}>
          {open ? 'Close' : 'Menu'}
        </button>
      </header>

      <aside id="staff-sidebar" className={`sidebar ${open ? 'is-open' : ''}`}>
        <div className="sidebar__brand"><BrandMark to="/staff" light /></div>
        <p className="sidebar__section">Staff area</p>
        <nav aria-label="Staff">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="sidebar__link">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.icon} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></svg>
              {item.label}
            </NavLink>
          ))}
          <Link to="/" className="sidebar__link" target="_blank" rel="noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            View shop
          </Link>
        </nav>

        <div className="sidebar__user">
          <span className="sidebar__avatar" aria-hidden="true">{user?.username?.[0]?.toUpperCase()}</span>
          <span className="sidebar__username">
            {user?.username}
            <small>Staff member</small>
          </span>
          <button type="button" className="btn btn--ghost-light btn--sm" onClick={handleLogout}>Log out</button>
        </div>
      </aside>

      <main id="staff-content" className="staff__main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
