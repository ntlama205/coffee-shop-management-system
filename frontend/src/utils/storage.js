// Small, safe wrappers around localStorage.
// localStorage can throw (private browsing, blocked storage), so every access is in try/catch.

function read(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
}

function write(key, value) {
  try {
    if (value === null || value === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage unavailable - the app keeps working, it just will not remember this.
  }
}

const KEYS = {
  cart: 'cafe.cart',
  token: 'cafe.staffToken',
  recentOrders: 'cafe.recentOrders'
};

export const cartStorage = {
  get: () => read(KEYS.cart, []),
  set: (items) => write(KEYS.cart, items)
};

export const tokenStorage = {
  get: () => read(KEYS.token, null),
  set: (token) => write(KEYS.token, token),
  clear: () => write(KEYS.token, null)
};

// The last few orders placed in this browser, so customers can find them again on the tracking page.
export const recentOrdersStorage = {
  get: () => read(KEYS.recentOrders, []),
  add: (order) => {
    const entry = { id: order.id, orderNumber: order.orderNumber, total: order.total, createdAt: order.createdAt };
    const others = read(KEYS.recentOrders, []).filter((saved) => saved.id !== order.id);
    write(KEYS.recentOrders, [entry, ...others].slice(0, 5));
  }
};
