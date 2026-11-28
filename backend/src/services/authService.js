// Staff accounts and login tokens.
//
// Storage:  cafe:staff:{username} -> JSON { username, passwordHash, role, createdAt }
// Passwords are NEVER stored as plain text: bcrypt turns them into a one-way hash.

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getRedis } from '../config/redis.js';
import { keys } from '../db/keys.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

const BCRYPT_ROUNDS = 10;

// Used when the username does not exist, so a wrong username takes as long as a
// wrong password (an attacker cannot tell which usernames are real).
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

export async function saveStaffAccount(username, password) {
  const account = {
    username: username.toLowerCase(),
    passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
    role: 'staff',
    createdAt: new Date().toISOString()
  };
  await getRedis().set(keys.staff(username), JSON.stringify(account));
  return { username: account.username, role: account.role };
}

// Runs when the server starts: creates the first staff account from the
// environment variables, but only if it does not exist yet.
export async function ensureStaffAccount() {
  if (!env.staffPassword) {
    console.warn('[auth] STAFF_PASSWORD is not set - no staff account was created automatically');
    return;
  }
  const exists = await getRedis().exists(keys.staff(env.staffUsername));
  if (!exists) {
    await saveStaffAccount(env.staffUsername, env.staffPassword);
    console.log(`[auth] created staff account "${env.staffUsername}"`);
  }
}

export async function login(username, password) {
  const json = await getRedis().get(keys.staff(username));
  const account = json ? JSON.parse(json) : null;

  const passwordMatches = await bcrypt.compare(password, account ? account.passwordHash : DUMMY_HASH);

  if (!account || !passwordMatches) {
    // Same message for both cases on purpose.
    throw ApiError.unauthorized('Incorrect username or password');
  }

  const user = { username: account.username, role: account.role };
  const token = jwt.sign(user, env.jwtSecret, { expiresIn: env.jwtExpiresIn, subject: account.username });

  return { token, user };
}

export function verifyToken(token) {
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    return { username: payload.username, role: payload.role };
  } catch {
    throw ApiError.unauthorized('Your session has expired. Please log in again.');
  }
}
