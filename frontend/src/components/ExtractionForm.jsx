import React, { useState } from 'react';
import { Settings, Sliders, ChevronDown, ChevronUp, Image as ImageIcon, Clock, Play, ShieldAlert, Car, Sparkles, Check } from 'lucide-react';

export default function ExtractionForm({ config, setConfig, onSubmit, onBack, isLoading }) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activePreset, setActivePreset] = useState('detailed');

  // Presets definition
  const presets = [
    {
      id: 'car',
      name: 'Car Walkaround',
      icon: Car,
      desc: '1 frame / 2s • High Quality • JPG',
      apply: () => {
        setConfig(prev => ({ ...prev, extractionMethod: 'interval', interval: 2, format: 'jpg', quality: 'high' }));
        setActivePreset('car');
      }
    },
    {
      id: 'quick',
      name: 'Quick Reference',
      icon: Clock,
      desc: '1 frame / 5s • Medium Quality • JPG',
      apply: () => {
        setConfig(prev => ({ ...prev, extractionMethod: 'interval', interval: 5, format: 'jpg', quality: 'medium' }));
        setActivePreset('quick');
      }
    },
    {
      id: 'detailed',
      name: 'Detailed Reference',
      icon: Sparkles,
      desc: '1 frame / 2s • High Quality • JPG',
      apply: () => {
        setConfig(prev => ({ ...prev, extractionMethod: 'interval', interval: 2, format: 'jpg', quality: 'high' }));
        setActivePreset('detailed');
      }
    },
    {
      id: 'max',
      name: 'Maximum Coverage',
      icon: Settings,
      desc: '1 frame / 1s • High Quality • JPG',
      apply: () => {
        setConfig(prev => ({ ...prev, extractionMethod: 'interval', interval: 1, format: 'jpg', quality: 'high' }));
        setActivePreset('max');
      }
    }
  ];

  return (
    <div className="container" style={{ maxWidth: '840px', padding: '1rem 1.5rem 3rem' }}>
      
      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)' }}>
            Configure Extraction
          </h2>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-dim)' }}>
            Set density, resolution, image format, and optional timestamp range.
          </p>
        </div>
        <button className="btn btn-secondary" onClick={onBack} style={{ fontSize: '0.85rem' }}>
          ← Change Video
        </button>
      </div>

      <div className="glass-card" style={{ padding: '1.75rem' }}>
        
        {/* Presets Bar */}
        <div style={{ marginBottom: '1.75rem' }}>
          <label className="input-label" style={{ marginBottom: '0.5rem' }}>
            <span>Recommended Presets</span>
            <span style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)' }}>Click to auto-apply</span>
          </label>
          <div className="presets-grid">
            {presets.map(p => {
              const Icon = p.icon;
              const isActive = activePreset === p.id;
              return (
                <div
                  key={p.id}
                  className={`preset-card ${isActive ? 'active' : ''}`}
                  onClick={p.apply}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                    <Icon size={16} style={{ color: isActive ? 'var(--accent-cyan)' : 'var(--text-dim)' }} />
                    <span className="preset-title">{p.name}</span>
                  </div>
                  <div className="preset-desc">{p.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '1.5rem 0' }} />

        {/* Extraction Density Method */}
        <div className="input-group" style={{ marginBottom: '1.5rem' }}>
          <label className="input-label">
            <span>Extraction Method</span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Choose density mode</span>
          </label>

          <div className="segmented-control">
            <button
              type="button"
              className={`segmented-btn ${config.extractionMethod === 'interval' ? 'active' : ''}`}
              onClick={() => setConfig(prev => ({ ...prev, extractionMethod: 'interval' }))}
            >
              ⏱️ Time Interval
            </button>
            <button
              type="button"
              className={`segmented-btn ${config.extractionMethod === 'count' ? 'active' : ''}`}
              onClick={() => setConfig(prev => ({ ...prev, extractionMethod: 'count' }))}
            >
              🖼️ Total Frame Count
            </button>
            <button
              type="button"
              className={`segmented-btn ${config.extractionMethod === 'scene' ? 'active' : ''}`}
              onClick={() => setConfig(prev => ({ ...prev, extractionMethod: 'scene' }))}
            >
              🎬 Auto Scene / Angle Cut
            </button>
          </div>
        </div>

        {/* Sub-options for Interval vs Count vs Scene */}
        {config.extractionMethod === 'interval' && (
          <div className="input-group" style={{ marginBottom: '1.5rem' }}>
            <label className="input-label">
              <span>Interval Rate</span>
              <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                Extract 1 frame every {config.interval || '?'} second{Number(config.interval) !== 1 ? 's' : ''}
              </span>
            </label>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {[1, 2, 5, 10].map(sec => (
                <button
                  key={sec}
                  type="button"
                  className={`btn ${Number(config.interval) === sec ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, minWidth: '75px', padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                  onClick={() => setConfig(prev => ({ ...prev, interval: sec }))}
                >
                  Every {sec}s
                </button>
              ))}

              {/* Manual Custom Second Entry */}
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: 1.4, minWidth: '130px' }}>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  max="300"
                  className="text-input mono"
                  placeholder="Custom s"
                  value={config.interval ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Math.max(0.1, parseFloat(e.target.value) || 0);
                    setConfig(prev => ({ ...prev, interval: val }));
                  }}
                  style={{
                    paddingRight: '2.5rem',
                    paddingTop: '0.45rem',
                    paddingBottom: '0.45rem',
                    fontSize: '0.85rem',
                    borderColor: ![1, 2, 5, 10].includes(Number(config.interval)) && config.interval ? 'var(--accent-cyan)' : 'var(--border-color)'
                  }}
                />
                <span style={{ position: 'absolute', right: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)', pointerEvents: 'none' }}>
                  sec
                </span>
              </div>
            </div>
          </div>
        )}

        {config.extractionMethod === 'count' && (
          <div className="input-group" style={{ marginBottom: '1.5rem' }}>
            <label className="input-label">
              <span>Target Frame Count</span>
              <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                {config.frameCount || '?'} frames
              </span>
            </label>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {[25, 50, 100, 200, 500].map(cnt => (
                <button
                  key={cnt}
                  type="button"
                  className={`btn ${Number(config.frameCount) === cnt ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, minWidth: '70px', padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                  onClick={() => setConfig(prev => ({ ...prev, frameCount: cnt }))}
                >
                  {cnt} frames
                </button>
              ))}

              {/* Manual Custom Frame Count Entry */}
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: 1.4, minWidth: '130px' }}>
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="500"
                  className="text-input mono"
                  placeholder="Custom count"
                  value={config.frameCount ?? ''}
                  onChange={(e) => {
                    const val = e.target.value === '' ? '' : Math.min(500, Math.max(1, parseInt(e.target.value, 10) || 1));
                    setConfig(prev => ({ ...prev, frameCount: val }));
                  }}
                  style={{
                    paddingRight: '2.8rem',
                    paddingTop: '0.45rem',
                    paddingBottom: '0.45rem',
                    fontSize: '0.85rem',
                    borderColor: ![25, 50, 100, 200, 500].includes(Number(config.frameCount)) && config.frameCount ? 'var(--accent-cyan)' : 'var(--border-color)'
                  }}
                />
                <span style={{ position: 'absolute', right: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)', pointerEvents: 'none' }}>
                  frames
                </span>
              </div>
            </div>
          </div>
        )}

        {config.extractionMethod === 'scene' && (
          <div className="input-group" style={{ marginBottom: '1.5rem' }}>
            <label className="input-label">
              <span>Cut Detection Sensitivity</span>
              <span className="mono" style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>
                {Number(config.sceneThreshold || 0.3) <= 0.25 ? 'High (Subtle Angle Shifts)' : (Number(config.sceneThreshold || 0.3) >= 0.4 ? 'Low (Major Scene Swaps)' : 'Medium (Clear Camera Cuts)')}
              </span>
            </label>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {[
                { label: 'High (0.2)', val: 0.2 },
                { label: 'Medium (0.3)', val: 0.3 },
                { label: 'Low (0.45)', val: 0.45 }
              ].map(opt => (
                <button
                  key={opt.val}
                  type="button"
                  className={`btn ${Number(config.sceneThreshold || 0.3) === opt.val ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1, minWidth: '100px', padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
                  onClick={() => setConfig(prev => ({ ...prev, sceneThreshold: opt.val }))}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Format & Quality Controls */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
          
          <div className="input-group">
            <label className="input-label">
              <span>Image Format</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Default: JPG</span>
            </label>
            <div className="segmented-control">
              {['jpg', 'png', 'webp'].map(fmt => (
                <button
                  key={fmt}
                  type="button"
                  className={`segmented-btn ${config.format === fmt ? 'active' : ''}`}
                  onClick={() => setConfig(prev => ({ ...prev, format: fmt }))}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">
              <span>Image Quality</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Default: High</span>
            </label>
            <div className="segmented-control">
              {['low', 'medium', 'high', 'maximum'].map(q => (
                <button
                  key={q}
                  type="button"
                  className={`segmented-btn ${config.quality === q ? 'active' : ''}`}
                  onClick={() => setConfig(prev => ({ ...prev, quality: q }))}
                >
                  {q.charAt(0).toUpperCase() + q.slice(1)}
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Max Frames Threshold Indicator */}
        <div 
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justify: 'space-between', 
            background: 'rgba(35, 40, 56, 0.4)', 
            border: '1px solid var(--border-color)', 
            padding: '0.75rem 1rem', 
            borderRadius: 'var(--radius-md)', 
            marginBottom: '1.5rem',
            fontSize: '0.85rem' 
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-dim)' }}>
            <ShieldAlert size={16} style={{ color: 'var(--accent-amber)' }} />
            <span>Maximum frames cap per job: <strong>500 frames</strong> (Prevents giant ZIP downloads)</span>
          </div>
          <span className="badge-tag" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-emerald)', borderColor: 'rgba(16, 185, 129, 0.2)' }}>
            SAFE GUARD ACTIVE
          </span>
        </div>

        {/* Expandable Advanced Options Drawer */}
        <div style={{ marginBottom: '1.75rem' }}>
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--accent-cyan)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: 600,
              fontSize: '0.9rem',
              cursor: 'pointer',
              padding: '0.3rem 0'
            }}
          >
            <Sliders size={16} />
            <span>Advanced Options</span>
            {showAdvanced ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>

          {showAdvanced && (
            <div 
              style={{ 
                marginTop: '1rem', 
                padding: '1.25rem', 
                background: 'var(--bg-darker)', 
                borderRadius: 'var(--radius-md)', 
                border: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.25rem'
              }}
            >
              {/* Start & End Timestamps */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="input-group">
                  <label className="input-label">Start Time (HH:MM:SS)</label>
                  <input
                    type="text"
                    className="text-input mono"
                    placeholder="00:00:00"
                    value={config.startTime}
                    onChange={(e) => setConfig(prev => ({ ...prev, startTime: e.target.value }))}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">End Time (HH:MM:SS)</label>
                  <input
                    type="text"
                    className="text-input mono"
                    placeholder="Leave empty for full video"
                    value={config.endTime}
                    onChange={(e) => setConfig(prev => ({ ...prev, endTime: e.target.value }))}
                  />
                </div>
              </div>

              {/* Resize Width */}
              <div className="input-group">
                <label className="input-label">
                  <span>Image Resize Width</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Default: Original resolution</span>
                </label>
                <div className="segmented-control">
                  {['original', '1920', '1280', '1024', '720'].map(res => (
                    <button
                      key={res}
                      type="button"
                      className={`segmented-btn ${config.resizeWidth === res ? 'active' : ''}`}
                      onClick={() => setConfig(prev => ({ ...prev, resizeWidth: res }))}
                    >
                      {res === 'original' ? 'Original' : `${res}px`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Skip visually similar frames toggle */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.5rem' }}>
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-main)' }}>
                    Skip visually similar frames
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                    Avoids generating nearly identical still images when video pauses or holds.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={config.skipSimilar}
                  onChange={(e) => setConfig(prev => ({ ...prev, skipSimilar: e.target.checked }))}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--accent-cyan)', cursor: 'pointer' }}
                />
              </div>

            </div>
          )}
        </div>

        {/* Start Extraction Action */}
        <button
          type="button"
          className="btn btn-primary"
          onClick={onSubmit}
          disabled={isLoading}
          style={{ width: '100%', padding: '1rem', fontSize: '1.05rem', fontWeight: 700 }}
        >
          <Play size={20} />
          <span>Start Frame Extraction</span>
        </button>

        {/* Copyright notice */}
        <div style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Use Frame Extractor only with videos you have permission to process. You are responsible for complying with applicable copyright laws and platform terms.
        </div>

      </div>
    </div>
  );
}
