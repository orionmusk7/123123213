
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

// 真正的本地数据存储路径：C:\Users\用户名\AppData\Roaming\secure-vault-pro\vault.dat
const VAULT_PATH = path.join(app.getPath('userData'), 'vault.dat');

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: "Vault Pro - 离线加密保险库",
    autoHideMenuBar: true, // 隐藏菜单栏，更像原生程序
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // 使用绝对路径加载
  win.loadFile(path.join(__dirname, 'index.html'));
  
  // 生产环境关闭开发者工具
  // if (process.env.NODE_ENV === 'development') {
  //   win.webContents.openDevTools();
  // }
}

app.whenReady().then(createWindow);

// 监听保存请求
ipcMain.handle('save-vault', async (event, content) => {
  try {
    // 确保目录存在
    const dir = path.dirname(VAULT_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    
    fs.writeFileSync(VAULT_PATH, content, 'utf8');
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 监听读取请求
ipcMain.handle('load-vault', async () => {
  try {
    if (fs.existsSync(VAULT_PATH)) {
      return fs.readFileSync(VAULT_PATH, 'utf8');
    }
    return null;
  } catch (err) {
    return null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
