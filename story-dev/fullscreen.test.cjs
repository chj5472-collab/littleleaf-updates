'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
test('game button and F11 share the window and reject requests from other frames',()=>{
 const url='leaf://game/index.html',events={},ipc={},listeners={},frame={},window={};
 let current=false;
 const wc={mainFrame:frame,getURL:()=>url,on:(id,fn)=>events[id]=fn,send:(id,v)=>listeners[id]({},v)};
 const win={webContents:wc,on:wc.on,isDestroyed:()=>false,isFullScreen:()=>current,
  setFullScreen:v=>{current=v;events[v?'enter-full-screen':'leave-full-screen']()}};
 const main=read('main.cjs');
 assert.match(main,/preload: path.join\(__dirname,'fullscreen.cjs'\)/);
 assert.match(read('Start-Story.cmd'),/main.cjs fullscreen.cjs update.cjs/);
 vm.runInNewContext(main.slice(main.indexOf('    function toggleFullscreen'),main.indexOf("    win.once('ready-to-show'")),
  {win,titleUrl:url,ipcMain:{handle:(id,fn)=>ipc[id]=fn}});
 vm.runInNewContext(read('fullscreen.cjs'),{location:{href:url},process:{isMainFrame:true},require:()=>({
  contextBridge:{exposeInMainWorld:(id,api)=>window[id]=api},ipcRenderer:{
   invoke:(id,...args)=>ipc[id]({sender:wc,senderFrame:frame},...args),on:(id,fn)=>listeners[id]=fn
  }})});
 const api=window.leafFullscreen,states=[];
 api.onChange(v=>states.push(v));assert.equal(api.current(),false);
 assert.equal(api.toggle(),true);
 const press=repeat=>events['before-input-event']({preventDefault(){}},{key:'F11',type:'keyDown',isAutoRepeat:repeat});
 press(true);assert.equal(api.current(),true);press(false);assert.equal(api.current(),false);
 press(false);assert.equal(api.toggle(),false);assert.deepEqual(states,[true,false,true,false]);
 assert.throws(()=>ipc['leaf:fullscreen']({sender:wc,senderFrame:{}},'toggle'),/Invalid/);
 assert.throws(()=>ipc['leaf:fullscreen']({sender:{},senderFrame:frame},'toggle'),/Invalid/);
 wc.getURL=()=> 'leaf://game/__starting.html';
 assert.throws(()=>api.toggle(),/Invalid/);assert.equal(current,false);
});
