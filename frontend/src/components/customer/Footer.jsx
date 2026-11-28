import { Link } from 'react-router-dom';
import BrandMark, { BRAND } from '../common/BrandMark.jsx';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <BrandMark light />
          <p className="footer__text">Small-batch coffee, loose-leaf tea and pastries baked every morning. Order ahead and skip the queue.</p>
        </div>
        <div>
          <h2 className="footer__heading">Order</h2>
          <ul className="footer__list">
            <li><Link to="/menu">Browse the menu</Link></li>
            <li><Link to="/cart">Your cart</Link></li>
            <li><Link to="/track">Track an order</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="footer__heading">Opening hours</h2>
          <ul className="footer__list">
            <li>Mon – Fri · 06:30 – 18:00</li>
            <li>Saturday · 07:30 – 16:00</li>
            <li>Sunday · 08:00 – 14:00</li>
          </ul>
        </div>
        <div>
          <h2 className="footer__heading">For staff</h2>
          <ul className="footer__list">
            <li><Link to="/staff/login">Staff login</Link></li>
          </ul>
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} {BRAND.name} {BRAND.tagline}</span>
        <span>A student project · Coffee Shop Management System</span>
      </div>
    </footer>
  );
}
