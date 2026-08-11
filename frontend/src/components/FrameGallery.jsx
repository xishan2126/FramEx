import React, { useState } from 'react';
import { Download, Film, Eye, Search, Sparkles, FileArchive, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function FrameGallery({ job, onOpenLightbox, onReset }) {
  const [searchTerm, setSearchTerm] = useState('');

  if (!job) return null;

  const frames = job.frames || [];
  const frameCount = frames.length;

  const filteredFrames = frames.filter(f => 
    `frame ${f.index}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.timestamp.includes(searchTerm)
  );

  const handleDownloadZip = () => {
    // Trigger festive confetti on zip download!
    confetti({
      particleCount: 70,
      spread: 60,
      origin: { y: 0.7 }
    });

    // Navigate to download endpoint
    window.location.href = job.downloadUrl;
  };

  return (
    <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
      
      {/* Top Banner & Main Actions */}
      <div 
        className="glass-card" 
        style={{ 
          padding: '1.75rem 2rem', 
          marginBottom: '2rem', 
          display: 'flex', 
          alignItems: 'center', 
          justify: 'space-between',
          flexWrap: 'wrap',
          gap: '1.5rem'
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.4rem' }}>
            <span className="badge-tag" style={{ background: 'rgba(16, 185, 129, 0.15)', color: 'var(--accent-emerald)', borderColor: 'rgba(16, 185, 129, 0.3)' }}>
              EXTRACTION COMPLETE
            </span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>
              Format: <strong>{(job.config?.format || 'jpg').toUpperCase()}</strong> • Quality: <strong>{(job.config?.quality || 'high').toUpperCase()}</strong>
            </span>
          </div>

          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)' }}>
            {frameCount} Reference Frames Extracted
          </h2>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-dim)' }}>
            {job.meta?.title ? `Source: ${job.meta.title}` : 'Your high-resolution reference frame pack is ready.'}
          </p>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="btn btn-secondary" onClick={onReset} style={{ padding: '0.8rem 1.25rem' }}>
            <RefreshCw size={18} />
            <span>New Video</span>
          </button>

          <button 
            className="btn btn-accent" 
            onClick={handleDownloadZip} 
            style={{ padding: '0.8rem 1.75rem', fontSize: '1.05rem', fontWeight: 700 }}
          >
            <FileArchive size={20} />
            <span>Download ZIP Pack</span>
          </button>
        </div>
      </div>

      {/* Gallery Filter Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
        <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-dim)' }}>
          Showing {filteredFrames.length} of {frameCount} frames
        </div>

        <div style={{ position: 'relative', width: '240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.8rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="text-input"
            placeholder="Search frame or time..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ paddingLeft: '2.4rem', paddingTop: '0.45rem', paddingBottom: '0.45rem', fontSize: '0.85rem' }}
          />
        </div>
      </div>

      {/* Frame Grid */}
      <div className="gallery-grid">
        {filteredFrames.map((frame, idx) => (
          <div 
            key={frame.filename} 
            className="frame-card"
            onClick={() => onOpenLightbox(idx)}
          >
            <div className="frame-thumb-wrapper">
              <img 
                src={frame.thumbUrl} 
                alt={`Frame ${frame.index} - ${frame.timestamp}`} 
                className="frame-thumb"
                loading="lazy"
              />
              <div 
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(0,0,0,0.3)',
                  opacity: 0,
                  transition: 'opacity 0.2s ease',
                  display: 'flex',
                  alignItems: 'center',
                  justify: 'center',
                  color: '#FFF'
                }}
                className="hover-overlay"
              >
                <Eye size={24} />
              </div>
            </div>

            <div className="frame-info">
              <span className="frame-number">Frame {String(frame.index).padStart(3, '0')}</span>
              <span className="frame-time">{frame.timestamp}</span>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
