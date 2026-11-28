import { Link } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import { menuService } from '../services/menuService.js';
import MenuCard from '../components/customer/MenuCard.jsx';
import ProductArt from '../components/common/ProductArt.jsx';
import { CardSkeletons, ErrorState } from '../components/common/StateViews.jsx';

// One available item from each category, taken from the live menu.
function pickFeatured(menu) {
  const seen = new Set();
  return menu.filter((item) => {
    if (!item.available || seen.has(item.category)) return false;
    seen.add(item.category);
    return true;
  }).slice(0, 4);
}

export default function HomePage() {
  const { data: menu, loading, error, reload } = useFetch((signal) => menuService.getAll(signal), []);

  const featured = menu ? pickFeatured(menu) : [];
  const categories = menu ? [...new Set(menu.map((item) => item.category))] : [];

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <p className="eyebrow">Specialty coffee · Baked fresh daily</p>
            <h1 className="hero__title">Slow-roasted coffee, <em>ready when you are.</em></h1>
            <p className="hero__lead">
              Browse our menu, order ahead and watch your order go from the grinder to the counter.
              No queue, no waiting around.
            </p>
            <div className="hero__actions">
              <Link to="/menu" className="btn btn--primary btn--lg">Order now</Link>
              <Link to="/track" className="btn btn--outline-light btn--lg">Track an order</Link>
            </div>
            <ul className="hero__facts">
              <li><strong>Order online</strong><span>in under a minute</span></li>
              <li><strong>Live status</strong><span>from Pending to Ready</span></li>
              <li><strong>Collect</strong><span>at the counter</span></li>
            </ul>
          </div>

          <div className="hero__art" aria-hidden="true">
            <div className="hero__plate">
              <ProductArt item={{ name: 'Hero cappuccino', category: 'Coffee' }} />
            </div>
            <div className="hero__plate hero__plate--small">
              <ProductArt item={{ name: 'Hero croissant', category: 'Pastries' }} />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__header">
            <div>
              <p className="eyebrow eyebrow--dark">From the counter</p>
              <h2 className="section__title">Today&apos;s favourites</h2>
            </div>
            <Link to="/menu" className="btn btn--ghost">See full menu →</Link>
          </div>

          {loading && <CardSkeletons count={4} />}
          {error && <ErrorState title="Unable to load the menu" error={error} onRetry={reload} />}
          {!loading && !error && featured.length === 0 && (
            <p className="muted">Our menu is being updated. Please check back soon.</p>
          )}
          {featured.length > 0 && (
            <div className="menu-grid menu-grid--four">
              {featured.map((item) => <MenuCard key={item.id} item={item} />)}
            </div>
          )}
        </div>
      </section>

      {categories.length > 0 && (
        <section className="section section--tinted">
          <div className="container">
            <p className="eyebrow eyebrow--dark">Explore</p>
            <h2 className="section__title">Something for every moment</h2>
            <div className="category-grid">
              {categories.map((category) => {
                const count = menu.filter((item) => item.category === category).length;
                return (
                  <Link key={category} to={`/menu?category=${encodeURIComponent(category)}`} className="category-tile">
                    <ProductArt item={{ name: category, category }} />
                    <span className="category-tile__name">{category}</span>
                    <span className="category-tile__count">{count} item{count === 1 ? '' : 's'}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container about">
          <div>
            <p className="eyebrow eyebrow--dark">Our story</p>
            <h2 className="section__title">Roasted in small batches, served with care</h2>
            <p>
              Bean &amp; Basalt started as a single espresso machine and a dream of better mornings.
              Today we roast in small batches every week, steep our chai from whole spices and bake
              our pastries before the sun comes up.
            </p>
            <p>
              Ordering online means your drink is made fresh the moment you ask for it, and you can
              follow every step on your phone.
            </p>
          </div>
          <ol className="steps">
            <li><span>1</span><div><strong>Choose</strong>Pick your drinks and treats from the menu.</div></li>
            <li><span>2</span><div><strong>Order</strong>Enter your name and place the order. You get an order number straight away.</div></li>
            <li><span>3</span><div><strong>Track</strong>Watch it move from Pending to Preparing to Ready.</div></li>
            <li><span>4</span><div><strong>Collect</strong>Give your order number at the counter and enjoy.</div></li>
          </ol>
        </div>
      </section>
    </>
  );
}
