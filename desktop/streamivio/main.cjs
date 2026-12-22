const { app, BrowserWindow, dialog } = require("electron");
const { spawn } = require("node:child_process");
const path = require("node:path");

const PORT = process.env.STREAMIVIO_DESKTOP_PORT || "4173";
const URL = `http://127.0.0.1:${PORT}`;
let serverProcess;
let mainWindow;

function getServerRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, "streamivio-app")
    : path.join(__dirname, "..", "..", ".next", "standalone");
}

async function waitForServer(timeoutMs = 45000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (serverProcess && serverProcess.exitCode !== null) {
      throw new Error(`Streamivio server exited with code ${serverProcess.exitCode}.`);
    }
    try {
      const response = await fetch(URL, { signal: AbortSignal.timeout(1200) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error("Streamivio took too long to start. Please restart the app.");
}

function startServer() {
  const root = getServerRoot();
  const serverPath = path.join(root, "server.js");
  serverProcess = spawn(process.execPath, [serverPath], {
    cwd: root,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      HOSTNAME: "127.0.0.1",
      PORT,
      NODE_ENV: "production",
    },
    stdio: "ignore",
    windowsHide: true,
  });
  serverProcess.on("error", (error) => console.error("Streamivio server error:", error));
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 900,
    minHeight: 620,
    show: false,
    backgroundColor: "#080d12",
    autoHideMenuBar: true,
    title: "Streamivio",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  try {
    await waitForServer();
    await mainWindow.loadURL(URL);
    mainWindow.show();
  } catch (error) {
    dialog.showErrorBox("Streamivio couldn't start", error.message);
    app.quit();
  }
}

app.whenReady().then(async () => {
  startServer();
  await createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("before-quit", () => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
