// Runs the production build on this machine the way the container runs it:
// the standalone server, with the static assets copied next to it.
//
// The container sets AISLE_CART_SECRET and refuses to work without it. Here,
// when none is given, a new one is made for each run. Carts from an earlier
// run are then dropped, which does not matter on a laptop.

import { randomBytes } from 'node:crypto';
import { cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const standalone = `${root}.next/standalone`;

if (!existsSync(`${standalone}/server.js`)) {
  console.error('No production build found. Run "npm run build" first.');
  process.exit(1);
}

cpSync(`${root}.next/static`, `${standalone}/.next/static`, { recursive: true });
if (existsSync(`${root}public`)) cpSync(`${root}public`, `${standalone}/public`, { recursive: true });

process.env.PORT ??= '3100';
process.env.HOSTNAME ??= '127.0.0.1';
process.env.AISLE_CART_SECRET ??= randomBytes(32).toString('base64url');

await import(`file://${standalone}/server.js`);
