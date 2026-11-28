// API tests. They run against a REAL Redis database, but every key they create
// starts with a random "test:" prefix and is deleted afterwards, so real
// shop data is never touched.
//
// Run:  npm test          (uses REDIS_URL from .env, or redis://localhost:6379)

import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.KEY_PREFIX = `test:${Date.now()}:`;
process.env.STAFF_USERNAME = 'teststaff';
process.env.STAFF_PASSWORD = 'TestPassword123!';

const { default: request } = await import('supertest');
const { createApp } = await import('../src/app.js');
const { connectRedis, disconnectRedis, getRedis } = await import('../src/config/redis.js');
const { ensureStaffAccount } = await import('../src/services/authService.js');
const { keys } = await import('../src/db/keys.js');

const app = createApp();
let token;

async function deleteTestKeys() {
  const redis = getRedis();
  for await (const batch of redis.scanIterator({ MATCH: `${process.env.KEY_PREFIX}*`, COUNT: 200 })) {
    if (batch.length) await redis.del(batch);
  }
}

const staff = (req) => req.set('Authorization', `Bearer ${token}`);

const validItem = (overrides = {}) => ({
  name: `Test Latte ${Math.random().toString(16).slice(2, 8)}`,
  description: 'A latte used by the automated tests.',
  category: 'Coffee',
  price: 35.5,
  available: true,
  ...overrides
});

before(async () => {
  await connectRedis();
  await ensureStaffAccount();
  const res = await request(app).post('/api/auth/login').send({ username: 'teststaff', password: 'TestPassword123!' });
  token = res.body.data.token;
});

after(async () => {
  await deleteTestKeys();
  await disconnectRedis();
});

// ---------------------------------------------------------------- health
describe('Health check', () => {
  test('GET /api/health reports the API and database as connected', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.database.status, 'connected');
  });

  test('unknown routes return 404 JSON', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});

// ---------------------------------------------------------------- auth
describe('Authentication', () => {
  test('wrong password is rejected with 401', async () => {
    const res = await request(app).post('/api/auth/login').send({ username: 'teststaff', password: 'wrong' });
    assert.equal(res.status, 401);
    assert.equal(res.body.message, 'Incorrect username or password');
  });

  test('missing fields return 400 with field errors', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.some((e) => e.field === 'password'));
  });

  test('password is stored as a bcrypt hash, never plain text', async () => {
    const account = JSON.parse(await getRedis().get(keys.staff('teststaff')));
    assert.notEqual(account.passwordHash, 'TestPassword123!');
    assert.match(account.passwordHash, /^\$2[aby]\$/);
  });

  test('staff routes reject requests without a token (401)', async () => {
    for (const [method, url] of [['get', '/api/orders'], ['post', '/api/menu'], ['get', '/api/stats/summary']]) {
      const res = await request(app)[method](url).send({});
      assert.equal(res.status, 401, `${method.toUpperCase()} ${url}`);
    }
  });

  test('a forged token is rejected (401)', async () => {
    const res = await request(app).get('/api/orders').set('Authorization', 'Bearer abc.def.ghi');
    assert.equal(res.status, 401);
  });

  test('GET /api/auth/me returns the logged-in user', async () => {
    const res = await staff(request(app).get('/api/auth/me'));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.user.username, 'teststaff');
  });
});

// ---------------------------------------------------------------- menu
describe('Menu API', () => {
  let item;

  test('POST /api/menu creates an item (201) and stores JSON in Redis', async () => {
    const res = await staff(request(app).post('/api/menu')).send(validItem());
    assert.equal(res.status, 201);
    item = res.body.data;
    assert.match(item.id, /^menu_[a-f0-9-]{36}$/);

    const stored = JSON.parse(await getRedis().get(keys.menuItem(item.id)));
    assert.equal(stored.name, item.name);
    assert.ok(await getRedis().sIsMember(keys.menuIds(), item.id));
  });

  test('missing required fields return 400 with each problem listed', async () => {
    const res = await staff(request(app).post('/api/menu')).send({ name: '', price: -5 });
    assert.equal(res.status, 400);
    const fields = res.body.errors.map((e) => e.field);
    for (const field of ['name', 'description', 'category', 'price', 'available']) assert.ok(fields.includes(field), field);
  });

  test('a duplicate item name returns 409', async () => {
    const res = await staff(request(app).post('/api/menu')).send(validItem({ name: item.name.toUpperCase() }));
    assert.equal(res.status, 409);
  });

  test('GET /api/menu lists items and supports filtering', async () => {
    const all = await request(app).get('/api/menu');
    assert.equal(all.status, 200);
    assert.ok(all.body.data.some((m) => m.id === item.id));

    const tea = await request(app).get('/api/menu?category=Tea');
    assert.ok(tea.body.data.every((m) => m.category === 'Tea'));

    const search = await request(app).get(`/api/menu?search=${encodeURIComponent(item.name.slice(-6))}`);
    assert.equal(search.body.data[0].id, item.id);
  });

  test('GET /api/menu/:id returns one item; unknown or invalid ids return 404', async () => {
    assert.equal((await request(app).get(`/api/menu/${item.id}`)).status, 200);
    assert.equal((await request(app).get('/api/menu/menu_00000000-0000-0000-0000-000000000000')).status, 404);
    assert.equal((await request(app).get('/api/menu/not-an-id')).status, 404);
  });

  test('PUT /api/menu/:id updates price and availability', async () => {
    const res = await staff(request(app).put(`/api/menu/${item.id}`)).send(validItem({ name: item.name, price: 40, available: false }));
    assert.equal(res.status, 200);
    assert.equal(res.body.data.price, 40);
    assert.equal(res.body.data.available, false);
    assert.equal(res.body.data.createdAt, item.createdAt);
    assert.notEqual(res.body.data.updatedAt, item.updatedAt);
  });

  test('DELETE /api/menu/:id removes the item from Redis', async () => {
    const res = await staff(request(app).delete(`/api/menu/${item.id}`));
    assert.equal(res.status, 200);
    assert.equal(await getRedis().get(keys.menuItem(item.id)), null);
    assert.equal((await request(app).get(`/api/menu/${item.id}`)).status, 404);
  });
});

// ---------------------------------------------------------------- orders
describe('Orders API', () => {
  let latte, muffin, unavailable, order;

  before(async () => {
    const make = async (data) => (await staff(request(app).post('/api/menu')).send(validItem(data))).body.data;
    latte = await make({ price: 35.5 });
    muffin = await make({ category: 'Pastries', price: 28.25 });
    unavailable = await make({ available: false });
  });

  const newOrder = (items) => ({
    customerName: 'Thabo Mokoena',
    customerContact: '+266 5800 0000',
    orderType: 'Takeaway',
    items
  });

  test('the server calculates the total from Redis prices and ignores prices sent by the browser', async () => {
    const res = await request(app).post('/api/orders').send(newOrder([
      { menuItemId: latte.id, quantity: 2, unitPrice: 0.01 }, // fake price is ignored
      { menuItemId: muffin.id, quantity: 1 }
    ]));
    assert.equal(res.status, 201);
    order = res.body.data;

    assert.equal(order.total, 35.5 * 2 + 28.25); // 99.25
    assert.equal(order.items[0].unitPrice, 35.5);
    assert.equal(order.status, 'Pending');
    assert.match(order.orderNumber, /^CAF-\d{8}-\d{3}$/);
    assert.equal(order.customerContact, undefined, 'contact is hidden from the public response');
  });

  test('order is saved in Redis with its indexes', async () => {
    const redis = getRedis();
    const stored = JSON.parse(await redis.get(keys.order(order.id)));
    assert.equal(stored.customerContact, '+266 5800 0000');
    assert.notEqual(await redis.zScore(keys.ordersAll(), order.id), null);
    assert.ok(await redis.sIsMember(keys.ordersByDay(stored.businessDate), order.id));
    assert.equal(await redis.get(keys.orderNumber(order.orderNumber)), order.id);
  });

  test('every order gets a unique order number, even when placed at the same time', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => request(app).post('/api/orders').send(newOrder([{ menuItemId: latte.id, quantity: 1 }])))
    );
    const numbers = results.map((r) => r.body.data.orderNumber);
    assert.equal(new Set([...numbers, order.orderNumber]).size, 11);
  });

  test('invalid quantity is rejected (400)', async () => {
    for (const quantity of [0, -1, 1.5, 21, '2']) {
      const res = await request(app).post('/api/orders').send(newOrder([{ menuItemId: latte.id, quantity }]));
      assert.equal(res.status, 400, `quantity ${quantity}`);
    }
  });

  test('unavailable product is rejected (400)', async () => {
    const res = await request(app).post('/api/orders').send(newOrder([{ menuItemId: unavailable.id, quantity: 1 }]));
    assert.equal(res.status, 400);
    assert.match(res.body.errors[0].message, /unavailable/);
  });

  test('unknown or malformed menu item is rejected (400)', async () => {
    const missing = await request(app).post('/api/orders').send(newOrder([{ menuItemId: 'menu_00000000-0000-0000-0000-000000000000', quantity: 1 }]));
    assert.equal(missing.status, 400);
    const malformed = await request(app).post('/api/orders').send(newOrder([{ menuItemId: '../../etc', quantity: 1 }]));
    assert.equal(malformed.status, 400);
  });

  test('missing customer details and empty cart are rejected (400)', async () => {
    const res = await request(app).post('/api/orders').send({ items: [] });
    assert.equal(res.status, 400);
    const fields = res.body.errors.map((e) => e.field);
    assert.ok(fields.includes('customerName') && fields.includes('customerContact') && fields.includes('items'));
  });

  test('invalid JSON body returns 400', async () => {
    const res = await request(app).post('/api/orders').set('Content-Type', 'application/json').send('{"broken":');
    assert.equal(res.status, 400);
  });

  test('customers can view an order by id and track it by order number (public view)', async () => {
    const byId = await request(app).get(`/api/orders/${order.id}`);
    assert.equal(byId.status, 200);
    assert.equal(byId.body.data.customerContact, undefined);

    const tracked = await request(app).get(`/api/orders/track/${order.orderNumber.toLowerCase()}`);
    assert.equal(tracked.status, 200);
    assert.equal(tracked.body.data.id, order.id);

    assert.equal((await request(app).get('/api/orders/track/CAF-19990101-999')).status, 404);
    assert.equal((await request(app).get('/api/orders/track/hello')).status, 400);
  });

  test('staff see full order details, list and filter orders', async () => {
    const full = await staff(request(app).get(`/api/orders/${order.id}`));
    assert.equal(full.body.data.customerContact, '+266 5800 0000');

    const pending = await staff(request(app).get('/api/orders?status=Pending'));
    assert.equal(pending.status, 200);
    assert.ok(pending.body.data.every((o) => o.status === 'Pending'));

    const search = await staff(request(app).get(`/api/orders?search=${order.orderNumber}`));
    assert.equal(search.body.data.length, 1);

    assert.equal((await staff(request(app).get('/api/orders?status=Burnt'))).status, 400);
    assert.equal((await staff(request(app).get('/api/orders?date=08-11-2026'))).status, 400);
  });

  test('status moves Pending -> Preparing -> Ready -> Collected', async () => {
    for (const status of ['Preparing', 'Ready', 'Collected']) {
      const res = await staff(request(app).patch(`/api/orders/${order.id}/status`)).send({ status });
      assert.equal(res.status, 200, status);
      assert.equal(res.body.data.status, status);
    }
    const stored = JSON.parse(await getRedis().get(keys.order(order.id)));
    assert.deepEqual(stored.statusHistory.map((h) => h.status), ['Pending', 'Preparing', 'Ready', 'Collected']);
  });

  test('invalid status transitions and values are rejected', async () => {
    // Collected -> Pending is not allowed
    const backwards = await staff(request(app).patch(`/api/orders/${order.id}/status`)).send({ status: 'Pending' });
    assert.equal(backwards.status, 409);

    const fresh = (await request(app).post('/api/orders').send(newOrder([{ menuItemId: latte.id, quantity: 1 }]))).body.data;
    const skip = await staff(request(app).patch(`/api/orders/${fresh.id}/status`)).send({ status: 'Ready' });
    assert.equal(skip.status, 409, 'cannot skip Preparing');

    const invalid = await staff(request(app).patch(`/api/orders/${fresh.id}/status`)).send({ status: 'Burnt' });
    assert.equal(invalid.status, 400);

    const noAuth = await request(app).patch(`/api/orders/${fresh.id}/status`).send({ status: 'Preparing' });
    assert.equal(noAuth.status, 401);
  });

  test('deleting a menu item does not change past orders', async () => {
    await staff(request(app).delete(`/api/menu/${muffin.id}`));
    const res = await staff(request(app).get(`/api/orders/${order.id}`));
    assert.equal(res.body.data.items[1].name, muffin.name);
    assert.equal(res.body.data.items[1].unitPrice, 28.25);
  });
});

// ---------------------------------------------------------------- statistics
describe('Dashboard statistics', () => {
  test('summary is calculated from the stored orders', async () => {
    const res = await staff(request(app).get('/api/stats/summary'));
    assert.equal(res.status, 200);
    const { day, trend, period } = res.body.data;

    const todaysOrders = (await staff(request(app).get(`/api/orders?date=${res.body.data.date}`))).body.data;
    const expectedRevenue = Math.round(todaysOrders.reduce((s, o) => s + o.total * 100, 0)) / 100;

    assert.equal(day.orders, todaysOrders.length);
    assert.equal(day.revenue, expectedRevenue);
    assert.equal(day.byStatus.Collected, 1);
    assert.equal(trend.length, 7);
    assert.ok(period.popularItems.length > 0);
  });

  test('invalid date is rejected', async () => {
    assert.equal((await staff(request(app).get('/api/stats/summary?date=2026-02-30'))).status, 400);
  });
});

// ---------------------------------------------------------------- persistence + failures
describe('Persistence and database failures', () => {
  test('data survives a backend restart (it lives in Redis, not in server memory)', async () => {
    const item = (await staff(request(app).post('/api/menu')).send(validItem())).body.data;

    // Simulate the Express server restarting: close the connection and open a brand new one.
    await disconnectRedis();
    await connectRedis();

    const res = await request(app).get(`/api/menu/${item.id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.name, item.name);
  });

  test('when the database is unavailable the API answers 503 with a safe message', async () => {
    await disconnectRedis();
    try {
      const menu = await request(app).get('/api/menu');
      assert.equal(menu.status, 503);
      assert.equal(menu.body.message, 'Database unavailable. Please try again shortly.');

      const health = await request(app).get('/api/health');
      assert.equal(health.status, 503);
      assert.equal(health.body.data.database.status, 'disconnected');
    } finally {
      await connectRedis();
    }
  });
});
