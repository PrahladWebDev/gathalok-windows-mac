// Builds the GathaLok website (the React app in PrahladWebDev/gathalok, folder
// frontend/) and copies it into web-dist/, which the desktop app shows.
//
// Where the website code comes from, in this order:
//   1. GATHALOK_WEB_DIR=/path/to/gathalok/frontend   (your own checkout)
//   2. ../gathalok/frontend next to this folder      (if you have both repos side by side)
//   3. a fresh copy of the main branch, downloaded into .web-src/
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const target = path.join(root, 'web-dist');
const REPO = 'https://github.com/PrahladWebDev/gathalok.git';

function websiteFolder() {
  if (process.env.GATHALOK_WEB_DIR) return path.resolve(process.env.GATHALOK_WEB_DIR);
  const sibling = path.resolve(root, '..', 'gathalok', 'frontend');
  if (fs.existsSync(path.join(sibling, 'package.json'))) return sibling;
  const copy = path.join(root, '.web-src');
  fs.rmSync(copy, { recursive: true, force: true });
  console.log('Downloading the website code (main branch)…');
  execSync(`git clone --depth 1 ${REPO} "${copy}"`, { stdio: 'inherit' });
  return path.join(copy, 'frontend');
}

const web = websiteFolder();
console.log(`Website code: ${web}`);
const run = (cmd, env = {}) => execSync(cmd, { cwd: web, stdio: 'inherit', shell: true, env: { ...process.env, ...env } });

if (!fs.existsSync(path.join(web, 'node_modules'))) run(fs.existsSync(path.join(web, 'package-lock.json')) ? 'npm ci' : 'npm install');
run('npm run build', {
  // The app serves the site from app://gathalok and passes /api on to the real server (electron/main.js).
  REACT_APP_API_URL: '/api',
  // Shared links ("copy link", canonical links) still point at the public website.
  REACT_APP_SITE_URL: process.env.GATHALOK_SITE_URL || 'https://gathalok.prahladsingh.in',
  GENERATE_SOURCEMAP: 'false',
  CI: 'false',
});

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(path.join(web, 'build'), target, { recursive: true });
console.log(`Website copied to ${target}`);
