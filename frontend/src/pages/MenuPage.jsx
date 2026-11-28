// Customers browse the menu here. The menu is loaded once from the API and then
// searched / filtered in the browser, which is instant for a coffee-shop-sized menu.

import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import { menuService } from '../services/menuService.js';
import { useCart } from '../context/CartContext.jsx';
import MenuCard from '../components/customer/MenuCard.jsx';
import MenuFilters from '../components/customer/MenuFilters.jsx';
import { CardSkeletons, EmptyState, ErrorState } from '../components/common/StateViews.jsx';
import { formatMoney, pluralise } from '../utils/format.js';

export default function MenuPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const category = params.get('category') || 'All';
  const { itemCount, total } = useCart();

  const { data, loading, error, reload } = useFetch(async (signal) => {
    const [items, categories] = await Promise.all([menuService.getAll(signal), menuService.getCategories(signal)]);
    return { items, categories };
  }, []);

  const setCategory = (name) => {
    setParams(name === 'All' ? {} : { category: name }, { replace: true });
  };

  const { visible, counts } = useMemo(() => {
    if (!data) return { visible: [], counts: {} };
    const term = search.trim().toLowerCase();
    const matchesSearch = (item) => !term || item.name.toLowerCase().includes(term) || item.description.toLowerCase().includes(term);
    const base = data.items.filter((item) => matchesSearch(item) && (!availableOnly || item.available));

    const countMap = { All: base.length };
    data.categories.forEach((name) => { countMap[name] = base.filter((item) => item.category === name).length; });

    return {
      visible: category === 'All' ? base : base.filter((item) => item.category === category),
      counts: countMap
    };
  }, [data, search, availableOnly, category]);

  return (
    <div className="page page--flush">
      <div className="page-header">
        <div className="container">
          <p className="eyebrow eyebrow--dark">Order ahead</p>
          <h1 className="page-header__title">Our menu</h1>
          <p className="page-header__lead">Everything is made fresh when you order. Search, filter and add to your cart.</p>
        </div>
      </div>

      <div className="container">
        {data && (
          <MenuFilters
            categories={data.categories}
            counts={counts}
            search={search}
            onSearch={setSearch}
            category={category}
            onCategory={setCategory}
            availableOnly={availableOnly}
            onAvailableOnly={setAvailableOnly}
          />
        )}

        {loading && <CardSkeletons />}
        {error && <ErrorState title="Unable to load the menu" error={error} onRetry={reload} />}

        {data && data.items.length === 0 && (
          <EmptyState title="No menu items yet">The menu is being prepared. Please check back soon.</EmptyState>
        )}

        {data && data.items.length > 0 && visible.length === 0 && (
          <EmptyState
            icon="🔍"
            title="No menu items found"
            action={<button type="button" className="btn btn--secondary" onClick={() => { setSearch(''); setCategory('All'); setAvailableOnly(false); }}>Clear filters</button>}
          >
            Nothing matches your search. Try another word or category.
          </EmptyState>
        )}

        {visible.length > 0 && (
          <>
            <p className="results-count" aria-live="polite">Showing {pluralise(visible.length, 'item')}</p>
            <div className="menu-grid">
              {visible.map((item) => <MenuCard key={item.id} item={item} />)}
            </div>
          </>
        )}
      </div>

      {itemCount > 0 && (
        <div className="cart-bar" role="region" aria-label="Cart summary">
          <div className="container cart-bar__inner">
            <span><strong>{pluralise(itemCount, 'item')}</strong> · {formatMoney(total)}</span>
            <Link to="/cart" className="btn btn--primary">View cart</Link>
          </div>
        </div>
      )}
    </div>
  );
}
