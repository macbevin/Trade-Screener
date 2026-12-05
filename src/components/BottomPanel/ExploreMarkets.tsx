import React, { useState, useMemo } from 'react';
import { Flame, TrendingUp, TrendingDown, LayoutGrid } from 'lucide-react';
import { MarketSymbol } from '../../types';
import { COMPREHENSIVE_SYMBOLS, formatSymbolPrice } from '../../services/dataFeed';
import { SymbolLogo } from '../Common/SymbolLogo';

interface ExploreMarketsProps {
  onSelectSymbol: (symbol: MarketSymbol) => void;
}

export const ExploreMarkets: React.FC<ExploreMarketsProps> = ({ onSelectSymbol }) => {
  const [tab, setTab] = useState<'heatmap' | 'gainers' | 'losers' | 'active'>('heatmap');
  const [heatmapScope, setHeatmapScope] = useState<'stocks' | 'crypto' | 'forex'>('stocks');

  const heatmapItems = useMemo(() => {
    return COMPREHENSIVE_SYMBOLS.filter((s) =>
      heatmapScope === 'crypto'
        ? s.category === 'crypto' || s.category === 'perps'
        : s.category === heatmapScope
    ).slice(0, 24);
  }, [heatmapScope]);

  const gainers = useMemo(
    () => [...COMPREHENSIVE_SYMBOLS].sort((a, b) => b.change24h - a.change24h).slice(0, 18),
    []
  );
  const losers = useMemo(
    () => [...COMPREHENSIVE_SYMBOLS].sort((a, b) => a.change24h - b.change24h).slice(0, 18),
    []
  );
  const mostActive = useMemo(
    () => [...COMPREHENSIVE_SYMBOLS].sort((a, b) => Number(b.volume24h || 0) - Number(a.volume24h || 0)).slice(0, 18),
    []
  );

  const listItems = tab === 'gainers' ? gainers : tab === 'losers' ? losers : mostActive;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 12 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {[
          { id: 'heatmap', label: 'Heatmap', icon: <LayoutGrid size={13} /> },
          { id: 'gainers', label: 'Top Gainers', icon: <TrendingUp size={13} /> },
          { id: 'losers', label: 'Top Losers', icon: <TrendingDown size={13} /> },
          { id: 'active', label: 'Most Active', icon: <Flame size={13} /> },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className="tv-btn"
            style={{
              padding: '6px 10px',
              borderRadius: 16,
              fontSize: 12,
              fontWeight: 600,
              gap: 5,
              backgroundColor: tab === item.id ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
              color: tab === item.id ? '#fff' : 'var(--tv-text-secondary)',
            }}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {tab === 'heatmap' ? (
        <>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['stocks', 'crypto', 'forex'] as const).map((sc) => (
              <button
                key={sc}
                onClick={() => setHeatmapScope(sc)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--tv-border)',
                  backgroundColor: heatmapScope === sc ? 'rgba(41, 98, 255, 0.2)' : 'var(--tv-bg-primary)',
                  color: heatmapScope === sc ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  cursor: 'pointer',
                }}
              >
                {sc}
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
              gap: 6,
            }}
          >
            {heatmapItems.map((sym) => {
              const chg = sym.change24h;
              const abs = Math.min(Math.abs(chg), 6) / 6;
              const bg =
                chg >= 0
                  ? `rgba(8, 153, 129, ${0.22 + abs * 0.58})`
                  : `rgba(242, 54, 69, ${0.22 + abs * 0.58})`;
              return (
                <button
                  key={sym.symbol}
                  onClick={() => onSelectSymbol(sym)}
                  style={{
                    backgroundColor: bg,
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 8,
                    padding: '10px 8px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 4,
                    cursor: 'pointer',
                    color: '#fff',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
                    <SymbolLogo symbol={sym} size={18} />
                    <span style={{ fontWeight: 700, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {sym.symbol.replace('.NS', '')}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 700, fontFamily: 'var(--tv-mono-font)' }}>
                    {chg >= 0 ? '+' : ''}
                    {chg.toFixed(2)}%
                  </div>
                  <div style={{ fontSize: 10, opacity: 0.85, fontFamily: 'var(--tv-mono-font)' }}>
                    {formatSymbolPrice(sym)}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {listItems.map((sym) => {
            const isUp = sym.change24h >= 0;
            return (
              <div
                key={sym.symbol}
                onClick={() => onSelectSymbol(sym)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 8,
                  backgroundColor: 'var(--tv-bg-primary)',
                  border: '1px solid var(--tv-border)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <SymbolLogo symbol={sym} size={28} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{sym.symbol}</div>
                    <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>{sym.name}</div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontFamily: 'var(--tv-mono-font)' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{formatSymbolPrice(sym)}</div>
                  <div className={isUp ? 'up' : 'down'} style={{ fontSize: 11.5, fontWeight: 700 }}>
                    {isUp ? '+' : ''}
                    {sym.change24h.toFixed(2)}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
