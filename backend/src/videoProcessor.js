import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import ffmpegPath from 'ffmpeg-static';
import archiver from 'archiver';
import { jobManager } from './jobManager.js';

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
    exec(cmdString, { maxBuffer: 20 * 1024 * 1024, ...options }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr || stdout || error.message));
      else resolve(stdout);
    });
  });
}

// Fetch direct YouTube video stream URL and metadata in ~1 second without downloading full MP4 file
async function getDirectStreamAndMetadata(url, jobDir) {
  const cookiesPath = path.join(jobDir, 'cookies.txt');
  let cookiesArg = '';
  if (process.env.YOUTUBE_COOKIES) {
    fs.writeFileSync(cookiesPath, process.env.YOUTUBE_COOKIES, 'utf-8');
    cookiesArg = `--cookies "${cookiesPath}"`;
  } else if (fs.existsSync(path.join(process.cwd(), 'cookies.txt'))) {
    cookiesArg = `--cookies "${path.join(process.cwd(), 'cookies.txt')}"`;
  }

  const clientStrategies = [
    '--extractor-args "youtube:player_client=tv_embedded"',
    '--extractor-args "youtube:player_client=android_embedded"',
    '--extractor-args "youtube:player_client=tv,mweb"'
  ];

  const commonFlags = `--no-check-certificates --geo-bypass --add-header "Accept-Language: en-US,en;q=0.9" ${cookiesArg}`;
  const executables = ['yt-dlp', 'python3 -m yt_dlp', 'python -m yt_dlp'];

  for (const clientArg of clientStrategies) {
    for (const exe of executables) {
      try {
        const cmd = `${exe} ${clientArg} ${commonFlags} -f "b[height<=1080]/best[height<=1080]/b/best" --dump-json --no-playlist "${url}"`;
        const jsonRaw = await runExec(cmd, { timeout: 15000 });
        const json = JSON.parse(jsonRaw);
        
        // Find best stream URL
        let streamUrl = json.url;
        if (!streamUrl && json.formats && json.formats.length > 0) {
          const mp4s = json.formats.filter(f => f.url && (f.ext === 'mp4' || f.vcodec !== 'none'));
          const best = mp4s[mp4s.length - 1] || json.formats[json.formats.length - 1];
          streamUrl = best ? best.url : null;
        }

        if (streamUrl) {
          return {
            streamUrl,
            title: json.title || 'YouTube Video',
            duration: json.duration || 60,
            resolution: `${json.width || 1920}x${json.height || 1080}`
          };
        }
      } catch (e) {
        console.warn(`Direct stream resolve attempt failed (${clientArg}):`, e.message || e);
      }
    }
  }

  return null;
}

// Download YouTube video and metadata in a single fast pass using yt-dlp
async function downloadVideoAndMetadata(url, jobDir, targetFile, jobId) {
  const ffmpegDir = path.dirname(ffmpegPath);
  
  // Check for YOUTUBE_COOKIES environment variable or local cookies.txt
  let cookiesArg = '';
  const cookiesPath = path.join(jobDir, 'cookies.txt');
  if (process.env.YOUTUBE_COOKIES) {
    fs.writeFileSync(cookiesPath, process.env.YOUTUBE_COOKIES, 'utf-8');
    cookiesArg = `--cookies "${cookiesPath}"`;
  } else if (fs.existsSync(path.join(process.cwd(), 'cookies.txt'))) {
    cookiesArg = `--cookies "${path.join(process.cwd(), 'cookies.txt')}"`;
  }

  // Fast extractor client strategies prioritizing tv_embedded and android_embedded
  const clientStrategies = [
    '--extractor-args "youtube:player_client=tv_embedded"',
    '--extractor-args "youtube:player_client=android_embedded"',
    '--extractor-args "youtube:player_client=tv,mweb"'
  ];

  // Fast single-pass format specifications (max 1080p to prevent massive multi-GB downloads)
  const formatSpecs = [
    'b[height<=1080]/best[height<=1080]/b/best',
    'bestvideo[height<=1080]+bestaudio/best'
  ];

  const userAgent = '--user-agent "Mozilla/5.0 (iPhone; CPU iPhone OS 17_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1"';
  const commonFlags = `--no-check-certificates --geo-bypass --add-header "Accept-Language: en-US,en;q=0.9" ${cookiesArg}`;

  const executables = ['yt-dlp', 'python3 -m yt_dlp', 'python -m yt_dlp'];

  let lastError = null;
  let success = false;

  // Periodically increment progress bar from 15% to 35% so user sees active downloading movement
  let downloadProgress = 15;
  const progressTimer = setInterval(() => {
    if (downloadProgress < 35) {
      downloadProgress += 3;
      jobManager.updateJob(jobId, {
        step: `Downloading video stream (${downloadProgress}%)...`,
        progress: downloadProgress
      });
    }
  }, 1500);

  try {
    for (const clientArg of clientStrategies) {
      if (success) break;
      for (const fmt of formatSpecs) {
        if (success) break;
        for (const exe of executables) {
          const cmdLine = `${exe} -N 4 --ffmpeg-location "${ffmpegDir}" ${clientArg} ${userAgent} ${commonFlags} -f "${fmt}" --merge-output-format mp4 --write-info-json -o "${targetFile}" --no-playlist --no-warnings "${url}"`;
          try {
            console.log(`Attempting download with ${exe} using ${clientArg}`);
            await runExec(cmdLine, { timeout: 90000 });
            if (fs.existsSync(targetFile)) {
              success = true;
              break;
            }
          } catch (err) {
            lastError = err;
            console.warn(`Attempt failed (${clientArg}, ${fmt}):`, err.message || err);
          }
        }
      }
    }
  } finally {
    clearInterval(progressTimer);
  }

  // Fallback: search jobDir if targetFile was given a slightly different name
  if (!fs.existsSync(targetFile)) {
    try {
      const files = fs.readdirSync(jobDir);
      const videoCandidate = files.find(f => !f.endsWith('.zip') && !f.endsWith('.json') && fs.statSync(path.join(jobDir, f)).isFile());
      if (videoCandidate) {
        const actualPath = path.join(jobDir, videoCandidate);
        fs.renameSync(actualPath, targetFile);
        success = true;
      }
    } catch (e) {}
  }

  // Clean up temporary cookies file if created
  if (fs.existsSync(cookiesPath)) {
    try { fs.unlinkSync(cookiesPath); } catch (e) {}
  }

  if (!fs.existsSync(targetFile)) {
    const detailMsg = lastError ? (lastError.message || String(lastError)) : '';
    console.error(`Final download failure: ${detailMsg}`);
    throw new Error(`Could not download video. YouTube requested bot verification for this video. ${detailMsg ? `(Details: ${detailMsg.slice(0, 180)})` : ''}`);
  }

  // Extract metadata directly from the generated .info.json file
  let meta = { title: 'YouTube Video', duration: 60, resolution: '1920x1080' };
  try {
    const jsonFiles = fs.readdirSync(jobDir).filter(f => f.endsWith('.json'));
    if (jsonFiles.length > 0) {
      const raw = fs.readFileSync(path.join(jsonFiles[0]), 'utf-8');
      const json = JSON.parse(raw);
      meta = {
        title: json.title || 'YouTube Video',
        duration: json.duration || 60,
        resolution: `${json.width || 1920}x${json.height || 1080}`
      };
    }
  } catch (e) {}

  return meta;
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

// Main background processing function for a job
export async function processExtractionJob(jobId, tempBaseDir) {
  const job = jobManager.getJob(jobId);
  if (!job) return;

  try {
    // Step 1: Prepare directories
    const jobDir = path.join(tempBaseDir, jobId);
    const framesDir = path.join(jobDir, 'frames');
    const thumbnailsDir = path.join(jobDir, 'thumbnails');
    const videoFile = path.join(jobDir, 'video.mp4');
    const zipFile = path.join(jobDir, 'reference_pack.zip');

    fs.mkdirSync(framesDir, { recursive: true });
    fs.mkdirSync(thumbnailsDir, { recursive: true });

    jobManager.updateJob(jobId, {
      paths: { jobDir, videoFile, framesDir, thumbnailsDir, zipFile }
    });

    // Step 2: Acquire Video Metadata and Direct Stream URL (Instant Snapshot Pass)
    jobManager.updateJob(jobId, {
      status: 'downloading',
      step: 'Fetching instant stream snapshots...',
      progress: 20
    });

    let inputSource = videoFile;
    let meta = null;

    // Fast Pass: Attempt Instant Stream Snapshot Resolution (0s full download time!)
    const directInfo = await getDirectStreamAndMetadata(job.config.youtubeUrl, jobDir);
    if (directInfo && directInfo.streamUrl) {
      console.log('Instant Direct Stream Resolution Succeeded! Extracting snapshots directly from remote stream.');
      inputSource = directInfo.streamUrl;
      meta = { title: directInfo.title, duration: directInfo.duration, resolution: directInfo.resolution };
    } else {
      console.log('Direct stream resolution unavailable, falling back to fast video stream download...');
      meta = await downloadVideoAndMetadata(job.config.youtubeUrl, jobDir, videoFile, jobId);
      inputSource = videoFile;
    }

    
    // Check max duration (30 mins cap = 1800s)
    if (meta.duration > 1800 && !job.config.endTime) {
      throw new Error('Video exceeds 30 minute maximum limit. Please specify an end time in Advanced Options to extract a segment.');
    }

    jobManager.updateJob(jobId, {
      meta: { title: meta.title, duration: meta.duration, resolution: meta.resolution },
      progress: 40
    });

    // Step 4 & 5: Perform Frame Extraction based on method
    const videoDuration = meta.duration || 60;
    const startSec = parseTimestamp(job.config.startTime);
    let endSec = job.config.endTime ? parseTimestamp(job.config.endTime) : videoDuration;
    if (endSec <= startSec || endSec > videoDuration) endSec = videoDuration;
    const activeDuration = endSec - startSec;

    const ext = job.config.format === 'png' ? 'png' : (job.config.format === 'webp' ? 'webp' : 'jpg');
    
    // Determine FFmpeg pristine quality flags
    let qualityArgs = '';
    if (ext === 'jpg') {
      if (job.config.quality === 'maximum') qualityArgs = '-qscale:v 1 -q:v 1 -pix_fmt yuvj420p';
      else if (job.config.quality === 'high') qualityArgs = '-qscale:v 2 -q:v 2 -pix_fmt yuvj420p';
      else if (job.config.quality === 'medium') qualityArgs = '-qscale:v 4 -q:v 4 -pix_fmt yuvj420p';
      else qualityArgs = '-qscale:v 8 -q:v 8 -pix_fmt yuvj420p';
    } else if (ext === 'png') {
      qualityArgs = '-compression_level 1 -pred mixed';
    } else if (ext === 'webp') {
      if (job.config.quality === 'maximum') qualityArgs = '-lossless 1 -quality 100';
      else if (job.config.quality === 'high') qualityArgs = '-quality 95';
      else if (job.config.quality === 'medium') qualityArgs = '-quality 80';
      else qualityArgs = '-quality 60';
    }

    // Determine high-quality Lanczos scale filter
    let scaleFilterStr = '';
    if (job.config.resizeWidth && job.config.resizeWidth !== 'original') {
      const w = parseInt(job.config.resizeWidth, 10);
      if (!isNaN(w) && w > 0) {
        scaleFilterStr = `scale=${w}:-2:flags=lanczos,`;
      }
    }

    let framesMeta = [];

    if (job.config.extractionMethod === 'scene') {
      // Scene Change / Camera Angle Cut Auto-Detection
      jobManager.updateJob(jobId, {
        status: 'processing',
        step: 'Scanning video for camera cuts & scene changes...',
        progress: 45
      });

      const threshold = Number(job.config.sceneThreshold) || 0.3;
      const selectFilter = `${scaleFilterStr}select="gt(scene\\,${threshold})",setpts=N/FRAME_RATE/TB`;
      const framePattern = path.join(framesDir, `scene_%03d.${ext}`);

      const timeRangeArgs = job.config.endTime ? `-ss ${startSec} -to ${endSec}` : `-ss ${startSec}`;
      const ffmpegCmd = `"${ffmpegPath}" ${timeRangeArgs} -i "${inputSource}" -vf "${selectFilter}" -vsync vfr ${qualityArgs} -y "${framePattern}"`;

      await runExec(ffmpegCmd);

      // Read extracted frame files
      let extractedFiles = fs.readdirSync(framesDir)
        .filter(f => f.endsWith(`.${ext}`))
        .sort();

      // Fallback: If static video with no cuts detected, extract 1 frame at start
      if (extractedFiles.length === 0) {
        const fallbackFilename = `scene_001.${ext}`;
        const fallbackPath = path.join(framesDir, fallbackFilename);
        const scaleOpt = scaleFilterStr ? `-vf "${scaleFilterStr.slice(0, -1)}"` : '';
        await runExec(`"${ffmpegPath}" -ss ${startSec} -i "${inputSource}" -vframes 1 ${scaleOpt} ${qualityArgs} -y "${fallbackPath}"`);
        extractedFiles = [fallbackFilename];
      }


      // Cap at 500 frames max
      if (extractedFiles.length > 500) {
        for (let k = 500; k < extractedFiles.length; k++) {
          try { fs.unlinkSync(path.join(framesDir, extractedFiles[k])); } catch(e){}
        }
        extractedFiles = extractedFiles.slice(0, 500);
      }

      // Parallel thumbnail generation for scene frames (Concurrency: 8)
      let completedCount = 0;
      framesMeta = await mapConcurrent(extractedFiles, 8, async (origFilename, i) => {
        const frameNumStr = String(i + 1).padStart(3, '0');
        const finalFilename = `frame_${frameNumStr}_scene_cut.${ext}`;
        const origPath = path.join(framesDir, origFilename);
        const finalPath = path.join(framesDir, finalFilename);

        if (origPath !== finalPath) {
          fs.renameSync(origPath, finalPath);
        }

        const thumbFilename = `thumb_${frameNumStr}_scene.jpg`;
        const thumbPath = path.join(thumbnailsDir, thumbFilename);

        // Fast thumbnail generation
        await runExec(`"${ffmpegPath}" -i "${finalPath}" -vframes 1 -vf "scale=400:-2" -q:v 5 -y "${thumbPath}"`);

        completedCount++;
        const currentProgress = 45 + Math.floor((completedCount / extractedFiles.length) * 40);
        jobManager.updateJob(jobId, {
          currentFrame: completedCount,
          totalFrames: extractedFiles.length,
          step: `Extracted scene frame (${completedCount} / ${extractedFiles.length})`,
          progress: currentProgress
        });

        return {
          index: i + 1,
          filename: finalFilename,
          thumbFilename: thumbFilename,
          timestamp: `Scene ${i + 1}`,
          seconds: 0
        };
      });

    } else {
      // Calculate Timestamps for Interval / Count (Instantaneous 0ms)
      let timestamps = [];

      if (job.config.extractionMethod === 'count') {
        const targetCount = Math.min(Math.max(1, job.config.frameCount), 500);
        if (targetCount === 1) {
          timestamps.push(startSec);
        } else {
          const step = activeDuration / (targetCount - 1);
          for (let i = 0; i < targetCount; i++) {
            timestamps.push(startSec + i * step);
          }
        }
      } else {
        // Default: interval
        const intervalSec = Math.max(0.1, job.config.interval);
        for (let t = startSec; t < endSec; t += intervalSec) {
          timestamps.push(t);
        }
      }

      if (timestamps.length > 500) {
        timestamps = timestamps.slice(0, 500);
      }

      const totalToExtract = timestamps.length;
      jobManager.updateJob(jobId, {
        totalFrames: totalToExtract,
        step: `Extracting 0 / ${totalToExtract} frames in parallel...`,
        progress: 45
      });

      const scaleOpt = scaleFilterStr ? `-vf "${scaleFilterStr.slice(0, -1)}"` : '';

      // High-speed parallel worker pool (8 concurrent FFmpeg workers)
      let completedCount = 0;
      framesMeta = await mapConcurrent(timestamps, 8, async (ts, i) => {
        const frameNumStr = String(i + 1).padStart(3, '0');
        const timeFormatted = formatTimestamp(ts);
        const timeSanitized = timeFormatted.replace(/:/g, '-');
        
        const frameFilename = `frame_${frameNumStr}_${timeSanitized}.${ext}`;
        const framePath = path.join(framesDir, frameFilename);
        const thumbFilename = `thumb_${frameNumStr}_${timeSanitized}.jpg`;
        const thumbPath = path.join(thumbnailsDir, thumbFilename);

        // Run full frame extraction and thumbnail extraction concurrently directly from inputSource stream
        await Promise.all([
          runExec(`"${ffmpegPath}" -ss ${ts} -i "${inputSource}" -vframes 1 ${scaleOpt} ${qualityArgs} -y "${framePath}"`),
          runExec(`"${ffmpegPath}" -ss ${ts} -i "${inputSource}" -vframes 1 -vf "scale=400:-2" -q:v 5 -y "${thumbPath}"`)
        ]);


        completedCount++;
        const currentProgress = 45 + Math.floor((completedCount / totalToExtract) * 40);
        jobManager.updateJob(jobId, {
          currentFrame: completedCount,
          step: `Extracting frames (${completedCount} / ${totalToExtract})`,
          progress: currentProgress
        });

        return {
          index: i + 1,
          filename: frameFilename,
          thumbFilename: thumbFilename,
          timestamp: timeFormatted,
          seconds: ts
        };
      });

      // Update final frames array in job state
      jobManager.updateJob(jobId, { frames: framesMeta });
    }

    // Step 6: Generate Metadata & Packaging ZIP
    jobManager.updateJob(jobId, {
      status: 'packaging',
      step: 'Creating ZIP reference pack...',
      progress: 90
    });

    const metadataContent = {
      app: 'Frame Extractor',
      url: job.config.youtubeUrl,
      videoTitle: meta.title,
      extractedAt: new Date().toISOString(),
      extractionMethod: job.config.extractionMethod,
      intervalSeconds: job.config.interval,
      frameCount: framesMeta.length,
      format: job.config.format,
      quality: job.config.quality,
      timeRange: {
        start: formatTimestamp(startSec),
        end: formatTimestamp(endSec)
      }
    };

    // Create ZIP archive
    await new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipFile);
      const archive = archiver('zip', { zlib: { level: 6 } });

      output.on('close', resolve);
      archive.on('error', reject);

      archive.pipe(output);

      // Add all frames
      framesMeta.forEach(f => {
        const filePath = path.join(framesDir, f.filename);
        if (fs.existsSync(filePath)) {
          archive.file(filePath, { name: f.filename });
        }
      });

      // Add metadata.json inside ZIP
      archive.append(JSON.stringify(metadataContent, null, 2), { name: 'metadata.json' });

      archive.finalize();
    });

    // Step 7: Clean up source mp4 video to save disk space
    if (fs.existsSync(videoFile)) {
      try { fs.unlinkSync(videoFile); } catch (e) {}
    }

    // Step 8: Mark Job as Completed
    jobManager.updateJob(jobId, {
      status: 'completed',
      step: 'Extraction Complete!',
      progress: 100,
      downloadUrl: `/api/jobs/${jobId}/download`
    });

  } catch (err) {
    console.error(`Job ${jobId} failed:`, err);
    jobManager.failJob(jobId, err.message || 'An error occurred during video processing.');
  }
}
