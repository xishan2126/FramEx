import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar.jsx';
import HeroLanding from './components/HeroLanding.jsx';
import ExtractionForm from './components/ExtractionForm.jsx';
import ProcessingView from './components/ProcessingView.jsx';
import FrameGallery from './components/FrameGallery.jsx';
import LightboxModal from './components/LightboxModal.jsx';
import { AlertTriangle, RefreshCw } from 'lucide-react';

import { getApiUrl } from './config.js';

export default function App() {
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [viewState, setViewState] = useState('landing'); // 'landing' | 'configuring' | 'processing' | 'completed' | 'error'
  
  const [config, setConfig] = useState({
    youtubeUrl: '',
    extractionMethod: 'interval', // 'interval' | 'count'
    interval: 2,
    frameCount: 50,
    startTime: '00:00:00',
    endTime: '',
    format: 'jpg',
    quality: 'high',
    resizeWidth: 'original',
    skipSimilar: false
  });

  const [activeJobId, setActiveJobId] = useState(null);
  const [jobData, setJobData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const pollIntervalRef = useRef(null);

  // Clear polling on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  // Handle URL submit from Hero Landing
  const handleUrlSubmit = async () => {
    setUrlError('');
    setIsLoading(true);

    try {
      const res = await fetch(getApiUrl('/api/validate-url'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ youtubeUrl: url })
      });

      const data = await res.json();
      if (!res.ok || !data.valid) {
        setUrlError(data.error || 'That does not look like a valid YouTube URL.');
        setIsLoading(false);
        return;
      }

      setConfig(prev => ({ ...prev, youtubeUrl: url.trim() }));
      setViewState('configuring');
    } catch (err) {
      setUrlError('Network error while validating URL. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Start Extraction Job
  const handleStartExtraction = async () => {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch(getApiUrl('/api/extract'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, youtubeUrl: url })
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || 'Failed to initialize extraction job.');
        setViewState('error');
        setIsLoading(false);
        return;
      }

      setActiveJobId(data.jobId);
      setViewState('processing');
      startPollingJob(data.jobId);
    } catch (err) {
      setErrorMessage('Network error initiating extraction. Please verify server connection.');
      setViewState('error');
    } finally {
      setIsLoading(false);
    }
  };

  // Poll Job Status
  const startPollingJob = (jobId) => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);

    pollIntervalRef.current = setInterval(async () => {
      try {
        const res = await fetch(getApiUrl(`/api/jobs/${jobId}`));
        if (!res.ok) return;

        const rawJob = await res.json();
        
        // Ensure image and download URLs resolve with API host if needed
        const job = {
          ...rawJob,
          downloadUrl: getApiUrl(rawJob.downloadUrl),
          frames: (rawJob.frames || []).map(f => ({
            ...f,
            thumbUrl: getApiUrl(f.thumbUrl),
            fullUrl: getApiUrl(f.fullUrl)
          }))
        };

        setJobData(job);

        if (job.status === 'completed') {
          clearInterval(pollIntervalRef.current);
          setViewState('completed');
        } else if (job.status === 'failed') {
          clearInterval(pollIntervalRef.current);
          setErrorMessage(job.error || 'Extraction failed. Please try another video or reduce range.');
          setViewState('error');
        }
      } catch (err) {
        console.error('Error polling job status:', err);
      }
    }, 1000);
  };

  // Reset Application State
  const handleReset = () => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    setActiveJobId(null);
    setJobData(null);
    setViewState('landing');
    setUrl('');
    setUrlError('');
    setErrorMessage('');
    setLightboxIndex(null);
  };

  return (
    <>
      <Navbar onReset={handleReset} />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {viewState === 'landing' && (
          <HeroLanding
            url={url}
            setUrl={setUrl}
            onSubmit={handleUrlSubmit}
            isLoading={isLoading}
            urlError={urlError}
            setUrlError={setUrlError}
          />
        )}

        {viewState === 'configuring' && (
          <ExtractionForm
            config={config}
            setConfig={setConfig}
            onSubmit={handleStartExtraction}
            onBack={() => setViewState('landing')}
            isLoading={isLoading}
          />
        )}

        {viewState === 'processing' && (
          <ProcessingView
            job={jobData}
            onCancel={handleReset}
          />
        )}

        {viewState === 'completed' && (
          <FrameGallery
            job={jobData}
            onOpenLightbox={(idx) => setLightboxIndex(idx)}
            onReset={handleReset}
          />
        )}

        {viewState === 'error' && (
          <div className="container" style={{ maxWidth: '600px', padding: '4rem 1.5rem', textAlign: 'center' }}>
            <div className="glass-card" style={{ padding: '2.5rem 2rem' }}>
              <div 
                style={{ 
                  width: '56px', 
                  height: '56px', 
                  margin: '0 auto 1.25rem', 
                  borderRadius: '50%', 
                  background: 'rgba(244, 63, 94, 0.1)', 
                  border: '1px solid rgba(244, 63, 94, 0.3)', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justify: 'center',
                  color: 'var(--accent-rose)'
                }}
              >
                <AlertTriangle size={28} />
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                Extraction Encountered an Issue
              </h2>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-dim)', marginBottom: '2rem', lineHeight: 1.6 }}>
                {errorMessage}
              </p>
              <button className="btn btn-primary" onClick={() => setViewState('configuring')}>
                <RefreshCw size={18} />
                <span>Adjust Settings & Retry</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Lightbox Overlay */}
      {lightboxIndex !== null && jobData && jobData.frames && (
        <LightboxModal
          frames={jobData.frames}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={(newIdx) => setLightboxIndex(newIdx)}
        />
      )}
    </>
  );
}
