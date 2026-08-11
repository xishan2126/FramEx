import React, { useState } from 'react';
import { Youtube, ArrowRight, Box, Car, Sparkles, Cpu, Layers } from 'lucide-react';

export default function HeroLanding({ url, setUrl, onSubmit, isLoading, urlError, setUrlError }) {
  const sampleUrls = [
    { label: 'Car Walkaround 4K', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    { label: '3D Character Reel', url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw' }
  ];

  const handleInputChange = (e) => {
    setUrl(e.target.value);
    if (urlError) setUrlError('');
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!url || !url.trim()) {
      setUrlError('Please enter a YouTube URL.');
      return;
    }
    onSubmit();
  };

  return (
    <section style={{ padding: '3.5rem 0 2rem', textAlign: 'center' }}>
      <div className="container" style={{ maxWidth: '800px' }}>
        
        {/* Sub-badge */}
        <div 
          style={{ 
            display: 'inline-flex', 
            alignItems: 'center', 
            gap: '0.5rem', 
            padding: '0.4rem 1rem', 
            borderRadius: '999px', 
            background: 'rgba(99, 102, 241, 0.1)', 
            border: '1px solid rgba(99, 102, 241, 0.25)', 
            fontSize: '0.85rem', 
            color: 'var(--accent-cyan)', 
            marginBottom: '1.5rem' 
          }}
        >
          <Sparkles size={16} />
          <span>Professional Reference Utility for Artists & Designers</span>
        </div>

        {/* Main Headline */}
        <h1 
          style={{ 
            fontSize: 'clamp(2.2rem, 5vw, 3.4rem)', 
            fontWeight: 800, 
            lineHeight: 1.15, 
            marginBottom: '1rem',
            background: 'linear-gradient(180deg, #FFFFFF 0%, #CBD5E1 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}
        >
          Extract Reference Frames From Any Video
        </h1>

        {/* Supporting text */}
        <p 
          style={{ 
            fontSize: '1.1rem', 
            color: 'var(--text-dim)', 
            maxWidth: '650px', 
            margin: '0 auto 2.5rem',
            lineHeight: 1.6 
          }}
        >
          Turn a YouTube video into a clean set of high-quality reference images for modeling, design, research, and visual analysis.
        </p>

        {/* Primary Input Container */}
        <div className="glass-card" style={{ padding: '1.5rem', marginBottom: '2rem', textAlign: 'left' }}>
          <form onSubmit={handleFormSubmit}>
            <div className="input-group" style={{ marginBottom: '1.2rem' }}>
              <label className="input-label" htmlFor="yt-url-input">
                <span>YouTube Video URL</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Supports videos, Shorts & timestamps</span>
              </label>
              
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Youtube 
                  size={20} 
                  style={{ position: 'absolute', left: '1rem', color: 'var(--accent-rose)', pointerEvents: 'none' }} 
                />
                <input
                  id="yt-url-input"
                  type="url"
                  className="text-input"
                  placeholder="Paste YouTube URL (e.g. youtube.com/watch?v=... or youtu.be/...)"
                  value={url}
                  onChange={handleInputChange}
                  style={{ paddingLeft: '2.8rem', fontSize: '1rem' }}
                />
              </div>

              {urlError && (
                <div style={{ color: 'var(--accent-rose)', fontSize: '0.85rem', marginTop: '0.3rem' }}>
                  ⚠️ {urlError}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                💡 <em>Best for collecting multiple viewpoints & visual references from videos.</em>
              </div>

              <button 
                type="submit" 
                className="btn btn-primary" 
                disabled={isLoading || !url.trim()}
                style={{ width: '100%', maxWidth: '220px' }}
              >
                <span>Extract Frames</span>
                <ArrowRight size={18} />
              </button>
            </div>
          </form>
        </div>

        {/* Use Cases tags */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '0.75rem', color: 'var(--text-dim)', fontSize: '0.85rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>Collect visual references for:</span>
          <span className="badge-tag" style={{ background: 'var(--card-dark)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}>3D Modeling</span>
          <span className="badge-tag" style={{ background: 'var(--card-dark)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}>Car Walkarounds</span>
          <span className="badge-tag" style={{ background: 'var(--card-dark)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}>Product Design</span>
          <span className="badge-tag" style={{ background: 'var(--card-dark)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}>CAD Research</span>
          <span className="badge-tag" style={{ background: 'var(--card-dark)', borderColor: 'var(--border-color)', color: 'var(--text-main)' }}>Reverse Engineering</span>
        </div>

      </div>
    </section>
  );
}
