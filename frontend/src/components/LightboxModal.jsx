import React, { useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Download, Clock } from 'lucide-react';

export default function LightboxModal({ frames, currentIndex, onClose, onNavigate }) {
  if (currentIndex === null || !frames || !frames[currentIndex]) return null;

  const currentFrame = frames[currentIndex];
  const total = frames.length;

  // Keyboard Navigation Listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onNavigate((currentIndex - 1 + total) % total);
      else if (e.key === 'ArrowRight') onNavigate((currentIndex + 1) % total);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, total, onClose, onNavigate]);

  const handleDownloadSingle = () => {
    const link = document.createElement('a');
    link.href = currentFrame.fullUrl;
    link.download = currentFrame.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="lightbox-overlay" onClick={onClose}>
      
      {/* Header Bar */}
      <div className="lightbox-header" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Frame {String(currentFrame.index).padStart(3, '0')} / {total}
          </span>
          <span className="mono" style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)', background: 'rgba(56, 189, 248, 0.1)', padding: '0.2rem 0.5rem', borderRadius: '4px' }}>
            <Clock size={12} style={{ display: 'inline', marginRight: '4px' }} />
            {currentFrame.timestamp}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button 
            className="btn btn-secondary" 
            onClick={handleDownloadSingle}
            style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem' }}
          >
            <Download size={16} />
            <span>Download Frame</span>
          </button>

          <button 
            onClick={onClose} 
            style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer', padding: '0.4rem' }}
          >
            <X size={24} />
          </button>
        </div>
      </div>

      {/* Main Image Area */}
      <div className="lightbox-content" onClick={(e) => e.stopPropagation()}>
        <button 
          className="lightbox-nav-btn lightbox-nav-prev" 
          onClick={() => onNavigate((currentIndex - 1 + total) % total)}
          title="Previous Frame (Left Arrow)"
        >
          <ChevronLeft size={28} />
        </button>

        <img 
          src={currentFrame.fullUrl} 
          alt={`Frame ${currentFrame.index}`} 
          className="lightbox-img" 
        />

        <button 
          className="lightbox-nav-btn lightbox-nav-next" 
          onClick={() => onNavigate((currentIndex + 1) % total)}
          title="Next Frame (Right Arrow)"
        >
          <ChevronRight size={28} />
        </button>
      </div>

      {/* Footer Navigation Bar */}
      <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-muted)' }} onClick={(e) => e.stopPropagation()}>
        Use <kbd style={{ background: 'var(--border-color)', padding: '0.1rem 0.4rem', borderRadius: '3px' }}>←</kbd> and <kbd style={{ background: 'var(--border-color)', padding: '0.1rem 0.4rem', borderRadius: '3px' }}>→</kbd> keys to navigate between frames • <kbd style={{ background: 'var(--border-color)', padding: '0.1rem 0.4rem', borderRadius: '3px' }}>ESC</kbd> to close
      </div>

    </div>
  );
}
