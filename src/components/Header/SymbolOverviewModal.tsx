import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Bell,
  CandlestickChart,
  Maximize2,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
} from 'lucide-react';
import { Candle, MarketSymbol } from '../../types';
import { formatSymbolPrice } from '../../services/dataFeed';
import { SymbolLogo } from '../Common/SymbolLogo';
import { TechnicalGauge } from '../RightSidebar/TechnicalGauge';
import { MarketNews } from '../RightSidebar/MarketNews';
import { SymbolDetails } from '../RightSidebar/SymbolDetails';

interface SymbolOverviewModalProps {
  isOpen: boolean;
  symbol: MarketSymbol;
  candles: Candle[];
  onClose: () => void;
  onOpenFullChart: (fullscreen?: boolean) => void;
  onOpenAlert: () => void;
  onOpenTrade: () => void;
}

type OverviewRange = '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL';

export const SymbolOverviewModal: React.FC<SymbolOverviewModalProps> = ({
  isOpen,
  symbol,
  candles,
  onClose,
  onOpenFullChart,
  onOpenAlert,
  onOpenTrade,
}) => {
  const [range, setRange] = useState<OverviewRange>('1M');
  const [activeTab, setActiveTab] = useState<'overview' | 'technicals' | 'news'>('overview');

  const isUp = symbol.change24h >= 0;
  const accentColor = isUp ? '#089981' : '#f23645';

  // Generate smooth preview series for the selected range
  const previewPoints = useMemo(() => {
    if (candles.length >= 10 && (range === '1D' || range === '1W')) {
      const sliceCount = range === '1D' ? Math.min(48, candles.length) : Math.min(100, candles.length);
      return candles.slice(-sliceCount).map((c) => c.close);
    }
    const count = 48;
    const base = symbol.price || 100;
    const volFactor =
      range === '1D' ? 0.012 : range === '1W' ? 0.03 : range === '1M' ? 0.06 : range === '3M' ? 0.11 : 0.22;
    const pts: number[] = [];
    let seed = symbol.symbol.split('').reduce((a, b) => a + b.charCodeAt(0), 0) + range.length * 17;
    let cur = base * (isUp ? 1 - volFactor * 0.55 : 1 + volFactor * 0.55);
    for (let i = 0; i < count - 1; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      const rnd = seed / 233280 - (isUp ? 0.46 : 0.54);
      cur = Math.max(base * 0.3, cur * (1 + rnd * volFactor * 0.25));
      pts.push(cur);
    }
    pts.push(base);
    return pts;
  }, [candles, range, symbol.price, symbol.symbol, isUp]);

  const svgPath = useMemo(() => {
    const w = 360;
    const h = 140;
    if (previewPoints.length < 2) return { line: '', area: '' };
    const min = Math.min(...previewPoints);
    const max = Math.max(...previewPoints);
    const span = max - min || 1;
    const coords = previewPoints.map((v, i) => {
      const x = (i / (previewPoints.length - 1)) * w;
      const y = h - 12 - ((v - min) / span) * (h - 24);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const line = `M ${coords.join(' L ')}`;
    const area = `${line} L ${w},${h} L 0,${h} Z`;
    return { line, area };
  }, [previewPoints]);

  if (!isOpen) return null;

  const latestCandle = candles[candles.length - 1];
  const highPrice = latestCandle?.high ?? symbol.high24h ?? symbol.price * 1.015;
  const lowPrice = latestCandle?.low ?? symbol.low24h ?? symbol.price * 0.985;
  const openPrice = latestCandle?.open ?? symbol.price / (1 + symbol.change24h / 100);
  const volume = latestCandle?.volume ?? symbol.volume24h ?? 0;

  return (
    <div className="tv-modal-backdrop" style={{ zIndex: 170 }} onClick={onClose}>
      <div
        className="tv-modal tv-symbol-overview-modal"
        style={{
          width: 'min(540px, 96vw)',
          maxHeight: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 14px',
            borderBottom: '1px solid var(--tv-border)',
            backgroundColor: 'var(--tv-bg-secondary)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              className="tv-btn tv-btn-icon"
              onClick={onClose}
              title="Back"
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
            <SymbolLogo symbol={symbol} size={30} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>{symbol.symbol}</span>
                <span
                  style={{
                    fontSize: 10,
                    padding: '1px 5px',
                    borderRadius: 4,
                    backgroundColor: 'var(--tv-bg-tertiary)',
                    color: 'var(--tv-text-secondary)',
                  }}
                >
                  {symbol.exchange}
                </span>
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--tv-text-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {symbol.name}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="tv-btn tv-btn-icon" onClick={onOpenAlert} title="Add Price Alert">
              <Bell size={16} />
            </button>
            <button
              className="tv-btn"
              onClick={() => onOpenFullChart(true)}
              title="Open Fullscreen Chart"
              style={{ padding: '4px 8px', gap: 4, fontSize: 11 }}
            >
              <Maximize2 size={14} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '14px 16px' }}>
          {/* Price Hero */}
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--tv-mono-font)', letterSpacing: '-0.02em' }}>
                {formatSymbolPrice(symbol)}
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: accentColor,
                  marginTop: 2,
                }}
              >
                {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                <span>
                  {isUp ? '+' : ''}
                  {symbol.change24h.toFixed(2)}% Today
                </span>
                <span style={{ color: 'var(--tv-text-secondary)', fontWeight: 400, fontSize: 11 }}>
                  · {symbol.category.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Mini Area Chart */}
          <div
            style={{
              backgroundColor: 'var(--tv-bg-primary)',
              border: '1px solid var(--tv-border)',
              borderRadius: 10,
              padding: '10px 8px 6px',
              marginBottom: 12,
            }}
          >
            <svg viewBox="0 0 360 140" style={{ width: '100%', height: 135, display: 'block' }}>
              <defs>
                <linearGradient id="tvOverviewAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentColor} stopOpacity="0.32" />
                  <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
                </linearGradient>
              </defs>
              <path d={svgPath.area} fill="url(#tvOverviewAreaGrad)" />
              <path d={svgPath.line} fill="none" stroke={accentColor} strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, marginTop: 6 }}>
              {(['1D', '1W', '1M', '3M', '1Y', 'ALL'] as OverviewRange[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  style={{
                    flex: 1,
                    padding: '4px 0',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                    backgroundColor: range === r ? 'rgba(41, 98, 255, 0.18)' : 'transparent',
                    color: range === r ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <button
              className="tv-btn"
              onClick={() => onOpenFullChart(false)}
              style={{
                flex: 2,
                justifyContent: 'center',
                gap: 8,
                padding: '10px 14px',
                backgroundColor: 'var(--tv-accent)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: 13,
                borderRadius: 8,
              }}
            >
              <CandlestickChart size={16} />
              <span>Full-featured chart</span>
            </button>
            <button
              className="tv-btn"
              onClick={onOpenTrade}
              style={{
                flex: 1,
                justifyContent: 'center',
                gap: 6,
                padding: '10px 12px',
                backgroundColor: 'var(--tv-bg-tertiary)',
                border: '1px solid var(--tv-border)',
                fontWeight: 600,
                fontSize: 13,
                borderRadius: 8,
              }}
            >
              <ShoppingBag size={15} />
              <span>Trade</span>
            </button>
          </div>

          {/* Sub-Tabs */}
          <div
            style={{
              display: 'flex',
              gap: 6,
              borderBottom: '1px solid var(--tv-border)',
              paddingBottom: 8,
              marginBottom: 12,
            }}
          >
            {(
              [
                { id: 'overview', label: 'Key Stats & Details' },
                { id: 'technicals', label: 'Technicals' },
                { id: 'news', label: 'News' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                style={{
                  padding: '5px 12px',
                  borderRadius: 14,
                  border: 'none',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: activeTab === t.id ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
                  color: activeTab === t.id ? '#fff' : 'var(--tv-text-secondary)',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: 8,
                }}
              >
                {[
                  { label: 'Open', value: formatSymbolPrice({ ...symbol, price: openPrice }) },
                  { label: 'Volume (24h)', value: volume ? volume.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '—' },
                  { label: 'Day High', value: formatSymbolPrice({ ...symbol, price: highPrice }) },
                  { label: 'Day Low', value: formatSymbolPrice({ ...symbol, price: lowPrice }) },
                  { label: 'Sector', value: symbol.sector || symbol.category.toUpperCase() },
                  { label: 'Exchange', value: symbol.exchange },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      backgroundColor: 'var(--tv-bg-primary)',
                      border: '1px solid var(--tv-border)',
                    }}
                  >
                    <div style={{ fontSize: 10.5, color: 'var(--tv-text-secondary)' }}>{stat.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, fontFamily: 'var(--tv-mono-font)', marginTop: 2 }}>
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>
              <SymbolDetails symbol={symbol} />
            </div>
          )}

          {activeTab === 'technicals' && <TechnicalGauge candles={candles} />}
          {activeTab === 'news' && <MarketNews symbol={symbol} />}
        </div>
      </div>
    </div>
  );
};
