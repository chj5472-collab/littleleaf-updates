const { app, BrowserWindow, dialog, Menu, net, protocol, ipcMain } = require('electron');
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
    const updater=require('./update.cjs').create(root,process.env.LITTLELEAF_UPDATES||path.join(profile,'story-builds-v4'));
    let active;
    const html=code=>new Response(code,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
    const splash=msg=>html('<!doctype html><meta charset="utf-8"><title>리틀리프 DEV</title><body style="background:#142e29;color:#f5df98;font:18px sans-serif;text-align:center;padding-top:22vh"><h2>리틀리프  ·  DEV</h2><p id="progress">'+msg+'</p></body>');
    protocol.handle('leaf', async request => {
      try {
        const file = assetPath(root, request.url);
        if (!file) return new Response(null, { status: 403 });
        const name = path.relative(root,file).split(path.sep).join('/');
        if(name==='__starting.html')return splash('개발판 업데이트 확인 중…');
        if(!active||name.startsWith('../')||path.isAbsolute(name))return new Response(null,{status:404});
        const {files,paths}=active;

        if(paths.has(name))return await net.fetch(pathToFileURL(paths.get(name)).href,{headers:request.headers});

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
      webPreferences: { preload: path.join(__dirname,'fullscreen.cjs'), sandbox: true, contextIsolation: true, nodeIntegration: false }
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (event, url) => {
      if (url !== titleUrl) event.preventDefault();
    });
    function toggleFullscreen(){
      win.setFullScreen(!win.isFullScreen());
    }
    ipcMain.handle('leaf:fullscreen',(event,action)=>{
      const wc=win.webContents;
      if(event.sender!==wc||event.senderFrame!==wc.mainFrame||wc.getURL()!==titleUrl)
        throw Error('Invalid fullscreen caller');
      if(action==='toggle')toggleFullscreen();
      return win.isFullScreen();
    });
    const notifyScreen=()=>{
      if(!win.isDestroyed()&&win.webContents.getURL()===titleUrl)
        win.webContents.send('leaf:fullscreen-state',win.isFullScreen());
    };
    win.on('enter-full-screen',notifyScreen);
    win.on('leave-full-screen',notifyScreen);
    win.webContents.on('before-input-event', (event, key) => {
      if (key.key !== 'F11' && key.code !== 'F11') return;
      event.preventDefault();
      if (key.type === 'keyDown' && !key.isAutoRepeat) toggleFullscreen();
    });
    win.once('ready-to-show', () => win.show());
    win.webContents.session.setPermissionRequestHandler((wc,permission,callback)=>callback(false));
    win.webContents.session.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(details,callback)=>{
      callback({cancel:true});
    });
    await win.loadURL('leaf://game/__starting.html');
    const status=message=>win.webContents.executeJavaScript('document.getElementById("progress").textContent='+JSON.stringify(message)).catch(()=>{});
    const local=updater.local();
    async function launch(build,label){
      active=build;
      await win.loadURL(titleUrl);
      const ok=await win.webContents.executeJavaScript('!!document.getElementById("lab-badge") && typeof Story!=="undefined" && typeof startAdventure==="function"');
      if(!ok)throw Error('개발판 초기화 실패');
      const badge='V4 · '+label+' · '+build.id+' · F8';
      await win.webContents.executeJavaScript('document.getElementById("lab-badge").textContent='+JSON.stringify(badge));
    }
    const retryFile=path.join(profile,'retry-v4.txt');
    const source=local.id===updater.tag?'내장판':'저장본';
    if(process.env.LITTLELEAF_OFFLINE==='1')return launch(local,'오프라인 · '+source);
    let retry=0;
    try{retry=Number(fs.readFileSync(retryFile,'utf8'))}catch{}
    if(retry>Date.now()&&retry-Date.now()<3700000)return launch(local,'업데이트 대기 · '+source);
    try{
      const latest=await updater.check((i,n)=>status('개발판 파일 받는 중  '+i+' / '+n));
      await launch(latest,latest.id===local.id?'개발판 최신':'업데이트 완료');
      if(win.isDestroyed())return;
      updater.commit(latest);
    }catch(error){
      if(win.isDestroyed())return;
      try{fs.writeFileSync(path.join(profile,'last-update-error.log'),new Date().toISOString()+' V4 '+local.id+' '+error.message+' '+(error.cause?.code||''))}catch{}
      if(error.retry>Date.now())try{fs.writeFileSync(retryFile,String(error.retry))}catch{}
      const reason=error.status?'GitHub '+error.status:'업데이트 실패';
      await launch(local,reason+' · '+source);
    }
  }).catch(error => {
    dialog.showErrorBox('리틀리프 실행 오류', error.message);
    app.quit();
  });
  app.on('window-all-closed', () => app.quit());
}

