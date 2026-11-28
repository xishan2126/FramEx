# FrameEx — Reference Frame Extractor

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-framexp.netlify.app-00C7B7?logo=netlify)](https://framexp.netlify.app)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js)](https://nodejs.org/)

**FrameEx** is a high-performance web and desktop application designed for 3D modelers, animators, digital artists, and CAD researchers to extract crisp reference frames and scene cuts from any YouTube video.

---

## 🌟 Key Features

- **Live Netlify Web App**: [https://framexp.netlify.app](https://framexp.netlify.app)
- **Smart Video Ingestion**: Instant YouTube URL validation and high-resolution video downloading.

- **Multiple Extraction Modes**:
  - **Interval**: Extract a frame every N seconds (e.g. 1s, 2s, 5s, 10s or custom interval).
  - **Frame Count**: Specify exact number of frames evenly spaced across video duration.
  - **Scene Change Detection**: Automatically detect camera cut angles and scene transitions.
- **Custom Quality & Format Controls**: Export in Pristine JPEG, PNG, or WebP at custom resolution options (4K, 1080p, 720p, etc.).
- **Interactive Lightbox & Gallery**: Preview extracted frames, view timestamp metadata, inspect individual frames, and download individually or as a single **ZIP package**.
- **Unified Single-Server Architecture**: Node.js Express backend serving the compiled React / Vite frontend.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, Lucide Icons, Canvas Confetti, Tailwind / Custom Glassmorphism CSS design tokens.
- **Backend**: Node.js, Express, FFmpeg (via `ffmpeg-static`), `yt-dlp` for video downloading, `archiver` for ZIP creation.

---

## 🚀 Local Development Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher)
- [Python 3](https://www.python.org/) (for `yt-dlp` support)
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) (`pip install yt-dlp`)

### Quick Start

1. **Clone the repository**:
   ```bash
   git clone https://github.com/xishan2126/FramEx.git
   cd FramEx
   ```

2. **Install backend dependencies**:
   ```bash
   cd backend
   npm install
   ```

3. **Install frontend dependencies**:
   ```bash
   cd ../frontend
   npm install
   ```

4. **Run in development mode**:
   - Start backend:
     ```bash
     cd backend
     npm run dev
     ```
   - In a separate terminal, start frontend dev server:
     ```bash
     cd frontend
     npm run dev
     ```
   - Open your browser at `http://localhost:3000`.

---

## 🌐 Production Build & Hosting

### Option 1: Docker Deployment (Recommended)

Build and run using Docker (includes Node.js, FFmpeg, and `yt-dlp` pre-configured):

```bash
docker build -t framex .
docker run -p 5000:5000 framex
```

Access the app at `http://localhost:5000`.

### Option 2: Render / Railway / Fly.io

1. **Render**:
   - Connect your GitHub repository `https://github.com/xishan2126/FramEx`.
   - Render automatically detects `render.yaml` or set environment to **Docker**.
   - Deploy!

2. **Railway / Heroku**:
   - Create a Web Service from the repo.
   - RailWay will use the included `Dockerfile` or `Procfile`.

### Option 3: Manual Node Server Hosting

1. Build the frontend static bundle:
   ```bash
   npm run build
   ```
2. Start the production backend server:
   ```bash
   npm start
   ```

## 🍪 Required: YouTube Cookies for Cloud Hosting (Render/Railway/Docker)

YouTube blocks datacenter server IPs from downloading videos unless a valid logged-in cookie session is provided. **This is required for the app to work on Render.**

### How to Export Your YouTube Cookies (5 minutes):

1. **Install the browser extension**: [Get cookies.txt LOCALLY](https://chrome.google.com/webstore/detail/get-cookiestxt-locally/cclelndahbckbenkjhflpdbgdldlbecc) (Chrome) or [cookies.txt](https://addons.mozilla.org/en-US/firefox/addon/cookies-txt/) (Firefox).

2. **Go to [youtube.com](https://www.youtube.com)** and make sure you are **signed in** to your Google account.

3. Click the extension icon → **Export cookies for youtube.com** → saves a `cookies.txt` file.

4. Open `cookies.txt` in a text editor and **copy all the text** (it starts with `# Netscape HTTP Cookie File`).

5. **Add to Render**:
   - Go to your [Render Dashboard](https://dashboard.render.com) → **framex** service.
   - Click **Environment** tab → **Add Environment Variable**.
   - **Key**: `YOUTUBE_COOKIES`
   - **Value**: paste the full contents of `cookies.txt`
   - Click **Save Changes** → Render will automatically redeploy.

6. **Test** at [https://framexp.netlify.app](https://framexp.netlify.app) — extraction will now work instantly! ✅

> **Note**: Cookies expire after some time. If extraction stops working, repeat this process to get fresh cookies.

---

## 📄 License

MIT License — free for personal and commercial reference work.

