FROM node:20-alpine

# Install Python, FFmpeg, and yt-dlp for video processing capabilities
RUN apk add --no-cache python3 py3-pip ffmpeg && \
    pip install --no-cache-dir --upgrade --break-system-packages yt-dlp


WORKDIR /app

# Copy root metadata and package files
COPY package.json ./
COPY frontend/package*.json ./frontend/
COPY backend/package*.json ./backend/

# Install dependencies for both frontend and backend
RUN cd frontend && npm ci || npm install
RUN cd backend && npm ci || npm install

# Copy all source files
COPY . .

# Build frontend static assets
RUN npm run build:frontend

# Create temp directory for video processing
RUN mkdir -p backend/temp

EXPOSE 5000

ENV PORT=5000
ENV NODE_ENV=production

CMD ["node", "backend/src/server.js"]
