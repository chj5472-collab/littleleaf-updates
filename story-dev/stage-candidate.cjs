'use strict';
// Isolated copy only. No tags, releases, update feeds, or writes to existing installations.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const [runtime,out]=process.argv.slice(2).map(v=>path.resolve(v));
assert(runtime&&out&&!fs.existsSync(out),'A verified base and an unused output directory are required.');
const base=path.join(runtime,'resources','dist'),patch=require('./patch.cjs'),files=patch(base);
const local=name=>path.join(__dirname,name);
const read=name=>fs.readFileSync(local(name),'utf8');
const dist=path.join(out,'dist'),desktop=path.join(out,'desktop');
const write=(target,data)=>{fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,data)};
fs.cpSync(base,dist,{recursive:true,dereference:true});
fs.cpSync(local('dist'),dist,{recursive:true,force:true});
delete files['lab.js'];
fs.rmSync(path.join(dist,'events','warrior-lab.js'),{force:true});
files['index.html']=files['index.html'].replace(/<script src="(?:events\/warrior-lab|lab)\.js"><\/script>/g,'')
 .replace('<html lang="ko">','<html lang="ko" class="leaf-parchment">')
 .replace(/<title>[^<]*<\/title>/,'<title>리틀리프 2.0</title>');
assert(!files['index.html'].includes('lab.js')&&files['index.html'].includes('class="leaf-parchment"'));
for(const [name,source] of Object.entries(files))write(path.join(dist,name),source);
for(const [,url] of files['index.html'].matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"?]+)/g)){
 if(!url.startsWith('data:'))assert(fs.existsSync(path.join(dist,url)),url);
}
for(const name of ['boy0','boy1','girl0','girl1','shared0','shared1','shared2','shared3','female0','male0'])assert(fs.statSync(path.join(dist,'assets/opening',name+'.bin')).size>0);
for(const file of ['asset-path.cjs','fullscreen.cjs'])write(path.join(desktop,file),read(file));
const tmpl=read('main.cjs');
const pre=tmpl.slice(0,tmpl.indexOf('    const root =')).replace('LittleLeaf Story Dev','리틀리프').replace('LittleLeaf-StoryDev-v2','LittleLeaf-Story-v2');
const windows=tmpl.slice(tmpl.indexOf('    Menu.setApplicationMenu'),tmpl.indexOf("    await win.loadURL('leaf://game/__starting.html')")).replace('리틀리프 · 스토리 개발판','리틀리프 2.0').replace('webPreferences: { preload:', 'webPreferences: { devTools:false, preload:');
const main=pre+`
    const root=path.join(process.resourcesPath,'dist');
    protocol.handle('leaf',async request=>{
      try{
        const target=assetPath(root,request.url);
        if(!target)return new Response(null,{status:403});
        return await net.fetch(pathToFileURL(target).href,{headers:request.headers});
      }catch{return new Response(null,{status:404})}
    });
`+windows+`
    await win.loadURL(titleUrl);
    const ok=await win.webContents.executeJavaScript('typeof Story!=="undefined" && typeof startAdventure==="function" && !document.getElementById("lab-badge") && !document.getElementById("lab-box")');
    if(!ok)throw Error('게임 초기화 실패');
    if(app.isPackaged&&process.env.LITTLELEAF_OFFLINE!=='1'){
      const {autoUpdater}=require('electron-updater');
      autoUpdater.allowDowngrade=false;
      autoUpdater.on('error',e=>console.warn(e.message));
      autoUpdater.checkForUpdatesAndNotify().catch(e=>console.warn(e.message));
    }
  }).catch(error=>{dialog.showErrorBox('리틀리프 실행 오류',error.message);app.quit()});
  app.on('window-all-closed',()=>app.quit());
}
`;
new vm.Script(main);assert(!/story-renewal|LITTLELEAF_SOURCE_DIR|updater\.check\(/.test(main));
write(path.join(desktop,'main.cjs'),main);
const pkg=JSON.parse(read('../automation/package.json'));
pkg.version='2.0.0';pkg.build.files.push('desktop/fullscreen.cjs');
write(path.join(out,'package.json'),JSON.stringify(pkg,null,2));
console.log('Isolated v'+pkg.version+' source staged. Copy the official leaf.ico before packaging.');
