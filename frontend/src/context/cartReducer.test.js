import { describe, expect, test } from 'vitest';
import { cartReducer, cartTotals, MAX_QUANTITY } from './cartReducer.js';

const latte = { id: 'menu_1', name: 'Latte', category: 'Coffee', price: 35.5 };
const muffin = { id: 'menu_2', name: 'Muffin', category: 'Pastries', price: 28.25 };

describe('cartReducer', () => {
  test('adding the same item twice increases its quantity', () => {
    let cart = cartReducer([], { type: 'add', item: latte });
    cart = cartReducer(cart, { type: 'add', item: latte });
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(2);
  });

  test('quantity cannot go above the maximum', () => {
    const cart = cartReducer([], { type: 'add', item: latte, quantity: 50 });
    expect(cart[0].quantity).toBe(MAX_QUANTITY);
  });

  test('setting quantity to 0 removes the line', () => {
    const cart = cartReducer([{ menuItemId: 'menu_1', quantity: 2 }], { type: 'setQuantity', menuItemId: 'menu_1', quantity: 0 });
    expect(cart).toEqual([]);
  });

  test('remove and clear', () => {
    let cart = cartReducer([], { type: 'add', item: latte });
    cart = cartReducer(cart, { type: 'add', item: muffin });
    expect(cartReducer(cart, { type: 'remove', menuItemId: 'menu_1' })).toHaveLength(1);
    expect(cartReducer(cart, { type: 'clear' })).toEqual([]);
  });

  test('syncWithMenu refreshes prices from the live menu', () => {
    const cart = cartReducer([], { type: 'add', item: latte });
    const synced = cartReducer(cart, { type: 'syncWithMenu', menu: [{ ...latte, price: 40 }] });
    expect(synced[0].price).toBe(40);
  });

  test('totals are calculated in cents (no floating point errors)', () => {
    let cart = cartReducer([], { type: 'add', item: { ...latte, price: 0.1 } });
    cart = cartReducer(cart, { type: 'add', item: { ...muffin, price: 0.2 } });
    expect(cartTotals(cart)).toEqual({ itemCount: 2, subtotal: 0.3, total: 0.3 });
  });
});
