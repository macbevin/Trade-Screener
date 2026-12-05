import React, { useState } from 'react';
import { X, Code2, Copy, Check, ExternalLink } from 'lucide-react';
import { MarketSymbol, Timeframe } from '../../types';
import { COMPREHENSIVE_SYMBOLS } from '../../services/dataFeed';

interface WidgetEmbedModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSymbol: MarketSymbol;
  timeframe: Timeframe;
}

export const WidgetEmbedModal: React.FC<WidgetEmbedModalProps> = ({
  isOpen,
  onClose,
  currentSymbol,
  timeframe,
}) => {
  const [widgetType, setWidgetType] = useState<'chart' | 'ticker'>('chart');
  const [selectedSymbol, setSelectedSymbol] = useState<string>(currentSymbol.symbol);
  const [selectedTf, setSelectedTf] = useState<Timeframe>(timeframe);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const baseUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://trade-screener.mttalpharadar.workers.dev';

  const widgetUrl = `${baseUrl}/?widget=1&type=${widgetType}&symbol=${encodeURIComponent(
    selectedSymbol
  )}&tf=${encodeURIComponent(selectedTf)}&theme=${theme}`;

  const height = widgetType === 'ticker' ? 54 : 420;
  const embedCode = `<iframe src="${widgetUrl}" width="100%" height="${height}" frameborder="0" allowtransparency="true" scrolling="no" style="border-radius: 10px; overflow: hidden;"></iframe>`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(embedCode).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="tv-modal-backdrop" style={{ zIndex: 175 }} onClick={onClose}>
      <div
        className="tv-modal"
        style={{ width: 'min(620px, 95vw)', maxHeight: '90dvh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Code2 size={16} color="var(--tv-accent)" />
            <span>Trade Screener Embeddable Widget</span>
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--tv-text-secondary)' }}>
              Widget Type
              <select
                className="tv-input"
                value={widgetType}
                onChange={(e) => setWidgetType(e.target.value as 'chart' | 'ticker')}
                style={{ height: 32 }}
              >
                <option value="chart">Mini Chart Widget</option>
                <option value="ticker">Ticker Tape Widget</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--tv-text-secondary)' }}>
              Symbol
              <select
                className="tv-input"
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                style={{ height: 32 }}
              >
                {COMPREHENSIVE_SYMBOLS.slice(0, 60).map((s) => (
                  <option key={s.symbol} value={s.symbol}>
                    {s.symbol} ({s.exchange})
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--tv-text-secondary)' }}>
              Timeframe
              <select
                className="tv-input"
                value={selectedTf}
                onChange={(e) => setSelectedTf(e.target.value as Timeframe)}
                style={{ height: 32 }}
              >
                {(['1m', '5m', '15m', '1h', '4h', '1D', '1W'] as Timeframe[]).map((tf) => (
                  <option key={tf} value={tf}>
                    {tf}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--tv-text-secondary)' }}>
              Theme
              <select
                className="tv-input"
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}
                style={{ height: 32 }}
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </label>
          </div>

          {/* Live Preview */}
          <div style={{ border: '1px solid var(--tv-border)', borderRadius: 10, overflow: 'hidden', background: '#0b0e14' }}>
            <div style={{ padding: '6px 10px', fontSize: 11, color: 'var(--tv-text-secondary)', borderBottom: '1px solid var(--tv-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Live Widget Preview</span>
              <a
                href={widgetUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--tv-accent)', display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}
              >
                <span>Open Standalone</span>
                <ExternalLink size={11} />
              </a>
            </div>
            <iframe
              src={widgetUrl}
              title="Widget Preview"
              style={{ width: '100%', height: widgetType === 'ticker' ? 54 : 260, border: 'none', display: 'block' }}
            />
          </div>

          {/* Embed Code */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>Embed HTML Code</span>
              <button
                className="tv-btn"
                onClick={handleCopy}
                style={{
                  backgroundColor: 'var(--tv-accent)',
                  color: '#fff',
                  padding: '4px 10px',
                  fontSize: 11.5,
                  gap: 5,
                  borderRadius: 6,
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? 'Copied!' : 'Copy Embed Code'}</span>
              </button>
            </div>
            <textarea
              readOnly
              value={embedCode}
              rows={3}
              style={{
                width: '100%',
                padding: 8,
                borderRadius: 6,
                border: '1px solid var(--tv-border)',
                backgroundColor: 'var(--tv-bg-primary)',
                color: 'var(--tv-text-primary)',
                fontFamily: 'var(--tv-mono-font)',
                fontSize: 11,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
