'use strict';
// Sandboxed preload. Never expose ipcRenderer or an arbitrary channel.
const {contextBridge,ipcRenderer}=require('electron');
if(process.isMainFrame&&location.href==='leaf://game/index.html'){
 contextBridge.exposeInMainWorld('leafFullscreen',{
  current:()=>ipcRenderer.invoke('leaf:fullscreen'),
  toggle:()=>ipcRenderer.invoke('leaf:fullscreen','toggle'),
  onChange:fn=>{
   if(typeof fn==='function')ipcRenderer.on('leaf:fullscreen-state',(_event,value)=>fn(value===true));
  }
 });
}
