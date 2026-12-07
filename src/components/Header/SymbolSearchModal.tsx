import React, { useState, useEffect } from 'react';
import { Search, X, TrendingUp, DollarSign, Globe, BarChart2, Coins, Landmark, Fuel, Zap, Plus, Check } from 'lucide-react';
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
  const [watchlistSet, setWatchlistSet] = useState<Set<string>>(() => new Set(getSavedWatchlistSymbols().map((s) => s.toUpperCase())));
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleSymbolsUpdated = () => {
      setTick((t) => t + 1);
    };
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
  const availableExchanges = Array.from(new Set(rawFiltered.map((s) => s.exchange.toUpperCase()))).sort();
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

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div
        className="tv-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 680,
          maxWidth: '100vw',
          maxHeight: '90dvh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className="tv-modal-header" style={{ flexShrink: 0 }}>
          <div className="tv-modal-title">Symbol Search</div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="tv-modal-search" style={{ flexShrink: 0 }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: 10,
                color: 'var(--tv-text-secondary)',
              }}
            />
            <input
              type="text"
              className="tv-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search symbol (e.g. BTC.D, USDT.D, TOTAL, AAPL, EURUSD, ES1!, CRYPTOCAP:ETH.D)..."
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleOpenCustomOrTop();
                }
              }}
            />
          </div>
        </div>

        {/* Category Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            padding: '8px 18px',
            borderBottom: '1px solid var(--tv-border)',
            overflowX: 'auto',
            flexShrink: 0,
            scrollbarWidth: 'thin',
          }}
        >
          {(
            [
              ['all', 'All', null],
              ['perps', 'Perpetual Futures (.P)', <Zap size={13} color="#ff9800" />],
              ['crypto', 'Crypto & Dominance', <Coins size={13} />],
              ['stocks', 'Stocks & ETFs', <BarChart2 size={13} />],
              ['forex', 'Forex', <DollarSign size={13} />],
              ['indices', 'Indices', <Globe size={13} />],
              ['futures', 'Futures & Metals', <Fuel size={13} />],
              ['bonds', 'Bonds', <Landmark size={13} />],
              ['economy', 'Economy', <TrendingUp size={13} />],
            ] as const
          ).map(([tab, label, icon]) => (
            <button
              key={tab}
              className={`tv-btn ${activeTab === tab ? 'active' : ''}`}
              style={{ fontSize: 11, padding: '3px 8px', gap: 4, flexShrink: 0, whiteSpace: 'nowrap' }}
              onClick={() => {
                setActiveTab(tab as MarketCategory);
                setSelectedExchange('ALL');
                setSelectedSector('ALL');
              }}
            >
              {icon}
              {label}
            </button>
          ))}
        </div>

        {/* Source / Exchange & Sector Filters */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '7px 18px',
            borderBottom: '1px solid var(--tv-border)',
            backgroundColor: 'var(--tv-bg-primary)',
            overflowX: 'auto',
            flexShrink: 0,
            scrollbarWidth: 'thin',
          }}
        >
          <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--tv-text-secondary)', flexShrink: 0 }}>
            Source:
          </span>
          <button
            className={`tv-btn ${selectedExchange === 'ALL' ? 'active' : ''}`}
            style={{ fontSize: 10.5, padding: '2px 8px', flexShrink: 0 }}
            onClick={() => setSelectedExchange('ALL')}
          >
            All ({rawFiltered.length})
          </button>
          {availableExchanges.map((ex) => (
            <button
              key={ex}
              className={`tv-btn ${selectedExchange === ex ? 'active' : ''}`}
              style={{ fontSize: 10.5, padding: '2px 8px', gap: 4, flexShrink: 0 }}
              onClick={() => setSelectedExchange((prev) => (prev === ex ? 'ALL' : ex))}
            >
              <ExchangeLogo exchange={ex} size={11} />
              <span>{ex}</span>
            </button>
          ))}
          {availableSectors.length > 1 && (
            <select
              className="tv-input"
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              title="Filter by Sector"
              style={{
                marginLeft: 'auto',
                height: 24,
                fontSize: 10.5,
                padding: '0 6px',
                width: 'auto',
                maxWidth: 160,
                flexShrink: 0,
              }}
            >
              <option value="ALL">All Sectors</option>
              {availableSectors.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Symbol List */}
        <div
          className="tv-modal-list"
          style={{ flex: 1, minHeight: 0, maxHeight: 'none', overflowY: 'auto' }}
        >
          {filteredSymbols.map((item) => {
            const isSelected =
              item.symbol === currentSymbol.symbol &&
              item.exchange.toUpperCase() === currentSymbol.exchange.toUpperCase();
            const isUp = item.change24h >= 0;

            return (
              <div
                key={`${item.exchange}_${item.symbol}`}
                className="tv-modal-item"
                style={{
                  backgroundColor: isSelected ? 'var(--tv-bg-tertiary)' : undefined,
                }}
                onClick={() => {
                  registerDynamicSymbol(item);
                  onSelectSymbol(item);
                  onClose();
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <SymbolLogo symbol={item} size={32} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontWeight: 700, fontSize: 14 }}>{item.symbol}</span>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 10,
                          backgroundColor: 'var(--tv-bg-primary)',
                          padding: '1px 6px',
                          borderRadius: 4,
                          color: item.exchange === 'CRYPTOCAP' ? '#f59e0b' : 'var(--tv-text-secondary)',
                          fontWeight: item.exchange === 'CRYPTOCAP' ? 700 : 600,
                        }}
                      >
                        <ExchangeLogo exchange={item.exchange} size={12} />
                        <span>{item.exchange}</span>
                      </span>
                      {item.sector && (
                        <span
                          style={{
                            fontSize: 10,
                            color: 'var(--tv-text-secondary)',
                          }}
                        >
                          • {item.sector}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)' }}>
                      {item.name}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 600, fontSize: 13, fontFamily: 'var(--tv-mono-font)' }}>
                      {formatSymbolPrice(item)}
                    </div>
                    <div
                      className={isUp ? 'up' : 'down'}
                      style={{ fontSize: 12, fontWeight: 600, fontFamily: 'var(--tv-mono-font)' }}
                    >
                      {isUp ? '+' : ''}
                      {item.change24h}%
                    </div>
                  </div>
                  <button
                    className="tv-btn tv-btn-icon"
                    onClick={(e) => toggleWatchlistItem(e, item)}
                    title={
                      watchlistSet.has(item.symbol.toUpperCase())
                        ? `Remove ${item.symbol} from Watchlist`
                        : `Add ${item.symbol} to Watchlist`
                    }
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 4,
                      border: '1px solid var(--tv-border)',
                      color: watchlistSet.has(item.symbol.toUpperCase()) ? '#089981' : 'var(--tv-text-secondary)',
                      backgroundColor: watchlistSet.has(item.symbol.toUpperCase())
                        ? 'rgba(8, 153, 129, 0.14)'
                        : 'transparent',
                    }}
                  >
                    {watchlistSet.has(item.symbol.toUpperCase()) ? <Check size={13} /> : <Plus size={13} />}
                  </button>
                </div>
              </div>
            );
          })}

          {/* Dynamic Custom TradingView Ticker Fallback */}
          {cleanedSym.length >= 2 && !hasExactMatch && (
            <div
              className="tv-modal-item"
              style={{
                borderTop: filteredSymbols.length > 0 ? '1px dashed var(--tv-border)' : undefined,
                backgroundColor: 'rgba(41, 98, 255, 0.06)',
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
                    width: 34,
                    height: 34,
                    borderRadius: 6,
                    backgroundColor: 'rgba(41, 98, 255, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 11,
                    color: 'var(--tv-accent)',
                    border: '1px solid var(--tv-accent)',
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
                        backgroundColor: 'var(--tv-accent)',
                        padding: '1px 6px',
                        borderRadius: 3,
                        color: '#ffffff',
                        fontWeight: 600,
                      }}
                    >
                      OPEN CUSTOM SYMBOL
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)' }}>
                    Load chart for TradingView ticker "{search.trim().toUpperCase()}"
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
