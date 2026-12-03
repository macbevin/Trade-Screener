import React from 'react';
import { MarketSymbol } from '../../types';
import { formatSymbolPrice } from '../../services/dataFeed';

interface SymbolDetailsProps {
  symbol: MarketSymbol;
}

export const SymbolDetails: React.FC<SymbolDetailsProps> = ({ symbol }) => {
  const isUp = symbol.change24h >= 0;

  return (
    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ fontSize: 18, fontWeight: 700 }}>{symbol.symbol}</div>
        <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)' }}>
          {symbol.name} • {symbol.exchange}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ fontSize: 24, fontWeight: 800 }}>
          {formatSymbolPrice(symbol)}
        </span>
        <span
          className={isUp ? 'up' : 'down'}
          style={{ fontSize: 14, fontWeight: 600 }}
        >
          {isUp ? '+' : ''}
          {symbol.change24h}% ({formatSymbolPrice(symbol, Math.abs(symbol.change24hAmount))})
        </span>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          backgroundColor: 'var(--tv-bg-tertiary)',
          padding: 12,
          borderRadius: 6,
          fontSize: 12,
        }}
      >
        <div>
          <div style={{ color: 'var(--tv-text-secondary)', fontSize: 11 }}>24h High</div>
          <div style={{ fontWeight: 600, marginTop: 2 }}>{formatSymbolPrice(symbol, symbol.high24h)}</div>
        </div>
        <div>
          <div style={{ color: 'var(--tv-text-secondary)', fontSize: 11 }}>24h Low</div>
          <div style={{ fontWeight: 600, marginTop: 2 }}>{formatSymbolPrice(symbol, symbol.low24h)}</div>
        </div>
        <div>
          <div style={{ color: 'var(--tv-text-secondary)', fontSize: 11 }}>24h Volume</div>
          <div style={{ fontWeight: 600, marginTop: 2 }}>{symbol.volume24h}</div>
        </div>
        <div>
          <div style={{ color: 'var(--tv-text-secondary)', fontSize: 11 }}>Asset Class</div>
          <div style={{ fontWeight: 600, marginTop: 2, textTransform: 'capitalize' }}>
            {symbol.category}
          </div>
        </div>
      </div>
    </div>
  );
};
