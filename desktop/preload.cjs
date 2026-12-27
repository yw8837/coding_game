'use strict';
const {contextBridge, ipcRenderer} = require('electron');
contextBridge.exposeInMainWorld('desktopBridge', Object.freeze({
  readClipboard: () => ipcRenderer.invoke('desktop:clipboard-read'),
  writeClipboard: text => ipcRenderer.invoke('desktop:clipboard-write', text),
  readCafeRecord: id => ipcRenderer.invoke('desktop:cafe-record', id),
  getPlatformInfo: () => ipcRenderer.invoke('desktop:platform'),
  getFullscreen: () => ipcRenderer.invoke('desktop:fullscreen'),
  setFullscreen: enabled => ipcRenderer.invoke('desktop:set-fullscreen', enabled),
  onFullscreenChange: callback => {
    if (typeof callback !== 'function') throw new TypeError('Callback required');
    const listener = (_event, enabled) => callback(enabled);
    ipcRenderer.on('desktop:fullscreen-changed', listener);
    return () => ipcRenderer.removeListener('desktop:fullscreen-changed', listener);
  },
  setLanguage: language => ipcRenderer.invoke('desktop:language', language),
  loadSave: () => ipcRenderer.invoke('desktop:load'),
  loadBackup: () => ipcRenderer.invoke('desktop:backup'),
  saveGame: raw => ipcRenderer.invoke('desktop:save', raw),
  exportBackup: raw => ipcRenderer.invoke('desktop:export', raw),
  exportApp: (html, name) => ipcRenderer.invoke('desktop:export-app', html, name),
  exportArchive: (data, name) => ipcRenderer.invoke('desktop:export-archive', data, name),
  unlockAchievements: ids => ipcRenderer.invoke('desktop:achievements', ids),
  onBeforeClose: callback => {
    if (typeof callback !== 'function') throw new TypeError('Callback required');
    const listener = () => callback();
    ipcRenderer.on('desktop:before-close', listener);
    return () => ipcRenderer.removeListener('desktop:before-close', listener);
  },
  confirmClose: () => ipcRenderer.invoke('desktop:confirm-close'),
}));
