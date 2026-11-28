// Fills an EMPTY database with a starter menu, so the shop has something to sell.
// Run with:  npm run seed
// It refuses to run if menu items already exist (it will never overwrite your data).
// Use  npm run seed -- --force  to add the starter items anyway.

import { connectRedis, disconnectRedis, getRedis } from '../src/config/redis.js';
import { keys } from '../src/db/keys.js';
import { createMenuItem } from '../src/services/menuService.js';
import { ensureStaffAccount } from '../src/services/authService.js';

const STARTER_MENU = [
  { name: 'Espresso', category: 'Coffee', price: 22, description: 'A short, intense double shot pulled from our house blend.' },
  { name: 'Americano', category: 'Coffee', price: 28, description: 'Double espresso lengthened with hot water. Clean and bold.' },
  { name: 'Cappuccino', category: 'Coffee', price: 35, description: 'Espresso with steamed milk and a thick layer of velvety foam.' },
  { name: 'Flat White', category: 'Coffee', price: 38, description: 'Ristretto shots with silky micro-foamed milk.' },
  { name: 'Caramel Latte', category: 'Coffee', price: 42, description: 'Smooth latte sweetened with house-made salted caramel.' },
  { name: 'Mocha', category: 'Coffee', price: 44, description: 'Espresso, dark chocolate and steamed milk, topped with cocoa.' },
  { name: 'Rooibos Latte', category: 'Tea', price: 34, description: 'Naturally caffeine-free red bush tea with steamed milk and honey.' },
  { name: 'Chai Latte', category: 'Tea', price: 38, description: 'Black tea brewed with cinnamon, cardamom, ginger and clove.' },
  { name: 'English Breakfast Tea', category: 'Tea', price: 24, description: 'A full-bodied black tea, served with milk on the side.' },
  { name: 'Iced Latte', category: 'Cold Drinks', price: 40, description: 'Double espresso poured over ice and cold milk.' },
  { name: 'Cold Brew', category: 'Cold Drinks', price: 42, description: 'Steeped for 18 hours for a smooth, low-acid coffee.' },
  { name: 'Fresh Lemonade', category: 'Cold Drinks', price: 30, description: 'Squeezed lemons, mint and a touch of cane sugar.', available: false },
  { name: 'Butter Croissant', category: 'Pastries', price: 26, description: 'Flaky, golden and baked fresh every morning.' },
  { name: 'Blueberry Muffin', category: 'Pastries', price: 28, description: 'Soft muffin packed with blueberries and a crumble top.' },
  { name: 'Cinnamon Roll', category: 'Pastries', price: 32, description: 'Swirled with cinnamon sugar and finished with cream-cheese icing.' },
  { name: 'Chicken & Pesto Panini', category: 'Food', price: 65, description: 'Grilled chicken, basil pesto and mozzarella on toasted ciabatta.' },
  { name: 'Avocado Toast', category: 'Food', price: 58, description: 'Sourdough, smashed avocado, feta, chilli flakes and lime.' }
];

async function seed() {
  const force = process.argv.includes('--force');
  await connectRedis();
  await ensureStaffAccount();

  const existing = await getRedis().sCard(keys.menuIds());
  if (existing > 0 && !force) {
    console.log(`[seed] The menu already has ${existing} items - nothing was changed.`);
    return;
  }

  for (const item of STARTER_MENU) {
    await createMenuItem({ imageUrl: '', available: true, ...item });
    console.log(`[seed] added ${item.name}`);
  }
  console.log(`[seed] done: ${STARTER_MENU.length} menu items saved in Redis`);
}

seed()
  .catch((error) => {
    console.error(`[seed] failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectRedis);
