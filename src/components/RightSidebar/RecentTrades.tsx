import React from 'react';
import { TradeTick, MarketSymbol } from '../../types';

interface RecentTradesProps {
  currentSymbol: MarketSymbol;
  trades: TradeTick[];
}

export const RecentTrades: React.FC<RecentTradesProps> = ({ currentSymbol, trades }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: 8 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          color: 'var(--tv-text-secondary)',
          fontSize: 11,
          padding: '4px 6px',
          borderBottom: '1px solid var(--tv-border-subtle)',
        }}
      >
        <span>Price ({currentSymbol.quoteAsset})</span>
        <span>Amount ({currentSymbol.baseAsset})</span>
        <span>Time</span>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          fontFamily: 'var(--tv-mono-font)',
          fontSize: 11,
        }}
      >
        {trades.slice(0, 30).map((t) => {
          const isBuy = t.side === 'buy';
          const timeStr = new Date(t.time * 1000).toLocaleTimeString([], {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });

          return (
            <div
              key={t.id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '3px 6px',
                borderBottom: '1px solid var(--tv-border-subtle)',
              }}
            >
              <span className={isBuy ? 'up' : 'down'} style={{ fontWeight: 600 }}>
                {t.price.toFixed(currentSymbol.digits)}
              </span>
              <span>{t.amount.toFixed(4)}</span>
              <span style={{ color: 'var(--tv-text-secondary)' }}>{timeStr}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
