import React from 'react';
import { X, Keyboard } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: 'Ctrl + S', desc: 'Save all settings & drawings to local PC (for GitHub push)' },
  { key: 'Alt + T', desc: 'Select Trend Line tool' },
  { key: 'Alt + H', desc: 'Select Horizontal Line tool' },
  { key: 'Alt + F', desc: 'Select Fibonacci Retracement tool' },
  { key: 'Alt + C', desc: 'Select Crosshair cursor' },
  { key: 'Ctrl + Z', desc: 'Undo last drawing or action' },
  { key: 'Ctrl + Y', desc: 'Redo last drawing or action' },
  { key: 'Del / Backspace', desc: 'Delete selected drawing' },
  { key: 'Alt + R', desc: 'Reset chart zoom & price scale' },
  { key: 'F', desc: 'Toggle Fullscreen mode' },
  { key: 'Space', desc: 'Advance to next symbol in Watchlist' },
  { key: '1, 5, 15, 60', desc: 'Quick switch to timeframe' },
  { key: '?', desc: 'Show this keyboard shortcuts guide' },
];

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div className="tv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Keyboard size={18} color="var(--tv-accent)" />
            Trade Screener Keyboard Shortcuts
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: 18, maxHeight: 420, overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}>
            {SHORTCUTS.map((s) => (
              <div
                key={s.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  backgroundColor: 'var(--tv-bg-primary)',
                  borderRadius: 6,
                  fontSize: 12,
                }}
              >
                <span style={{ color: 'var(--tv-text-primary)' }}>{s.desc}</span>
                <kbd
                  style={{
                    backgroundColor: 'var(--tv-bg-tertiary)',
                    padding: '3px 8px',
                    borderRadius: 4,
                    fontFamily: 'var(--tv-mono-font)',
                    fontWeight: 700,
                    border: '1px solid var(--tv-border)',
                    color: 'var(--tv-accent)',
                  }}
                >
                  {s.key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
