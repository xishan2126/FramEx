import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createRoutes } from './routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Base temp directory for job files
const tempBaseDir = path.join(__dirname, '..', 'temp');
if (!fs.existsSync(tempBaseDir)) {
  fs.mkdirSync(tempBaseDir, { recursive: true });
}

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api', createRoutes(tempBaseDir));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Frame Extractor API' });
});

// Serve frontend static build if available
const frontendDist = path.join(__dirname, '..', '..', 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.use((req, res) => {
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}


const HOST = process.env.HOST || '0.0.0.0';
let currentPort = parseInt(PORT, 10);

function startServer(portToTry) {
  const server = app.listen(portToTry, HOST, () => {
    console.log(`===================================================`);
    console.log(`  🚀 FrameEx is Live at: http://localhost:${portToTry}`);
    console.log(`  Press Ctrl + C to stop the app anytime.`);
    console.log(`===================================================`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`Port ${portToTry} is in use, trying ${portToTry + 1}...`);
      startServer(portToTry + 1);
    } else {
      console.error('Server error:', err);
    }
  });
}

startServer(currentPort);



