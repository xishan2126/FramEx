import express from 'express';
import path from 'path';
import fs from 'fs';
import { jobManager } from './jobManager.js';
import { processExtractionJob } from './videoProcessor.js';

export function createRoutes(tempBaseDir) {
  const router = express.Router();

  // Validate YouTube URL or Direct Video URL regex
  const YOUTUBE_REGEX = /^(https?:\/\/)?(www\.|m\.)?(youtube\.com\/(watch\?.*v=|shorts\/|embed\/)|youtu\.be\/)[a-zA-Z0-9_-]{11}/;
  const DIRECT_VIDEO_REGEX = /^https?:\/\/.+/i;

  // POST /api/validate-url
  router.post('/validate-url', async (req, res) => {
    const { youtubeUrl } = req.body;
    const urlStr = (youtubeUrl || '').trim();
    if (!urlStr || (!YOUTUBE_REGEX.test(urlStr) && !DIRECT_VIDEO_REGEX.test(urlStr))) {
      return res.status(400).json({ valid: false, error: "Please enter a valid YouTube or direct video URL." });
    }

    return res.json({ valid: true, message: 'Valid Video URL' });
  });

  // POST /api/extract
  router.post('/extract', (req, res) => {
    const { youtubeUrl } = req.body;
    const urlStr = (youtubeUrl || '').trim();

    if (!urlStr || (!YOUTUBE_REGEX.test(urlStr) && !DIRECT_VIDEO_REGEX.test(urlStr))) {
      return res.status(400).json({ error: "Please enter a valid video URL." });
    }


    // Create job
    const job = jobManager.createJob(req.body);

    // Trigger async processing worker
    processExtractionJob(job.id, tempBaseDir).catch(err => {
      console.error(`Error processing job ${job.id}:`, err);
    });

    return res.status(202).json({
      jobId: job.id,
      status: job.status,
      message: 'Extraction job created successfully'
    });
  });

  // GET /api/jobs/:jobId
  router.get('/jobs/:jobId', (req, res) => {
    const job = jobManager.getJob(req.params.jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found or expired.' });
    }

    return res.json({
      id: job.id,
      status: job.status,
      step: job.step,
      progress: job.progress,
      currentFrame: job.currentFrame,
      totalFrames: job.totalFrames,
      meta: job.meta,
      frames: job.frames.map(f => ({
        ...f,
        thumbUrl: `/api/jobs/${job.id}/frames/${f.thumbFilename}`,
        fullUrl: `/api/jobs/${job.id}/frames/${f.filename}`
      })),
      downloadUrl: job.downloadUrl,
      error: job.error,
      config: job.config
    });
  });

  // GET /api/jobs/:jobId/download
  router.get('/jobs/:jobId/download', (req, res) => {
    const job = jobManager.getJob(req.params.jobId);
    if (!job || !job.paths.zipFile || !fs.existsSync(job.paths.zipFile)) {
      return res.status(404).json({ error: 'Download file not found or expired.' });
    }

    const zipFilename = `frame-extractor-${job.id.slice(0, 8)}.zip`;
    res.download(job.paths.zipFile, zipFilename);
  });

  // GET /api/jobs/:jobId/frames/:filename
  router.get('/jobs/:jobId/frames/:filename', (req, res) => {
    const job = jobManager.getJob(req.params.jobId);
    if (!job) return res.status(404).send('Not found');

    const filename = req.params.filename;
    let targetPath = '';

    if (filename.startsWith('thumb_')) {
      targetPath = path.join(job.paths.thumbnailsDir, filename);
    } else {
      targetPath = path.join(job.paths.framesDir, filename);
    }

    if (!fs.existsSync(targetPath)) {
      return res.status(404).send('Frame not found');
    }

    res.sendFile(targetPath);
  });

  return router;
}
