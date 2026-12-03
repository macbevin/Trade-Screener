import React, { useState } from 'react';
import { X, Search, GitCompare, Check } from 'lucide-react';
import { MarketSymbol } from '../../types';
import { searchAllMarketSymbols } from '../../services/dataFeed';

interface CompareSymbolModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCompare: (symbol: MarketSymbol, color: string) => void;
  comparedSymbol: string | null;
  onRemoveCompare: () => void;
}

const COMPARE_COLORS = ['#ff9800', '#e91e63', '#00bcd4', '#9c27b0', '#ffeb3b'];

export const CompareSymbolModal: React.FC<CompareSymbolModalProps> = ({
  isOpen,
  onClose,
  onSelectCompare,
  comparedSymbol,
  onRemoveCompare,
}) => {
  const [search, setSearch] = useState('');
  const [selectedColor, setSelectedColor] = useState(COMPARE_COLORS[0]);

  if (!isOpen) return null;

  const filtered = searchAllMarketSymbols(search, 'all');

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div className="tv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <GitCompare size={18} color="var(--tv-accent)" />
            Compare or Add Symbol
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Color picker for overlay */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 18px',
            borderBottom: '1px solid var(--tv-border)',
            fontSize: 12,
          }}
        >
          <span style={{ color: 'var(--tv-text-secondary)' }}>Overlay Line Color:</span>
          <div style={{ display: 'flex', gap: 6 }}>
            {COMPARE_COLORS.map((col) => (
              <div
                key={col}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  backgroundColor: col,
                  cursor: 'pointer',
                  border: selectedColor === col ? '2px solid #ffffff' : '2px solid transparent',
                }}
                onClick={() => setSelectedColor(col)}
              />
            ))}
          </div>
        </div>

        <div className="tv-modal-search">
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 12, top: 10, color: 'var(--tv-text-secondary)' }}
            />
            <input
              type="text"
              className="tv-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search benchmark e.g. SPX, BTC, ETH, NVDA, AAPL..."
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="tv-modal-list">
          {filtered.map((item) => {
            const isSelected = comparedSymbol === item.symbol;

            return (
              <div
                key={item.symbol}
                className="tv-modal-item"
                onClick={() => {
                  if (isSelected) {
                    onRemoveCompare();
                  } else {
                    onSelectCompare(item, selectedColor);
                  }
                  onClose();
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{item.symbol}</div>
                  <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>
                    {item.name} • {item.exchange}
                  </div>
                </div>

                <div>
                  <button
                    className={`tv-btn ${isSelected ? 'active' : ''}`}
                    style={{
                      fontSize: 12,
                      padding: '3px 10px',
                      backgroundColor: isSelected ? 'var(--tv-red-bg)' : 'var(--tv-bg-tertiary)',
                      color: isSelected ? 'var(--tv-red)' : 'var(--tv-text-primary)',
                    }}
                  >
                    {isSelected ? 'Remove' : '+ Overlay'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
