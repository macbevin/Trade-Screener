import React from 'react';
import { MarketSymbol } from '../../types';
import { COMPREHENSIVE_SYMBOLS, formatSymbolPrice } from '../../services/dataFeed';

interface MarketScreenerProps {
  onSelectSymbol: (symbol: MarketSymbol) => void;
}

export const MarketScreener: React.FC<MarketScreenerProps> = ({ onSelectSymbol }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: 8, overflowX: 'auto' }}>
      <div
        style={{
          display: 'flex',
          padding: '6px 12px',
          fontSize: 11,
          color: 'var(--tv-text-secondary)',
          borderBottom: '1px solid var(--tv-border)',
          fontWeight: 600,
          minWidth: 620,
          whiteSpace: 'nowrap',
        }}
      >
        <span style={{ width: 140 }}>Symbol</span>
        <span style={{ width: 80 }}>Type</span>
        <span style={{ flex: 1, textAlign: 'right' }}>Price</span>
        <span style={{ flex: 1, textAlign: 'right' }}>24h Change %</span>
        <span style={{ flex: 1, textAlign: 'right' }}>24h High</span>
        <span style={{ flex: 1, textAlign: 'right' }}>24h Low</span>
        <span style={{ flex: 1, textAlign: 'right' }}>Volume</span>
        <span style={{ width: 100, textAlign: 'center' }}>Action</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', minWidth: 620, whiteSpace: 'nowrap' }}>
        {COMPREHENSIVE_SYMBOLS.map((s: MarketSymbol) => {
          const isUp = s.change24h >= 0;

          return (
            <div
              key={s.symbol}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 12px',
                borderBottom: '1px solid var(--tv-border-subtle)',
                fontSize: 12,
                cursor: 'pointer',
              }}
              onClick={() => onSelectSymbol(s)}
            >
              <div style={{ width: 140 }}>
                <span style={{ fontWeight: 600 }}>{s.symbol}</span>
                <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)', marginLeft: 6 }}>
                  {s.exchange}
                </span>
              </div>

              <div style={{ width: 80, textTransform: 'capitalize', color: 'var(--tv-text-secondary)' }}>
                {s.category}
              </div>

              <div style={{ flex: 1, textAlign: 'right', fontFamily: 'var(--tv-mono-font)', fontWeight: 600 }}>
                {formatSymbolPrice(s)}
              </div>

              <div
                className={isUp ? 'up' : 'down'}
                style={{ flex: 1, textAlign: 'right', fontFamily: 'var(--tv-mono-font)', fontWeight: 600 }}
              >
                {isUp ? '+' : ''}{s.change24h}%
              </div>

              <div style={{ flex: 1, textAlign: 'right', fontFamily: 'var(--tv-mono-font)' }}>
                {formatSymbolPrice(s, s.high24h)}
              </div>

              <div style={{ flex: 1, textAlign: 'right', fontFamily: 'var(--tv-mono-font)' }}>
                {formatSymbolPrice(s, s.low24h)}
              </div>

              <div style={{ flex: 1, textAlign: 'right', color: 'var(--tv-text-secondary)' }}>
                {s.volume24h}
              </div>

              <div style={{ width: 100, textAlign: 'center' }}>
                <button
                  className="tv-btn"
                  style={{
                    height: 22,
                    fontSize: 11,
                    backgroundColor: 'var(--tv-bg-tertiary)',
                    padding: '0 8px',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSymbol(s);
                  }}
                >
                  Open Chart
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
