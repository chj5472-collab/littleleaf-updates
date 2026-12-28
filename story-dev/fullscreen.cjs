'use strict';
// Sandboxed preload. Never expose ipcRenderer or an arbitrary channel.
const {contextBridge,ipcRenderer}=require('electron');
if(process.isMainFrame&&location.href==='leaf://game/index.html'){
 // Native Electron input normally consumes F11 before the renderer.
 // Keyboard injection and a few IMEs only emit DOM keyboard events.
 if(typeof addEventListener==='function')addEventListener('keydown',e=>{
  if(!e.isTrusted||(e.key!=='F11'&&e.code!=='F11'))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(!e.repeat)void ipcRenderer.invoke('leaf:fullscreen','toggle').catch(()=>{});
 },true);
 contextBridge.exposeInMainWorld('leafFullscreen',{
  current:()=>ipcRenderer.invoke('leaf:fullscreen'),
  toggle:()=>ipcRenderer.invoke('leaf:fullscreen','toggle'),
  onChange:fn=>{
   if(typeof fn==='function')ipcRenderer.on('leaf:fullscreen-state',(_event,value)=>fn(value===true));
  }
 });
}
