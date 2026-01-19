
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  saveVault: (content) => ipcRenderer.invoke('save-vault', content),
  loadVault: () => ipcRenderer.invoke('load-vault')
});
