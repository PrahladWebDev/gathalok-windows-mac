// GathaLok desktop: the GathaLok website in its own window.
//
// The built website (web-dist/, made by scripts/build-web.js) is served from a
// private app://gathalok address. The website calls "/api/..."; those requests are
// passed on to the real GathaLok server, so the desktop app always has the same
// features, tales and accounts as the website, with no copy of the code to keep up.
const { app, BrowserWindow, Menu, protocol, net, shell, dialog, ipcMain } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const API_BASE = (process.env.GATHALOK_API || 'https://api.gathalok.prahladsingh.in').replace(/\/$/, '');
const SITE_URL = 'https://gathalok.prahladsingh.in';
const DEV_URL = process.env.ELECTRON_DEV_URL || null; // e.g. http://localhost:3000 while working on the website
const WEB_ROOT = path.join(__dirname, '..', 'web-dist');
const APP_ORIGIN = 'app://gathalok';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.map': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.txt': 'text/plain', '.mp3': 'audio/mpeg',
};

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

async function serveStatic(pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { return new Response('Bad request', { status: 400 }); }
  let file = path.normalize(path.join(WEB_ROOT, rel));
  if (!file.startsWith(WEB_ROOT)) return new Response('Forbidden', { status: 403 });
  try { if ((await fs.promises.stat(file)).isDirectory()) file = path.join(file, 'index.html'); } catch { /* not a file */ }
  try {
    const body = await fs.promises.readFile(file);
    return new Response(body, { headers: { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' } });
  } catch {
    // A page address like /stories/some-tale has no file: show the website, which opens that page itself.
    if (path.extname(rel)) return new Response('Not found', { status: 404 });
    const body = await fs.promises.readFile(path.join(WEB_ROOT, 'index.html'));
    return new Response(body, { headers: { 'Content-Type': MIME['.html'] } });
  }
}

function proxyApi(request, url) {
  const headers = new Headers(request.headers);
  headers.delete('origin');
  headers.delete('referer');
  const hasBody = !['GET', 'HEAD'].includes(request.method);
  return net.fetch(API_BASE + url.pathname + url.search, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    ...(hasBody ? { duplex: 'half' } : {}),
  }).catch(() => new Response(
    JSON.stringify({ success: false, message: 'Could not reach GathaLok. Check your internet connection.' }),
    { status: 503, headers: { 'Content-Type': 'application/json' } },
  ));
}

const isInternal = (url) => url.startsWith(APP_ORIGIN) || (DEV_URL && url.startsWith(DEV_URL));

// A link to the website itself (for example a shared tale) opens inside the app.
function toInternal(url) {
  if (!url.startsWith(SITE_URL)) return null;
  return `${DEV_URL || APP_ORIGIN}${url.slice(SITE_URL.length) || '/'}`;
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280, height: 860, minWidth: 980, minHeight: 640,
    backgroundColor: '#0D0A1A', // the website's dark background, so there is no white flash
    title: 'GathaLok',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWindow.once('ready-to-show', () => { mainWindow.maximize(); mainWindow.show(); });

  // Outside links (sources, YouTube, the privacy policy...) open in the real browser.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const inside = toInternal(url);
    if (inside) mainWindow.loadURL(inside);
    else if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (isInternal(url)) return;
    event.preventDefault();
    const inside = toInternal(url);
    if (inside) mainWindow.loadURL(inside);
    else if (/^https?:/i.test(url)) shell.openExternal(url);
  });

  mainWindow.loadURL(DEV_URL || `${APP_ORIGIN}/`);
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: 'Edit', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: 'View', submenu: [
      { label: 'Back', accelerator: 'Alt+Left', click: () => { const wc = mainWindow?.webContents; if (!wc) return; if (wc.navigationHistory) wc.navigationHistory.goBack(); else wc.goBack(); } },
      { label: 'Home', accelerator: 'Alt+Home', click: () => mainWindow?.loadURL(`${DEV_URL || APP_ORIGIN}/`) },
      { type: 'separator' },
      { role: 'reload' }, { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' },
      { role: 'togglefullscreen' },
      ...(app.isPackaged ? [] : [{ type: 'separator' }, { role: 'toggleDevTools' }]),
    ] },
    { label: 'Window', submenu: [{ role: 'minimize' }, { role: 'close' }] },
  ]));
}

// Kept from the earlier desktop app, so anything that still calls them keeps working.
ipcMain.handle('open-external', (_e, url) => { if (typeof url === 'string' && /^https?:\/\//i.test(url)) shell.openExternal(url); });
ipcMain.handle('confirm-dialog', async (_e, { title, message, confirmLabel, cancelLabel, destructive } = {}) => {
  const r = await dialog.showMessageBox(mainWindow, {
    type: destructive ? 'warning' : 'question', buttons: [cancelLabel || 'Cancel', confirmLabel || 'OK'],
    defaultId: 1, cancelId: 0, title: title || 'Confirm', message: title || 'Confirm', detail: message || '',
  });
  return r.response === 1;
});

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); }
  });
  app.whenReady().then(() => {
    app.setAppUserModelId('com.gathalok.desktop');
    protocol.handle('app', (request) => {
      const url = new URL(request.url);
      return url.pathname.startsWith('/api/') ? proxyApi(request, url) : serveStatic(url.pathname);
    });
    buildMenu();
    createWindow();
    app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
