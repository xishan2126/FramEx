import { app, BrowserWindow } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import { createRoutes } from './backend/src/routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow = null;

function startExpressServer() {
  const expressApp = express();
  const PORT = process.env.PORT || 5000;

  const tempBaseDir = path.join(app.getPath('userData'), 'temp_processing');
  if (!fs.existsSync(tempBaseDir)) {
    fs.mkdirSync(tempBaseDir, { recursive: true });
  }

  expressApp.use(cors());
  expressApp.use(express.json());
  expressApp.use('/api', createRoutes(tempBaseDir));

  const frontendDist = path.join(__dirname, 'frontend', 'dist');
  if (fs.existsSync(frontendDist)) {
    expressApp.use(express.static(frontendDist));
    expressApp.get('*', (req, res) => {
      res.sendFile(path.join(frontendDist, 'index.html'));
    });
  }

  return new Promise((resolve) => {
    const server = expressApp.listen(PORT, '127.0.0.1', () => {
      console.log(`Electron Embedded Server running at http://127.0.0.1:${PORT}`);
      resolve({ server, port: PORT });
    });
  });
}

async function createWindow() {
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
