import React, { useState, useEffect } from 'react';
import { Search, X, Plus, Check } from 'lucide-react';
import { MarketCategory, MarketSymbol } from '../../types';
import {
  searchAllMarketSymbols,
  registerDynamicSymbol,
  createCustomMarketSymbol,
  parseTradingViewQuery,
  formatSymbolPrice,
} from '../../services/dataFeed';
import { getSavedWatchlistSymbols, saveWatchlistSymbols } from '../RightSidebar/Watchlist';
import { SymbolLogo, ExchangeLogo } from '../Common/SymbolLogo';

interface SymbolSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectSymbol: (symbol: MarketSymbol) => void;
  currentSymbol: MarketSymbol;
}

const CATEGORY_TABS: Array<{ id: MarketCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'perps', label: 'Perps (.P)' },
  { id: 'stocks', label: 'Stocks' },
  { id: 'forex', label: 'Forex' },
  { id: 'indices', label: 'Indices' },
  { id: 'futures', label: 'Futures' },
  { id: 'bonds', label: 'Bonds' },
  { id: 'economy', label: 'Economy' },
];

function getTypeBadge(item: MarketSymbol): string {
  if (item.category === 'perps' || item.symbol.endsWith('.P')) return 'SWAP CRYPTO';
  if (item.category === 'crypto') return 'SPOT CRYPTO';
  if (item.category === 'stocks') return 'STOCK';
  if (item.category === 'forex') return 'FOREX';
  if (item.category === 'indices') return 'INDEX';
  if (item.category === 'futures') return 'FUTURES';
  if (item.category === 'bonds') return 'BOND';
  if (item.category === 'economy') return 'ECONOMY';
  return String(item.category).toUpperCase();
}

function renderHighlightedSymbol(symbolText: string, query: string): React.ReactNode {
  const q = query.trim().toUpperCase();
  if (!q) return symbolText;
  const upper = symbolText.toUpperCase();
  const idx = upper.indexOf(q);
  if (idx === -1) return symbolText;
  return (
    <>
      {symbolText.slice(0, idx)}
      <span style={{ color: 'var(--tv-accent)' }}>{symbolText.slice(idx, idx + q.length)}</span>
      {symbolText.slice(idx + q.length)}
    </>
  );
}

export const SymbolSearchModal: React.FC<SymbolSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectSymbol,
  currentSymbol,
}) => {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<MarketCategory>('all');
  const [selectedExchange, setSelectedExchange] = useState<string>('ALL');
  const [selectedSector, setSelectedSector] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState<number>(35);
  const [viewportHeight, setViewportHeight] = useState<number | null>(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768
      ? window.visualViewport?.height || window.innerHeight
      : null
  );
  const [watchlistSet, setWatchlistSet] = useState<Set<string>>(
    () => new Set(getSavedWatchlistSymbols().map((s) => s.toUpperCase()))
  );
  const [, setTick] = useState(0);

  useEffect(() => {
    setVisibleCount(35);
  }, [search, activeTab, selectedExchange, selectedSector]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateHeight = () => {
      if (window.innerWidth <= 768) {
        setViewportHeight(window.visualViewport?.height || window.innerHeight);
      } else {
        setViewportHeight(null);
      }
    };
    updateHeight();
    window.visualViewport?.addEventListener('resize', updateHeight);
    window.addEventListener('resize', updateHeight);
    return () => {
      window.visualViewport?.removeEventListener('resize', updateHeight);
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  useEffect(() => {
    const handleSymbolsUpdated = () => setTick((t) => t + 1);
    const handleWatchlistUpdated = () => {
      setWatchlistSet(new Set(getSavedWatchlistSymbols().map((s) => s.toUpperCase())));
    };
    window.addEventListener('tv_symbols_updated', handleSymbolsUpdated);
    window.addEventListener('tv_watchlist_updated', handleWatchlistUpdated);
    return () => {
      window.removeEventListener('tv_symbols_updated', handleSymbolsUpdated);
      window.removeEventListener('tv_watchlist_updated', handleWatchlistUpdated);
    };
  }, []);

  const toggleWatchlistItem = (e: React.MouseEvent, item: MarketSymbol) => {
    e.stopPropagation();
    registerDynamicSymbol(item);
    const current = getSavedWatchlistSymbols();
    const upper = item.symbol.toUpperCase();
    const exists = current.some((s) => s.toUpperCase() === upper);
    const next = exists
      ? current.filter((s) => s.toUpperCase() !== upper)
      : [item.symbol, ...current];
    saveWatchlistSymbols(next);
    setWatchlistSet(new Set(next.map((s) => s.toUpperCase())));
  };

  if (!isOpen) return null;

  const rawFiltered = searchAllMarketSymbols(search, activeTab);
  const availableExchanges = Array.from(
    new Set(rawFiltered.map((s) => s.exchange.toUpperCase()))
  ).sort();
  const availableSectors = Array.from(
    new Set(rawFiltered.map((s) => s.sector).filter((s): s is string => Boolean(s)))
  ).sort();

  const filteredSymbols = rawFiltered.filter((s) => {
    if (selectedExchange !== 'ALL' && s.exchange.toUpperCase() !== selectedExchange) return false;
    if (selectedSector !== 'ALL' && (s.sector || '') !== selectedSector) return false;
    return true;
  });

  const { symQuery } = parseTradingViewQuery(search);
  const cleanedSym = symQuery.trim().toUpperCase();
  const hasExactMatch =
    cleanedSym.length > 0 &&
    filteredSymbols.some((s) => s.symbol.toUpperCase() === cleanedSym);

  const handleOpenCustomOrTop = () => {
    if (filteredSymbols.length > 0) {
      const top = filteredSymbols[0];
      registerDynamicSymbol(top);
      onSelectSymbol(top);
      onClose();
    } else if (cleanedSym.length >= 2) {
      const custom = createCustomMarketSymbol(search);
      registerDynamicSymbol(custom);
      onSelectSymbol(custom);
      onClose();
    }
  };

  const activeTabLabel = CATEGORY_TABS.find((t) => t.id === activeTab)?.label || 'All';

  const isMobile = viewportHeight !== null;
  const mobileListHeight = isMobile ? Math.max(180, Math.round(viewportHeight - 148)) : undefined;

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div
        className="tv-modal tv-symbol-search-modal"
        onClick={(e) => e.stopPropagation()}
        style={
          isMobile
            ? {
                width: '100%',
                height: `${Math.round(viewportHeight)}px`,
                backgroundColor: 'var(--tv-bg-primary)',
              }
            : {
                width: 780,
                maxWidth: '94vw',
                height: '78vh',
                maxHeight: 680,
                display: 'flex',
                flexDirection: 'column',
                backgroundColor: 'var(--tv-bg-primary)',
                border: '1px solid var(--tv-border)',
                borderRadius: 12,
              }
        }
      >
        {/* Header */}
        <div
          className="tv-modal-header"
          style={{
            flexShrink: 0,
            padding: '12px 18px',
            borderBottom: '1px solid var(--tv-border)',
          }}
        >
          <div className="tv-modal-title" style={{ fontSize: 16, fontWeight: 600 }}>
            Symbol Search
          </div>
          <button
            className="tv-btn tv-btn-icon"
            onClick={onClose}
            aria-label="Close Symbol Search"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search Input Bar */}
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 18px',
            borderBottom: '1px solid var(--tv-border)',
          }}
        >
          <Search size={17} style={{ color: '#787b86', flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Symbol, ISIN, or exchange (e.g. BTCUSDT.P, NVDA, SPX, XAUUSD)..."
            autoFocus={typeof window !== 'undefined' && window.innerWidth > 768}
            value={search}
            onFocus={() => {
              if (typeof window !== 'undefined' && window.innerWidth <= 768) {
                setTimeout(() => {
                  setViewportHeight(window.visualViewport?.height || window.innerHeight);
                }, 120);
              }
            }}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleOpenCustomOrTop();
              }
            }}
            style={{
              flex: 1,
              minWidth: 0,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: '#d1d4dc',
              fontSize: 14,
              fontFamily: 'inherit',
            }}
          />
          {search.length > 0 && (
            <button
              onClick={() => setSearch('')}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#787b86',
                fontSize: 12,
                fontWeight: 500,
                cursor: 'pointer',
                padding: '4px 8px',
                flexShrink: 0,
              }}
            >
              Clear
            </button>
          )}
        </div>

        {/* TradingView-style Pill Filter Bar */}
        <div
          className="tv-no-scrollbar"
          style={{
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 18px',
            borderBottom: '1px solid var(--tv-border)',
            overflowX: 'auto',
          }}
        >
          {activeTab === 'all' ? (
            <>
              {CATEGORY_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setSelectedExchange('ALL');
                      setSelectedSector('ALL');
                    }}
                    style={{
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                      border: 'none',
                      borderRadius: 9999,
                      padding: '5px 13px',
                      fontSize: 12.5,
                      fontWeight: isActive ? 600 : 500,
                      cursor: 'pointer',
                      backgroundColor: isActive ? '#ffffff' : '#2a2e39',
                      color: isActive ? '#131722' : '#d1d4dc',
                      transition: 'background 0.12s ease',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
              <select
                className="tv-pill-select"
                value={selectedExchange}
                onChange={(e) => setSelectedExchange(e.target.value)}
                title="Filter by Source / Exchange"
              >
                <option value="ALL">All sources ({rawFiltered.length})</option>
                {availableExchanges.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setActiveTab('all');
                  setSelectedExchange('ALL');
                  setSelectedSector('ALL');
                }}
                style={{
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  border: 'none',
                  borderRadius: 9999,
                  padding: '5px 12px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: '#ffffff',
                  color: '#131722',
                }}
                title="Clear category filter"
              >
                <span>{activeTabLabel}</span>
                <span style={{ opacity: 0.35 }}>|</span>
                <X size={13} />
              </button>

              <select
                className="tv-pill-select"
                value={selectedExchange}
                onChange={(e) => setSelectedExchange(e.target.value)}
                title="Filter by Source / Exchange"
              >
                <option value="ALL">All sources ({rawFiltered.length})</option>
                {availableExchanges.map((ex) => (
                  <option key={ex} value={ex}>
                    {ex}
                  </option>
                ))}
              </select>

              {availableSectors.length > 1 && (
                <select
                  className="tv-pill-select"
                  value={selectedSector}
                  onChange={(e) => setSelectedSector(e.target.value)}
                  title="Filter by Sector / Type"
                >
                  <option value="ALL">All sectors</option>
                  {availableSectors.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}
        </div>

        {/* Symbol List */}
        <div
          className="tv-modal-list"
          style={
            isMobile
              ? {
                  height: `${mobileListHeight}px`,
                  maxHeight: `${mobileListHeight}px`,
                  overflowY: 'auto',
                  backgroundColor: 'var(--tv-bg-primary)',
                }
              : {
                  flex: 1,
                  minHeight: 0,
                  maxHeight: 'none',
                  overflowY: 'auto',
                  backgroundColor: 'var(--tv-bg-primary)',
                }
          }
        >
          {filteredSymbols.slice(0, visibleCount).map((item) => {
            const isSelected =
              item.symbol === currentSymbol.symbol &&
              item.exchange.toUpperCase() === currentSymbol.exchange.toUpperCase();
            const isUp = item.change24h >= 0;
            const inWatchlist = watchlistSet.has(item.symbol.toUpperCase());

            return (
              <div
                key={`${item.exchange}_${item.symbol}`}
                className="tv-modal-item"
                style={{
                  padding: '10px 18px',
                  gap: 10,
                  backgroundColor: isSelected ? '#1e222d' : undefined,
                  borderBottom: '1px solid rgba(42, 46, 57, 0.55)',
                }}
                onClick={() => {
                  registerDynamicSymbol(item);
                  onSelectSymbol(item);
                  onClose();
                }}
              >
                {/* Left: Logo + Symbol + Description + Type Tag */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1 }}>
                  <SymbolLogo symbol={item} size={32} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: '#d1d4dc',
                          letterSpacing: 0.1,
                        }}
                      >
                        {renderHighlightedSymbol(item.symbol, cleanedSym)}
                      </span>
                      <button
                        onClick={(e) => toggleWatchlistItem(e, item)}
                        title={
                          inWatchlist
                            ? `Remove ${item.symbol} from Watchlist`
                            : `Add ${item.symbol} to Watchlist`
                        }
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 20,
                          height: 20,
                          borderRadius: 4,
                          border: 'none',
                          cursor: 'pointer',
                          color: inWatchlist ? '#089981' : '#787b86',
                          backgroundColor: inWatchlist
                            ? 'rgba(8, 153, 129, 0.15)'
                            : 'rgba(120, 123, 134, 0.12)',
                          flexShrink: 0,
                        }}
                      >
                        {inWatchlist ? <Check size={12} /> : <Plus size={12} />}
                      </button>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginTop: 2,
                        minWidth: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          color: '#787b86',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.name}
                      </span>
                      <span
                        style={{
                          flexShrink: 0,
                          fontSize: 9.5,
                          fontWeight: 600,
                          letterSpacing: 0.3,
                          color: '#9598a1',
                          backgroundColor: '#2a2e39',
                          padding: '1px 5px',
                          borderRadius: 3,
                        }}
                      >
                        {getTypeBadge(item)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Price + Exchange Name + Exchange Logo */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    flexShrink: 0,
                  }}
                >
                  <div style={{ textAlign: 'right' }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 12.5,
                        fontFamily: 'var(--tv-mono-font)',
                        color: '#d1d4dc',
                      }}
                    >
                      {formatSymbolPrice(item)}
                    </div>
                    <div
                      className={isUp ? 'up' : 'down'}
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        fontFamily: 'var(--tv-mono-font)',
                      }}
                    >
                      {isUp ? '+' : ''}
                      {item.change24h}%
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 7,
                      minWidth: 76,
                      justifyContent: 'flex-end',
                    }}
                  >
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        color: item.exchange === 'CRYPTOCAP' ? '#f59e0b' : '#9598a1',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.exchange}
                    </span>
                    <ExchangeLogo exchange={item.exchange} size={18} />
                  </div>
                </div>
              </div>
            );
          })}

          {/* Dynamic Custom TradingView Ticker Fallback */}
          {cleanedSym.length >= 2 && !hasExactMatch && (
            <div
              className="tv-modal-item"
              style={{
                padding: '10px 18px',
                borderTop: filteredSymbols.length > 0 ? '1px dashed #2a2e39' : undefined,
                backgroundColor: 'rgba(41, 98, 255, 0.08)',
              }}
              onClick={() => {
                const custom = createCustomMarketSymbol(search);
                registerDynamicSymbol(custom);
                onSelectSymbol(custom);
                onClose();
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: '50%',
                    backgroundColor: 'rgba(41, 98, 255, 0.18)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 14,
                    color: '#2962ff',
                    border: '1px solid #2962ff',
                  }}
                >
                  +
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>{cleanedSym}</span>
                    <span
                      style={{
                        fontSize: 10,
                        backgroundColor: '#2962ff',
                        padding: '1px 6px',
                        borderRadius: 3,
                        color: '#ffffff',
                        fontWeight: 600,
                      }}
                    >
                      OPEN CUSTOM SYMBOL
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#787b86', marginTop: 2 }}>
                    Load real-time chart for "{search.trim().toUpperCase()}"
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: '#2962ff', fontWeight: 600 }}>Open →</div>
            </div>
          )}

          {filteredSymbols.length > visibleCount && (
            <div style={{ padding: '12px 18px', textAlign: 'center', borderBottom: '1px solid rgba(42, 46, 57, 0.55)' }}>
              <button
                onClick={() => setVisibleCount((c) => c + 100)}
                style={{
                  background: '#2a2e39',
                  color: '#d1d4dc',
                  border: 'none',
                  borderRadius: 9999,
                  padding: '6px 18px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Show more ({filteredSymbols.length - visibleCount} remaining)
              </button>
            </div>
          )}

          {filteredSymbols.length === 0 && cleanedSym.length < 2 && (
            <div style={{ padding: 32, textAlign: 'center', color: '#787b86', fontSize: 13 }}>
              No symbols match your filter. Try clearing the source or sector filter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
