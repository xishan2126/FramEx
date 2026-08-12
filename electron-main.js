import { app, BrowserWindow, dialog } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import net from 'net';
import { createRoutes } from './backend/src/routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;

function getLogFile() {
  try {
    return path.join(app.getPath('userData'), 'framex-error.log');
  } catch (e) {
    return path.join(process.cwd(), 'framex-error.log');
  }
}

function logError(msg) {
  try {
    const time = new Date().toISOString();
    fs.appendFileSync(getLogFile(), `[${time}] ${msg}\n`);
  } catch (e) {}
}

process.on('uncaughtException', (err) => {
  logError(`Uncaught Exception: ${err.stack || err}`);
  dialog.showErrorBox('FrameEx Startup Error', `An error occurred: ${err.message}`);
});

process.on('unhandledRejection', (reason) => {
  logError(`Unhandled Rejection: ${reason}`);
});

function findAvailablePort(startPort) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.listen(startPort, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
    server.on('error', () => {
      resolve(findAvailablePort(startPort + 1));
    });
  });
}

async function startExpressServer() {
  const expressApp = express();
  const PORT = await findAvailablePort(5000);

  let tempBaseDir;
  try {
    tempBaseDir = path.join(app.getPath('userData'), 'temp_processing');
  } catch (e) {
    tempBaseDir = path.join(process.cwd(), 'temp_processing');
  }

  if (!fs.existsSync(tempBaseDir)) {
    fs.mkdirSync(tempBaseDir, { recursive: true });
  }

  expressApp.use(cors());
  expressApp.use(express.json());
  expressApp.use('/api', createRoutes(tempBaseDir));

  // Serve static dist
  const frontendDist = path.join(__dirname, 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    expressApp.use(express.static(frontendDist));
    expressApp.use((req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  return new Promise((resolve, reject) => {
    const server = expressApp.listen(PORT, '127.0.0.1', () => {
      console.log(`FrameEx Embedded Server running at http://127.0.0.1:${PORT}`);
      resolve({ server, port: PORT });
    });
    server.on('error', reject);
  });
}

async function createWindow() {
  try {
    const { port } = await startExpressServer();

    mainWindow = new BrowserWindow({
      width: 1280,
      height: 850,
      minWidth: 900,
      minHeight: 650,
      title: 'FrameEx - Reference Frame Extractor',
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true
      }
    });

    mainWindow.loadURL(`http://127.0.0.1:${port}`);

    mainWindow.on('closed', () => {
      mainWindow = null;
    });
  } catch (err) {
    logError(`createWindow Error: ${err.stack || err}`);
    dialog.showErrorBox('FrameEx Launch Failed', err.message);
  }
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});
