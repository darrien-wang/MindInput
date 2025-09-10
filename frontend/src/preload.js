/**
 * Electron Preload Script
 * Exposes safe APIs to the renderer process
 */
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Template management
  getCurrentTemplate: () => ipcRenderer.invoke('get-current-template'),
  setTemplate: (template) => ipcRenderer.invoke('set-template', template),
  
  // Window management
  hideWindow: () => ipcRenderer.invoke('hide-window'),
  showWindow: () => ipcRenderer.invoke('show-window'),
  getWindowSettings: () => ipcRenderer.invoke('get-window-settings'),
  
  // Event listeners
  onStartRecording: (callback) => {
    ipcRenderer.on('start-recording', callback);
  },
  onStopRecording: (callback) => {
    ipcRenderer.on('stop-recording', callback);
  },
  onSwitchTemplate: (callback) => {
    ipcRenderer.on('switch-template', (event, template) => callback(template));
  },
  onConfirmText: (callback) => {
    ipcRenderer.on('confirm-text', callback);
  },
  onCancelInput: (callback) => {
    ipcRenderer.on('cancel-input', callback);
  },
  
  // Remove listeners
  removeAllListeners: (channel) => {
    ipcRenderer.removeAllListeners(channel);
  },
  
  // Text insertion
  insertText: (text) => ipcRenderer.invoke('insert-text', text)
});