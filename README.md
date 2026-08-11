# FrameEx — Reference Frame Extractor

**FrameEx** is a high-performance web application designed for 3D modelers, animators, digital artists, and CAD researchers to extract crisp reference frames and scene cuts from any YouTube video.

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

---

## 📄 License

MIT License — free for personal and commercial reference work.
