// Shares the shopping cart with every page. The cart is saved in localStorage,
// so it survives a page refresh.

import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { cartReducer, cartTotals } from './cartReducer.js';
import { cartStorage } from '../utils/storage.js';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, cartStorage.get);

  useEffect(() => {
    cartStorage.set(items);
  }, [items]);

  const value = useMemo(() => ({
    items,
    ...cartTotals(items),
    quantityOf: (menuItemId) => items.find((line) => line.menuItemId === menuItemId)?.quantity || 0,
    addItem: (item, quantity = 1) => dispatch({ type: 'add', item, quantity }),
    setQuantity: (menuItemId, quantity) => dispatch({ type: 'setQuantity', menuItemId, quantity }),
    removeItem: (menuItemId) => dispatch({ type: 'remove', menuItemId }),
    clearCart: () => dispatch({ type: 'clear' }),
    syncWithMenu: (menu) => dispatch({ type: 'syncWithMenu', menu })
  }), [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside <CartProvider>');
  return context;
}
