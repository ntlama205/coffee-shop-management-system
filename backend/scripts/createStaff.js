// Creates a staff account, or resets its password.
// Run with:  npm run create-staff -- <username> <password>

import { connectRedis, disconnectRedis } from '../src/config/redis.js';
import { saveStaffAccount } from '../src/services/authService.js';

const [username, password] = process.argv.slice(2);

async function main() {
  if (!username || !password || password.length < 8) {
    console.log('Usage: npm run create-staff -- <username> <password>   (password: at least 8 characters)');
    process.exitCode = 1;
    return;
  }
  await connectRedis();
  const account = await saveStaffAccount(username, password);
  console.log(`[staff] saved staff account "${account.username}"`);
}

main()
  .catch((error) => {
    console.error(`[staff] failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(disconnectRedis);
