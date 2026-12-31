import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const pwaRequire = createRequire(require.resolve('vite-plugin-pwa'));
const workboxRequire = createRequire(pwaRequire.resolve('workbox-build'));
// Check Workbox's actual glob dependency, since ESLint also installs older major versions.
const globVersion = workboxRequire('glob/package.json').version;
assert.equal(globVersion, require('../package.json').overrides['workbox-build'].glob['.']);
const [globMajor, globMinor, globPatch] = globVersion.split('.').map(Number);
assert(globMajor === 15 && (globMinor > 0 || globPatch >= 14), 'Workbox requires patched glob 15.0.14 or later in the 15.x series');
const globRequire = createRequire(workboxRequire.resolve('glob'));
const minimatchVersion = globRequire('minimatch/package.json').version;
assert.equal(minimatchVersion, require('../package.json').overrides['workbox-build'].glob.minimatch);
const [major, minor, patch] = minimatchVersion.split('.').map(Number);
assert(major !== 11 || minor > 0 || patch >= 25, 'CVE-2026-162207 requires a patched minimatch');
const { glob, globSync } = workboxRequire('glob');
const entryFiles = globSync('dist/assets/*.js', { cwd: process.cwd() });
assert(entryFiles.length >= 3, 'Workbox glob API discovers the generated app entries');
await assert.rejects(glob('dist/**/*', { cwd: process.cwd(), signal: AbortSignal.abort(new Error('expected-cancel')) }), /expected-cancel/);

const worker = readFileSync('dist/sw.js', 'utf8');
const urls = [...worker.matchAll(/\burl\s*:\s*["']([^"']+)["']/g)].map(match => match[1]);
assert(urls.length >= 5, 'Generated service worker contains the precache');
for (const url of urls) {
 assert(!url.includes('..') && !url.startsWith('/') && !url.includes('://'), 'Precache URLs stay local');
 assert(!/(^|\/)(config|login)\.json$|\.env|\.php$/.test(url), 'Private configuration and PHP stay outside the precache');
 assert(existsSync(resolve('dist', url)), `Precached file exists: ${url}`);
}
console.log(`Security build: glob discovery/cancellation and ${urls.length} existing public precache entries passed.`);
