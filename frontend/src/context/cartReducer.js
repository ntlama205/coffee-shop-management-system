// Pure functions that describe every change the cart can go through.
// Kept separate from React so they are easy to test (see cartReducer.test.js).
//
// A cart line: { menuItemId, name, category, price, quantity }
// `price` is only used for DISPLAY. The server recalculates the real total.

export const MAX_QUANTITY = 20;

export function cartReducer(items, action) {
  switch (action.type) {
    case 'add': {
      const { item, quantity = 1 } = action;
      const existing = items.find((line) => line.menuItemId === item.id);
      if (existing) {
        return items.map((line) =>
          line.menuItemId === item.id
            ? { ...line, quantity: Math.min(line.quantity + quantity, MAX_QUANTITY) }
            : line
        );
      }
      return [...items, {
        menuItemId: item.id,
        name: item.name,
        category: item.category,
        price: item.price,
        quantity: Math.min(quantity, MAX_QUANTITY)
      }];
    }

    case 'setQuantity': {
      const quantity = Math.min(Math.max(Math.round(action.quantity), 0), MAX_QUANTITY);
      if (quantity === 0) return items.filter((line) => line.menuItemId !== action.menuItemId);
      return items.map((line) => (line.menuItemId === action.menuItemId ? { ...line, quantity } : line));
    }

    case 'remove':
      return items.filter((line) => line.menuItemId !== action.menuItemId);

    case 'clear':
      return [];

    // Refresh names/prices from the live menu (e.g. staff changed a price after it was added).
    case 'syncWithMenu': {
      const byId = new Map(action.menu.map((item) => [item.id, item]));
      return items.map((line) => {
        const live = byId.get(line.menuItemId);
        return live ? { ...line, name: live.name, price: live.price, category: live.category } : line;
      });
    }

    default:
      return items;
  }
}

export function cartTotals(items) {
  const cents = items.reduce((sum, line) => sum + Math.round(line.price * 100) * line.quantity, 0);
  return {
    itemCount: items.reduce((sum, line) => sum + line.quantity, 0),
    subtotal: cents / 100,
    total: cents / 100
  };
}
