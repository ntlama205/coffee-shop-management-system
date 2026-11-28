import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../components/customer/Navbar.jsx';
import Footer from '../components/customer/Footer.jsx';

export default function CustomerLayout() {
  const { pathname } = useLocation();

  // Start each page at the top.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Navbar />
      <main id="main-content" className="site__main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
