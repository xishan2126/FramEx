import fs from 'fs';
import path from 'path';
import { exec, execFile } from 'child_process';
import ffmpegStaticPath from 'ffmpeg-static';
import archiver from 'archiver';
import { jobManager } from './jobManager.js';

// Resolve real binary path (unpacks app.asar to app.asar.unpacked if packaged)
const ffmpegPath = (ffmpegStaticPath || '').replace('app.asar', 'app.asar.unpacked');

// Helper to format seconds into HH:MM:SS
function formatTimestamp(seconds) {
  const secs = Math.max(0, Math.floor(seconds));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
}

// Helper to parse HH:MM:SS or MM:SS or S to seconds
function parseTimestamp(str) {
  if (!str || typeof str !== 'string') return 0;
  const parts = str.trim().split(':').map(Number);
  if (parts.some(isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

// Execute command string asynchronously returning promise
function runExec(cmdString, options = {}) {
  return new Promise((resolve, reject) => {
    exec(cmdString, { maxBuffer: 50 * 1024 * 1024, ...options }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr || stdout || error.message));
      else resolve(stdout);
    });
  });
}

// Execute binary file with array arguments directly (bypasses shell escaping bugs & headers CRLF issues)
function runExecFile(file, args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(file, args, { maxBuffer: 50 * 1024 * 1024, ...options }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr || stdout || error.message));
      else resolve(stdout);
    });
  });
}

// Parallel worker pool helper for high-speed multi-threading
async function mapConcurrent(items, limit, fn) {
  const results = new Array(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const i = index++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

/**
 * INSTANT SNAPSHOT ENGINE
 * Resolves a direct stream URL from YouTube using yt-dlp --dump-json
 * WITHOUT downloading any video file at all. Returns stream URL + metadata.
 * FFmpeg then seeks directly into the remote URL for per-frame snapshots.
 */
async function resolveStreamUrl(youtubeUrl, jobDir) {
  let cookiesArg = '';
  if (process.env.YOUTUBE_COOKIES) {
    const cookiesPath = path.join(jobDir, 'cookies.txt');
    let cookiesContent = process.env.YOUTUBE_COOKIES.trim();

    if (!cookiesContent.startsWith('#') && !cookiesContent.includes('\t')) {
      try {
        const decoded = Buffer.from(cookiesContent, 'base64').toString('utf-8');
        if (decoded.includes('\t') || decoded.startsWith('#')) {
          cookiesContent = decoded;
          console.log('[resolveStreamUrl] Decoded base64 YOUTUBE_COOKIES');
        }
      } catch (e) {
        console.warn('[resolveStreamUrl] base64 decode failed, using raw value');
      }
    }

    fs.writeFileSync(cookiesPath, cookiesContent, 'utf-8');
    cookiesArg = `--cookies "${cookiesPath}"`;
    console.log('[resolveStreamUrl] Using YOUTUBE_COOKIES from environment, length:', cookiesContent.length);
  } else {
    console.warn('[resolveStreamUrl] WARNING: No YOUTUBE_COOKIES set. Datacenter IPs will likely be blocked by YouTube.');
  }

  const strategies = [
    { client: 'tv_embedded',      fmt: 'b[height<=720]/b/best' },
    { client: 'android_embedded', fmt: 'b[height<=720]/b/best' },
    { client: 'tv_embedded',      fmt: 'b/best' },
    { client: 'android_embedded', fmt: 'b/best' },
    { client: 'tv',               fmt: 'b[height<=720]/b/best' },
    { client: 'android',          fmt: 'b[height<=720]/b/best' },
    { client: 'mweb',             fmt: 'b[height<=720]/b/best' },
    { client: 'web',              fmt: 'b[height<=720]/b/best' },
  ];

  const exes = ['yt-dlp', 'python3 -m yt_dlp', 'python -m yt_dlp'];
  const baseFlags = `--no-check-certificates --geo-bypass --no-playlist ${cookiesArg}`;

  for (const { client, fmt } of strategies) {
    for (const exe of exes) {
      try {
        const cmd = `${exe} --extractor-args "youtube:player_client=${client}" ${baseFlags} -f "${fmt}" --dump-json "${youtubeUrl}"`;
        console.log(`[resolveStreamUrl] Trying: ${exe} client=${client} fmt=${fmt}`);
        const raw = await runExec(cmd, { timeout: 20000 });

        const lines = raw.trim().split('\n');
        let info = null;
        for (const line of lines) {
          try { info = JSON.parse(line); break; } catch {}
        }
        if (!info) continue;

        let streamUrl = null;
        if (info.url) {
          streamUrl = info.url;
        } else if (info.formats && info.formats.length > 0) {
          const progressive = info.formats
            .filter(f => f.url && f.vcodec && f.vcodec !== 'none' && f.acodec && f.acodec !== 'none')
            .sort((a, b) => (b.height || 0) - (a.height || 0));
          if (progressive.length > 0) {
            streamUrl = progressive[0].url;
          } else {
            const anyVideo = info.formats.filter(f => f.url && f.vcodec !== 'none');
            if (anyVideo.length > 0) streamUrl = anyVideo[anyVideo.length - 1].url;
          }
        }

        if (streamUrl) {
          console.log(`[resolveStreamUrl] SUCCESS with client=${client}`);
          return {
            streamUrl,
            title: info.title || 'YouTube Video',
            duration: info.duration || 60,
            resolution: `${info.width || 1920}x${info.height || 1080}`,
            httpHeaders: info.http_headers || {}
          };
        }
      } catch (err) {
        console.warn(`[resolveStreamUrl] Failed (client=${client}, ${exe}):`, err.message?.slice(0, 200));
      }
    }
  }

  return null;
}

/**
 * Build FFmpeg -headers argument string from yt-dlp http_headers
 */
function buildFfmpegHeaderStr(httpHeaders = {}) {
  const defaults = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept': '*/*',
    'Accept-Language': 'en-US,en;q=0.9',
    'Origin': 'https://www.youtube.com',
    'Referer': 'https://www.youtube.com/'
  };
  const merged = { ...defaults, ...httpHeaders };
  return Object.entries(merged)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\r\n') + '\r\n';
}

// Main background processing function for a job
export async function processExtractionJob(jobId, tempBaseDir) {
  const job = jobManager.getJob(jobId);
  if (!job) return;

  try {
    const jobDir = path.join(tempBaseDir, jobId);
    const framesDir = path.join(jobDir, 'frames');
    const thumbnailsDir = path.join(jobDir, 'thumbnails');
    const zipFile = path.join(jobDir, 'reference_pack.zip');

    fs.mkdirSync(framesDir, { recursive: true });
    fs.mkdirSync(thumbnailsDir, { recursive: true });

    jobManager.updateJob(jobId, {
      paths: { jobDir, framesDir, thumbnailsDir, zipFile }
    });

    jobManager.updateJob(jobId, {
      status: 'downloading',
      step: 'Resolving video stream...',
      progress: 15
    });

    let streamInfo = null;
    const inputUrl = job.config.youtubeUrl ? job.config.youtubeUrl.trim() : '';

    const isDirectVideo = /\.(mp4|webm|mov|mkv|m3u8)(\?.*)?$/i.test(inputUrl) || !/youtube\.com|youtu\.be/i.test(inputUrl);

    if (isDirectVideo) {
      console.log('[videoProcessor] Direct video URL detected:', inputUrl);
      streamInfo = {
        streamUrl: inputUrl,
        title: 'Direct Video Stream',
        duration: 120,
        resolution: '1920x1080',
        httpHeaders: {}
      };
    } else {
      streamInfo = await resolveStreamUrl(inputUrl, jobDir);
    }

    if (!streamInfo) {
      throw new Error(
        'YouTube cloud access issue: YouTube blocks server IPs on cloud platforms like Render. ' +
        'Options: 1) Run FrameEx locally on your PC (npm start) where YouTube works 100% with no cookies needed! ' +
        '2) Paste a direct MP4/video URL. ' +
        '3) Use a residential proxy/tunnel.'
      );
    }

    const { streamUrl, title, duration, resolution, httpHeaders } = streamInfo;

    jobManager.updateJob(jobId, {
      status: 'processing',
      meta: { title, duration, resolution },
      step: 'Stream resolved! Extracting frames...',
      progress: 35
    });

    // Build remote stream input args array (direct array passing avoids shell escaping bugs)
    const headerStr = buildFfmpegHeaderStr(httpHeaders);
    const remoteInputArgs = [
      '-headers', headerStr,
      '-reconnect', '1',
      '-reconnect_streamed', '1',
      '-reconnect_delay_max', '5'
    ];

    const videoDuration = duration || 60;
    const startSec = parseTimestamp(job.config.startTime);
    let endSec = job.config.endTime ? parseTimestamp(job.config.endTime) : videoDuration;
    if (endSec <= startSec || endSec > videoDuration) endSec = videoDuration;
    const activeDuration = endSec - startSec;

    const ext = job.config.format === 'png' ? 'png' : (job.config.format === 'webp' ? 'webp' : 'jpg');

    let qualityArgsList = [];
    if (ext === 'jpg') {
      if (job.config.quality === 'maximum') qualityArgsList = ['-qscale:v', '1', '-q:v', '1', '-pix_fmt', 'yuvj420p'];
      else if (job.config.quality === 'high') qualityArgsList = ['-qscale:v', '2', '-q:v', '2', '-pix_fmt', 'yuvj420p'];
      else if (job.config.quality === 'medium') qualityArgsList = ['-qscale:v', '4', '-q:v', '4', '-pix_fmt', 'yuvj420p'];
      else qualityArgsList = ['-qscale:v', '8', '-q:v', '8', '-pix_fmt', 'yuvj420p'];
    } else if (ext === 'png') {
      qualityArgsList = ['-compression_level', '1', '-pred', 'mixed'];
    } else if (ext === 'webp') {
      if (job.config.quality === 'maximum') qualityArgsList = ['-c:v', 'libwebp', '-lossless', '1', '-quality', '100'];
      else if (job.config.quality === 'high') qualityArgsList = ['-c:v', 'libwebp', '-quality', '95'];
      else if (job.config.quality === 'medium') qualityArgsList = ['-c:v', 'libwebp', '-quality', '80'];
      else qualityArgsList = ['-c:v', 'libwebp', '-quality', '60'];
    }

    let scaleFilter = '';
    if (job.config.resizeWidth && job.config.resizeWidth !== 'original') {
      const w = parseInt(job.config.resizeWidth, 10);
      if (!isNaN(w) && w > 0) scaleFilter = `scale=${w}:-2:flags=lanczos`;
    }

    let framesMeta = [];

    // Step 4: Extract frames
    if (job.config.extractionMethod === 'scene') {
      jobManager.updateJob(jobId, {
        step: 'Scanning for scene changes...',
        progress: 40
      });

      const threshold = Number(job.config.sceneThreshold) || 0.3;
      const vf = scaleFilter
        ? `${scaleFilter},select=gt(scene\\,${threshold}),setpts=N/FRAME_RATE/TB`
        : `select=gt(scene\\,${threshold}),setpts=N/FRAME_RATE/TB`;

      const framePattern = path.join(framesDir, `scene_%03d.${ext}`);

      const sceneArgs = [
        ...remoteInputArgs,
        ...(startSec > 0 ? ['-ss', String(startSec)] : []),
        '-i', streamUrl,
        ...(job.config.endTime ? ['-to', String(endSec - startSec)] : []),
        '-vf', vf,
        '-vsync', 'vfr',
        ...qualityArgsList,
        '-y', framePattern
      ];

      await runExecFile(ffmpegPath, sceneArgs, { timeout: 180000 });

      let extractedFiles = fs.readdirSync(framesDir).filter(f => f.endsWith(`.${ext}`)).sort();

      if (extractedFiles.length === 0) {
        const fallbackFilename = `scene_001.${ext}`;
        const fallbackPath = path.join(framesDir, fallbackFilename);
        const fallbackArgs = [
          ...remoteInputArgs,
          '-ss', String(startSec),
          '-i', streamUrl,
          '-vframes', '1',
          ...(scaleFilter ? ['-vf', scaleFilter] : []),
          ...qualityArgsList,
          '-y', fallbackPath
        ];
        await runExecFile(ffmpegPath, fallbackArgs, { timeout: 30000 });
        extractedFiles = [fallbackFilename];
      }

      if (extractedFiles.length > 200) extractedFiles = extractedFiles.slice(0, 200);

      let completedCount = 0;
      framesMeta = await mapConcurrent(extractedFiles, 8, async (origFilename, i) => {
        const frameNumStr = String(i + 1).padStart(3, '0');
        const finalFilename = `frame_${frameNumStr}_scene_cut.${ext}`;
        const origPath = path.join(framesDir, origFilename);
        const finalPath = path.join(framesDir, finalFilename);
        if (origPath !== finalPath) fs.renameSync(origPath, finalPath);

        const thumbFilename = `thumb_${frameNumStr}_scene.jpg`;
        const thumbPath = path.join(thumbnailsDir, thumbFilename);

        try {
          const thumbArgs = ext === 'webp'
            ? ['-c:v', 'webp', '-i', finalPath, '-vframes', '1', '-vf', 'scale=400:-2', '-q:v', '6', '-y', thumbPath]
            : ['-i', finalPath, '-vframes', '1', '-vf', 'scale=400:-2', '-q:v', '6', '-y', thumbPath];
          await runExecFile(ffmpegPath, thumbArgs, { timeout: 15000 });
        } catch(e) {
          console.warn(`[thumbnail] Fallback copy for frame ${frameNumStr}:`, e.message || e);
          try { fs.copyFileSync(finalPath, thumbPath); } catch(err) {}
        }

        completedCount++;
        jobManager.updateJob(jobId, {
          currentFrame: completedCount,
          totalFrames: extractedFiles.length,
          step: `Scene frame ${completedCount} / ${extractedFiles.length}`,
          progress: 40 + Math.floor((completedCount / extractedFiles.length) * 50)
        });

        return { index: i + 1, filename: finalFilename, thumbFilename, timestamp: `Scene ${i + 1}`, seconds: 0 };
      });

    } else {
      let timestamps = [];

      if (job.config.extractionMethod === 'count') {
        const targetCount = Math.min(Math.max(1, job.config.frameCount), 200);
        if (targetCount === 1) {
          timestamps.push(startSec);
        } else {
          const step = activeDuration / (targetCount - 1);
          for (let i = 0; i < targetCount; i++) timestamps.push(startSec + i * step);
        }
      } else {
        const intervalSec = Math.max(0.5, job.config.interval);
        for (let t = startSec; t < endSec; t += intervalSec) timestamps.push(t);
      }

      if (timestamps.length > 200) timestamps = timestamps.slice(0, 200);

      const totalToExtract = timestamps.length;
      jobManager.updateJob(jobId, {
        totalFrames: totalToExtract,
        step: `Extracting ${totalToExtract} frames in one pass...`,
        progress: 42
      });

      const selectFilter = scaleFilter
        ? `${scaleFilter},select=${timestamps.map(ts => `between(t\\,${(ts - 0.5).toFixed(3)}\\,${(ts + 0.5).toFixed(3)})`).join('+')},setpts=N/FRAME_RATE/TB`
        : `select=${timestamps.map(ts => `between(t\\,${(ts - 0.5).toFixed(3)}\\,${(ts + 0.5).toFixed(3)})`).join('+')},setpts=N/FRAME_RATE/TB`;

      const framePattern = path.join(framesDir, `raw_%04d.${ext}`);

      const singlePassArgs = [
        ...remoteInputArgs,
        ...(startSec > 0 ? ['-ss', String(startSec)] : []),
        '-i', streamUrl,
        '-t', String(activeDuration + 2),
        '-vf', selectFilter,
        '-vsync', 'vfr',
        ...qualityArgsList,
        '-y', framePattern
      ];

      jobManager.updateJob(jobId, { step: 'Streaming & extracting frames...', progress: 45 });
      await runExecFile(ffmpegPath, singlePassArgs, { timeout: 300000 });

      let rawFiles = fs.readdirSync(framesDir).filter(f => f.startsWith('raw_') && f.endsWith(`.${ext}`)).sort();

      if (rawFiles.length > totalToExtract) rawFiles = rawFiles.slice(0, totalToExtract);

      let completedCount = 0;
      framesMeta = await mapConcurrent(rawFiles, 8, async (rawFile, i) => {
        const ts = timestamps[i] ?? timestamps[timestamps.length - 1];
        const frameNumStr = String(i + 1).padStart(3, '0');
        const timeFormatted = formatTimestamp(ts);
        const timeSanitized = timeFormatted.replace(/:/g, '-');

        const frameFilename = `frame_${frameNumStr}_${timeSanitized}.${ext}`;
        const framePath = path.join(framesDir, frameFilename);
        const rawPath = path.join(framesDir, rawFile);
        const thumbFilename = `thumb_${frameNumStr}_${timeSanitized}.jpg`;
        const thumbPath = path.join(thumbnailsDir, thumbFilename);

        fs.renameSync(rawPath, framePath);

        try {
          const thumbArgs = ext === 'webp'
            ? ['-c:v', 'webp', '-i', framePath, '-vframes', '1', '-vf', 'scale=400:-2', '-q:v', '6', '-y', thumbPath]
            : ['-i', framePath, '-vframes', '1', '-vf', 'scale=400:-2', '-q:v', '6', '-y', thumbPath];
          await runExecFile(ffmpegPath, thumbArgs, { timeout: 15000 });
        } catch(e) {
          console.warn(`[thumbnail] Fallback copy for frame ${frameNumStr}:`, e.message || e);
          try { fs.copyFileSync(framePath, thumbPath); } catch(err) {}
        }

        completedCount++;
        jobManager.updateJob(jobId, {
          currentFrame: completedCount,
          step: `Processing frames: ${completedCount} / ${rawFiles.length}`,
          progress: 70 + Math.floor((completedCount / rawFiles.length) * 20)
        });

        return { index: i + 1, filename: frameFilename, thumbFilename, timestamp: timeFormatted, seconds: ts };
      });

      if (framesMeta.length === 0 && timestamps.length > 0) {
        const ts = timestamps[0];
        const frameFilename = `frame_001_${formatTimestamp(ts).replace(/:/g, '-')}.${ext}`;
        const framePath = path.join(framesDir, frameFilename);
        const thumbFilename = `thumb_001.jpg`;
        const thumbPath = path.join(thumbnailsDir, thumbFilename);
        const fallbackArgs = [
          ...remoteInputArgs,
          '-ss', String(ts),
          '-i', streamUrl,
          '-vframes', '1',
          ...(scaleFilter ? ['-vf', scaleFilter] : []),
          ...qualityArgsList,
          '-y', framePath
        ];
        await runExecFile(ffmpegPath, fallbackArgs, { timeout: 30000 });

        try {
          const thumbArgs = ext === 'webp'
            ? ['-c:v', 'webp', '-i', framePath, '-vframes', '1', '-vf', 'scale=400:-2', '-q:v', '6', '-y', thumbPath]
            : ['-i', framePath, '-vframes', '1', '-vf', 'scale=400:-2', '-q:v', '6', '-y', thumbPath];
          await runExecFile(ffmpegPath, thumbArgs, { timeout: 15000 });
        } catch(e) {
          try { fs.copyFileSync(framePath, thumbPath); } catch(err) {}
        }

        framesMeta = [{ index: 1, filename: frameFilename, thumbFilename, timestamp: formatTimestamp(ts), seconds: ts }];
      }

      jobManager.updateJob(jobId, { frames: framesMeta });
    }

    jobManager.updateJob(jobId, { status: 'packaging', step: 'Packing ZIP...', progress: 92 });

    await new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipFile);
      const archive = archiver('zip', { zlib: { level: 4 } });
      output.on('close', resolve);
      archive.on('error', reject);
      archive.pipe(output);

      framesMeta.forEach(f => {
        const fp = path.join(framesDir, f.filename);
        if (fs.existsSync(fp)) archive.file(fp, { name: f.filename });
      });

      archive.append(JSON.stringify({
        application: 'FrameEx - Reference Frame Extractor',
        sourceUrl: job.config.youtubeUrl,
        videoTitle: meta.title,
        videoResolution: meta.resolution,
        extractedAt: new Date().toISOString(),
        extractionMethod: job.config.extractionMethod,
        intervalSeconds: job.config.extractionMethod === 'interval' ? job.config.interval : null,
        targetFrameCount: job.config.extractionMethod === 'count' ? job.config.frameCount : null,
        totalFramesGenerated: framesMeta.length,
        imageFormat: job.config.format,
        imageQuality: job.config.quality,
        startTime: job.config.startTime || '00:00:00',
        endTime: job.config.endTime || formatTimestamp(videoDuration),
        resizeWidth: job.config.resizeWidth
      }, null, 2), { name: 'metadata.json' });

      archive.finalize();
    });

    jobManager.updateJob(jobId, {
      status: 'completed',
      step: 'Extraction Complete!',
      progress: 100,
      downloadUrl: `/api/jobs/${jobId}/download`
    });


    console.log(`[videoProcessor] Job ${jobId} completed successfully! Extracted ${framesMeta.length} frames.`);

  } catch (err) {
    console.error(`[videoProcessor] Job ${jobId} failed:`, err);
    jobManager.updateJob(jobId, {
      status: 'failed',
      error: err.message || 'Unknown processing error',
      step: 'Extraction encountered an error.'
    });
  }
}
