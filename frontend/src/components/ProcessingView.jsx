import React from 'react';
import { Loader2, Download, Film, CheckCircle2, Package, Sparkles } from 'lucide-react';

export default function ProcessingView({ job, onCancel }) {
  const steps = [
    { label: 'Downloading video', minProgress: 15 },
    { label: 'Calculating timestamps', minProgress: 40 },
    { label: 'Extracting frames', minProgress: 85 },
    { label: 'Building ZIP pack', minProgress: 100 }
  ];

  const progress = job ? job.progress : 0;
  const currentStepMsg = job ? job.step : 'Initializing extraction...';
  const currentFrame = job ? job.currentFrame : 0;
  const totalFrames = job ? job.totalFrames : 0;

  return (
    <div className="container" style={{ maxWidth: '680px', padding: '3rem 1.5rem', textAlign: 'center' }}>
      
      <div className="glass-card" style={{ padding: '2.5rem 2rem' }}>
        
        {/* Animated Loader Icon */}
        <div 
          style={{ 
            width: '64px', 
            height: '64px', 
            margin: '0 auto 1.5rem', 
            borderRadius: '50%', 
            background: 'rgba(56, 189, 248, 0.1)', 
            border: '1px solid rgba(56, 189, 248, 0.3)', 
            display: 'flex', 
            alignItems: 'center', 
            justify: 'center',
            boxShadow: '0 0 30px var(--accent-cyan-glow)'
          }}
        >
          <Loader2 size={32} className="spin" style={{ color: 'var(--accent-cyan)', animation: 'spin 1.2s linear infinite' }} />
        </div>

        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}</style>

        <h2 style={{ fontSize: '1.6rem', fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-main)' }}>
          Extracting Reference Frames
        </h2>
        
        <p style={{ fontSize: '0.95rem', color: 'var(--text-dim)', marginBottom: '2rem' }}>
          {currentStepMsg}
        </p>

        {/* Progress Bar Container */}
        <div style={{ marginBottom: '1rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem', fontWeight: 600 }}>
            <span style={{ color: 'var(--accent-cyan)' }}>
              {totalFrames > 0 ? `${currentFrame} / ${totalFrames} frames extracted` : 'Processing video...'}
            </span>
            <span className="mono" style={{ color: 'var(--text-main)' }}>{progress}%</span>
          </div>

          <div className="progress-bar-container">
            <div className="progress-bar-fill" style={{ width: `${Math.max(5, progress)}%` }} />
          </div>
        </div>

        {/* Video metadata snippet */}
        {job && job.meta && job.meta.title && (
          <div 
            style={{ 
              background: 'var(--bg-darker)', 
              border: '1px solid var(--border-color)', 
              borderRadius: 'var(--radius-md)', 
              padding: '0.75rem 1rem', 
              fontSize: '0.8rem', 
              color: 'var(--text-dim)', 
              marginBottom: '2rem',
              textAlign: 'left',
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem'
            }}
          >
            <Film size={18} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
            <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <strong>{job.meta.title}</strong>
            </div>
          </div>
        )}

        {/* Multi-step progress timeline */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem', marginBottom: '2rem' }}>
          {steps.map((s, idx) => {
            const isDone = progress >= s.minProgress;
            const isCurrent = progress < s.minProgress && (idx === 0 || progress >= steps[idx - 1].minProgress);
            return (
              <div 
                key={s.label}
                style={{ 
                  background: isDone ? 'rgba(16, 185, 129, 0.08)' : (isCurrent ? 'rgba(56, 189, 248, 0.08)' : 'var(--bg-darker)'),
                  border: `1px solid ${isDone ? 'rgba(16, 185, 129, 0.3)' : (isCurrent ? 'var(--accent-cyan)' : 'var(--border-color)')}`,
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.5rem 0.25rem',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  color: isDone ? 'var(--accent-emerald)' : (isCurrent ? 'var(--accent-cyan)' : 'var(--text-muted)')
                }}
              >
                {isDone ? '✓ ' : (isCurrent ? '⏳ ' : '')}{s.label}
              </div>
            );
          })}
        </div>

        <button className="btn btn-secondary" onClick={onCancel} style={{ fontSize: '0.85rem' }}>
          Cancel Job
        </button>

      </div>
    </div>
  );
}
