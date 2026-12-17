const { app, BrowserWindow, dialog, Menu, net, protocol } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const assetPath = require('./asset-path.cjs');

app.setName('LittleLeaf Story Dev');
const profile=path.join(app.getPath('appData'), 'LittleLeaf-StoryDev-v2');
fs.mkdirSync(profile, { recursive: true });
app.setPath('userData', profile);
app.setPath('sessionData', profile);
protocol.registerSchemesAsPrivileged([{
  scheme: 'leaf',
  privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
}]);

const titleUrl = 'leaf://game/index.html';
let win;
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(async () => {
    const root = path.join(process.env.LITTLELEAF_SOURCE_DIR, 'resources','dist');
    const files = require('./patch.cjs')(root);
    protocol.handle('leaf', async request => {
      try {
        const file = assetPath(root, request.url);
        if (!file) return new Response(null, { status: 403 });
        const name = path.relative(root,file);
        if(Object.hasOwn(files,name))return new Response(files[name],{headers:{
          'Content-Type': name.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8',
          'Cache-Control':'no-store'
        }});
        return await net.fetch(pathToFileURL(file).href, { headers: request.headers });
      } catch {
        return new Response(null, { status: 404 });
      }
    });
    Menu.setApplicationMenu(null);
    win = new BrowserWindow({
      title: '리틀리프 · 스토리 개발판', width: 1280, height: 720, useContentSize: true,
      backgroundColor: '#18271d', show: false,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (event, url) => {
      if (url !== titleUrl) event.preventDefault();
    });
    win.webContents.on('before-input-event', (event, key) => {
      if (key.key !== 'F11') return;
      event.preventDefault();
      if (key.type === 'keyDown' && !key.isAutoRepeat) win.setFullScreen(!win.isFullScreen());
    });
    win.once('ready-to-show', () => win.show());
    await win.loadURL(titleUrl);
  }).catch(error => {
    dialog.showErrorBox('리틀리프 실행 오류', error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}

