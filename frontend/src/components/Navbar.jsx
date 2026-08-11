import React from 'react';
import { Film, Sparkles, Layers, ShieldCheck } from 'lucide-react';

export default function Navbar({ onReset }) {
  return (
    <header className="navbar">
      <div className="container nav-container">
        <a href="#" onClick={(e) => { e.preventDefault(); onReset(); }} className="brand-logo">
          <div className="brand-icon">
            <Film size={20} />
          </div>
          <span>Frame Extractor</span>
          <span className="badge-tag">PRO UTILITY</span>
        </a>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-dim)' }}>
            <ShieldCheck size={16} style={{ color: 'var(--accent-emerald)' }} />
            <span>100% Serverless Cloud Processing</span>
          </div>
          
          <button 
            className="btn btn-secondary" 
            onClick={onReset} 
            style={{ padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
          >
            New Extraction
          </button>
        </div>
      </div>
    </header>
  );
}
