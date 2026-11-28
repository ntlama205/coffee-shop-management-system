// Re-checks the cart against the LIVE menu from the API:
// refreshes names/prices and reports items that were removed or became unavailable.

import { useEffect, useMemo } from 'react';
import { useCart } from '../context/CartContext.jsx';
import { useFetch } from './useFetch.js';
import { menuService } from '../services/menuService.js';

// Returns { menuItemId: 'problem message' } for lines that cannot be ordered.
export function useCartCheck(items) {
  const { syncWithMenu } = useCart();
  const { data: menu, loading, error } = useFetch((signal) => menuService.getAll(signal), []);

  useEffect(() => {
    if (menu) syncWithMenu(menu);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu]);

  const problems = useMemo(() => {
    if (!menu) return {};
    const byId = new Map(menu.map((item) => [item.id, item]));
    const result = {};
    items.forEach((line) => {
      const live = byId.get(line.menuItemId);
      if (!live) result[line.menuItemId] = 'No longer on the menu - please remove it';
      else if (!live.available) result[line.menuItemId] = 'Currently unavailable - please remove it';
    });
    return result;
  }, [menu, items]);

  return { problems, checking: loading, checkError: error };
}

