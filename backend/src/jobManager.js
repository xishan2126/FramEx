import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';

class JobManager {
  constructor() {
    this.jobs = new Map();
    // Periodically clean up expired jobs (every 10 minutes)
    setInterval(() => this.cleanupExpiredJobs(), 10 * 60 * 1000);
  }

  createJob(config) {
    const jobId = uuidv4();
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + 60 * 60 * 1000); // 1 hour expiration

    const job = {
      id: jobId,
      status: 'queued', // queued | downloading | processing | packaging | completed | failed
      step: 'Queued for processing...',
      progress: 0,
      currentFrame: 0,
      totalFrames: 0,
      frames: [], // array of { filename, timestamp, thumbnailPath, fullPath }
      downloadUrl: null,
      error: null,
      config: {
        youtubeUrl: config.youtubeUrl,
        extractionMethod: config.extractionMethod || 'interval', // 'interval' | 'count'
        interval: Number(config.interval) || 2,
        frameCount: Number(config.frameCount) || 50,
        startTime: config.startTime || '00:00:00',
        endTime: config.endTime || '',
        format: config.format || 'jpg', // 'jpg' | 'png' | 'webp'
        quality: config.quality || 'high', // 'low' | 'medium' | 'high' | 'maximum'
        resizeWidth: config.resizeWidth || 'original', // 'original' | '1920' | '1280' | '1024' | '720'
        skipSimilar: Boolean(config.skipSimilar),
        sceneThreshold: Number(config.sceneThreshold) || 0.3
      },
      meta: {
        title: '',
        duration: 0,
        resolution: ''
      },
      paths: {
        jobDir: '',
        videoFile: '',
        framesDir: '',
        thumbnailsDir: '',
        zipFile: ''
      },
      createdAt,
      expiresAt
    };

    this.jobs.set(jobId, job);
    return job;
  }

  getJob(jobId) {
    return this.jobs.get(jobId) || null;
  }

  updateJob(jobId, updates) {
    const job = this.jobs.get(jobId);
    if (!job) return null;

    Object.assign(job, updates);
    this.jobs.set(jobId, job);
    return job;
  }

  failJob(jobId, errorMessage) {
    const job = this.jobs.get(jobId);
    if (!job) return null;

    job.status = 'failed';
    job.step = 'Processing failed';
    job.error = errorMessage;
    this.jobs.set(jobId, job);
    return job;
  }

  cleanupExpiredJobs() {
    const now = new Date();
    for (const [jobId, job] of this.jobs.entries()) {
      if (now > job.expiresAt) {
        // Clean directory if exists
        if (job.paths && job.paths.jobDir && fs.existsSync(job.paths.jobDir)) {
          try {
            fs.rmSync(job.paths.jobDir, { recursive: true, force: true });
          } catch (err) {
            console.error(`Failed to clean dir for job ${jobId}:`, err);
          }
        }
        this.jobs.delete(jobId);
      }
    }
  }
}

export const jobManager = new JobManager();
