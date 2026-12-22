const { app, BrowserWindow, dialog, utilityProcess } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const PORT = process.env.STREAMIVIO_DESKTOP_PORT || '4173';
const URL = 'http://127.0.0.1:' + PORT;
let serverProcess;
let mainWindow;
let serverExited = false;
let serverExitCode = null;
let serverOutput = '';

function appendServerOutput(chunk) {
  serverOutput = (serverOutput + String(chunk)).slice(-5000);
}

function getServerRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'streamivio-app')
    : path.join(__dirname, '..', '..', '.next', 'standalone');
}

async function waitForServer(timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (serverExited) {
      throw new Error('The Streamivio web server stopped during startup (exit code ' + serverExitCode + ').\n\n' + (serverOutput || 'No server output was captured.'));
    }
    try {
      const response = await fetch(URL, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error('Streamivio did not answer on ' + URL + ' within ' + (timeoutMs / 1000) + ' seconds.\n\n' + (serverOutput || 'The bundled Next.js server did not report an error.'));
}

function startServer() {
  const root = getServerRoot();
  const serverPath = path.join(root, 'server.js');
  if (!fs.existsSync(serverPath)) {
    throw new Error('The Streamivio server bundle is missing: ' + serverPath);
  }
  // Run Next.js in Electron's supported Node utility process, not by relaunching the app EXE.
  serverProcess = utilityProcess.fork(serverPath, [], {
    cwd: root,
    env: { ...process.env, HOSTNAME: '127.0.0.1', PORT, NODE_ENV: 'production' },
    stdio: 'pipe',
    serviceName: 'Streamivio Next.js server',
  });
  serverProcess.stdout?.on('data', appendServerOutput);
  serverProcess.stderr?.on('data', appendServerOutput);
  serverProcess.on('exit', (code) => {
    serverExited = true;
    serverExitCode = code;
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440, height: 920, minWidth: 900, minHeight: 620,
    show: false, backgroundColor: '#080d12', autoHideMenuBar: true, title: 'Streamivio',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  try {
    await waitForServer();
    await mainWindow.loadURL(URL);
    mainWindow.show();
  } catch (error) {
    dialog.showErrorBox('Streamivio could not start', error.message);
    app.quit();
  }
}

app.whenReady().then(async () => {
  try {
    startServer();
    await createWindow();
  } catch (error) {
    dialog.showErrorBox('Streamivio could not start', error.message);
    app.quit();
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  if (serverProcess && serverProcess.pid !== undefined) serverProcess.kill();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
