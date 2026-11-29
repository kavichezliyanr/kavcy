/**
 * Kavcy Desktop Wrapper for macOS (.dmg) and Windows (.exe).
 * Includes Global Hotkey Launcher (Cmd/Ctrl + Shift + K) and local zero-knowledge server.
 */
const { app, BrowserWindow, globalShortcut } = require('electron');
const path = require('node:path');
const { fork } = require('node:child_process');

let serverProc = null;
let mainWin = null;

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 390,
    minHeight: 620,
    title: 'Kavcy — Post-Quantum Personal AI Vault',
    backgroundColor: '#0b0b0d',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWin.loadURL('http://127.0.0.1:8787');
}

app.whenReady().then(() => {
  const serverPath = path.join(__dirname, '..', 'server', 'index.mjs');
  serverProc = fork(serverPath, [], {
    env: { ...process.env, PORT: '8787', NODE_ENV: 'production' },
  });

  setTimeout(() => {
    createWindow();
    globalShortcut.register('CommandOrControl+Shift+K', () => {
      if (!mainWin) return;
      if (mainWin.isVisible()) mainWin.hide();
      else {
        mainWin.show();
        mainWin.focus();
      }
    });
  }, 600);
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (serverProc) serverProc.kill();
});

app.on('window-all-closed', () => {
  if (serverProc) serverProc.kill();
  if (process.platform !== 'darwin') app.quit();
});
