import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Plus,
  TrendingUp,
  TrendingDown,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  X,
  Check,
  RotateCcw,
  Flag,
  ChevronDown,
} from 'lucide-react';
import { MarketCategory, MarketSymbol } from '../../types';
import {
  COMPREHENSIVE_SYMBOLS,
  createCustomMarketSymbol,
  formatSymbolPrice,
  parseTradingViewQuery,
  registerDynamicSymbol,
  searchAllMarketSymbols,
} from '../../services/dataFeed';
import { SymbolLogo } from '../Common/SymbolLogo';
import { useLanguage } from '../../i18n/LanguageContext';

interface WatchlistProps {
  currentSymbol: MarketSymbol;
  onSelectSymbol: (symbol: MarketSymbol) => void;
}

export type WatchlistSortKey = 'default' | 'symbol' | 'price' | 'change24h' | 'category';
export type SortDirection = 'asc' | 'desc';

interface SortConfig {
  key: WatchlistSortKey;
  dir: SortDirection;
}

const WATCHLIST_STORAGE_KEY = 'tv_watchlist_symbols_v1';
const WATCHLIST_SORT_KEY = 'tv_watchlist_sort_v1';
const WATCHLIST_CATEGORY_KEY = 'tv_watchlist_category_v1';
const WATCHLIST_FLAGS_KEY = 'tv_watchlist_flags_v1';
const WATCHLIST_LISTS_KEY = 'tv_watchlist_lists_v1';
const WATCHLIST_ACTIVE_LIST_KEY = 'tv_active_watchlist_id_v1';

export type FlagColor = 'none' | 'red' | 'blue' | 'green' | 'orange' | 'purple';

const FLAG_HEX: Record<FlagColor, string> = {
  none: 'transparent',
  red: '#f23645',
  blue: '#2962ff',
  green: '#089981',
  orange: '#ff9800',
  purple: '#ab47bc',
};

const FLAG_CYCLE: FlagColor[] = ['none', 'red', 'blue', 'green', 'orange', 'purple'];

interface NamedWatchlist {
  id: string;
  name: string;
  symbols: string[];
}

function MiniSparkline({ symbol, isUp }: { symbol: string; isUp: boolean }) {
  const color = isUp ? '#089981' : '#f23645';
  const points = useMemo(() => {
    let seed = symbol.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    const vals: string[] = [];
    let y = isUp ? 14 : 6;
    for (let i = 0; i < 12; i++) {
      seed = (seed * 9301 + 49297) % 233280;
      const d = (seed / 233280 - (isUp ? 0.42 : 0.58)) * 4;
      y = Math.max(2, Math.min(18, y - d));
      vals.push(`${(i * (42 / 11)).toFixed(1)},${y.toFixed(1)}`);
    }
    return vals.join(' ');
  }, [symbol, isUp]);

  return (
    <svg width="32" height="18" viewBox="0 0 42 20" style={{ flexShrink: 0, opacity: 0.9, marginRight: 4 }}>
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

const WATCHLIST_CATEGORIES: { id: MarketCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'crypto', label: 'Crypto' },
  { id: 'perps', label: 'Perps' },
  { id: 'stocks', label: 'Stocks' },
  { id: 'forex', label: 'Forex' },
  { id: 'indices', label: 'Indices' },
  { id: 'futures', label: 'Futures' },
  { id: 'bonds', label: 'Bonds' },
  { id: 'economy', label: 'Economy' },
];

export function getSavedWatchlistSymbols(): string[] {
  try {
    const saved = localStorage.getItem(WATCHLIST_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {}
  return [];
}

export function saveWatchlistSymbols(symbols: string[]) {
  try {
    localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(symbols));
    window.dispatchEvent(new CustomEvent('tv_watchlist_updated', { detail: symbols }));
  } catch {}
}

export const Watchlist: React.FC<WatchlistProps> = ({ currentSymbol, onSelectSymbol }) => {
  const { tr } = useLanguage();
  const [watchlistOrder, setWatchlistOrder] = useState<string[]>(() => getSavedWatchlistSymbols());
  const [, setLiveTick] = useState(0);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<MarketCategory>(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_CATEGORY_KEY) as MarketCategory | null;
      if (saved && WATCHLIST_CATEGORIES.some((c) => c.id === saved)) return saved;
    } catch {}
    return 'all';
  });
  const [hoveredSymbol, setHoveredSymbol] = useState<string | null>(null);
  const [symbolFlags, setSymbolFlags] = useState<Record<string, FlagColor>>(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_FLAGS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });
  const [flagFilter, setFlagFilter] = useState<FlagColor>('none');
  const [namedLists, setNamedLists] = useState<NamedWatchlist[]>(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_LISTS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'main', name: 'Main Watchlist', symbols: [] },
      { id: 'us_tech', name: 'US Tech & AI', symbols: ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META', 'TSLA', 'AMD'] },
      { id: 'india_nse', name: 'India NSE', symbols: ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'SBIN'] },
      { id: 'fx_gold', name: 'Forex & Gold', symbols: ['EURUSD', 'GBPUSD', 'USDJPY', 'XAUUSD', 'USDINR'] },
    ];
  });
  const [activeListId, setActiveListId] = useState<string>(() => {
    try {
      return localStorage.getItem(WATCHLIST_ACTIVE_LIST_KEY) || 'main';
    } catch {
      return 'main';
    }
  });
  const [isListMenuOpen, setIsListMenuOpen] = useState(false);
  const listMenuRef = useRef<HTMLDivElement | null>(null);

  const selectWatchlist = (id: string) => {
    setActiveListId(id);
    setIsListMenuOpen(false);
    try {
      localStorage.setItem(WATCHLIST_ACTIVE_LIST_KEY, id);
    } catch {}
  };

  const handleRenameList = (e: React.MouseEvent, id: string, currentName: string) => {
    e.stopPropagation();
    const nextName = window.prompt('Rename Watchlist:', currentName);
    if (!nextName || !nextName.trim()) return;
    const next = namedLists.map((l) => (l.id === id ? { ...l, name: nextName.trim() } : l));
    setNamedLists(next);
    try {
      localStorage.setItem(WATCHLIST_LISTS_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleDeleteList = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (id === 'main') return;
    const next = namedLists.filter((l) => l.id !== id);
    setNamedLists(next);
    if (activeListId === id) selectWatchlist('main');
    try {
      localStorage.setItem(WATCHLIST_LISTS_KEY, JSON.stringify(next));
    } catch {}
  };

  const cycleSymbolFlag = (sym: string) => {
    const upper = sym.toUpperCase();
    setSymbolFlags((prev) => {
      const current = prev[upper] || 'none';
      const nextColor = FLAG_CYCLE[(FLAG_CYCLE.indexOf(current) + 1) % FLAG_CYCLE.length];
      const next = { ...prev, [upper]: nextColor };
      if (nextColor === 'none') delete next[upper];
      try {
        localStorage.setItem(WATCHLIST_FLAGS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleCreateCustomList = () => {
    const name = window.prompt('New Watchlist Name:');
    if (!name || !name.trim()) return;
    const id = `list_${Date.now()}`;
    const next = [...namedLists, { id, name: name.trim(), symbols: [currentSymbol.symbol] }];
    setNamedLists(next);
    setActiveListId(id);
    setIsListMenuOpen(false);
    try {
      localStorage.setItem(WATCHLIST_LISTS_KEY, JSON.stringify(next));
    } catch {}
  };

  // Sort state (persisted)
  const [sortConfig, setSortConfig] = useState<SortConfig>(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_SORT_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { key: 'default', dir: 'asc' };
  });
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);

  // Add Symbol to Watchlist Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addSearch, setAddSearch] = useState('');

  // Sync watchlists to native Android Home Screen Widget when running in Android APK
  useEffect(() => {
    try {
      const bridge = (window as any).TradeScreenerWidget;
      if (bridge && typeof bridge.syncWatchlists === 'function') {
        bridge.syncWatchlists(
          JSON.stringify({
            main: watchlistOrder,
            lists: namedLists,
          })
        );
      }
    } catch {}
  }, [watchlistOrder, namedLists]);

  // Keep watchlist prices up-to-date with 1-second live ticker synchronization
  useEffect(() => {
    const handleSymbolsUpdated = () => {
      setLiveTick((t) => (t + 1) % 1000000);
    };
    const handleWatchlistUpdated = () => {
      setWatchlistOrder(getSavedWatchlistSymbols());
    };
    window.addEventListener('tv_symbols_updated', handleSymbolsUpdated);
    window.addEventListener('tv_watchlist_updated', handleWatchlistUpdated);
    return () => {
      window.removeEventListener('tv_symbols_updated', handleSymbolsUpdated);
      window.removeEventListener('tv_watchlist_updated', handleWatchlistUpdated);
    };
  }, []);

  // Close sort & list dropdowns on outside click
  useEffect(() => {
    if (!isSortMenuOpen && !isListMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (isSortMenuOpen && sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setIsSortMenuOpen(false);
      }
      if (isListMenuOpen && listMenuRef.current && !listMenuRef.current.contains(e.target as Node)) {
        setIsListMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isSortMenuOpen, isListMenuOpen]);

  const updateCategory = (cat: MarketCategory) => {
    setActiveCategory(cat);
    try {
      localStorage.setItem(WATCHLIST_CATEGORY_KEY, cat);
    } catch {}
  };

  const updateSort = (next: SortConfig) => {
    setSortConfig(next);
    try {
      localStorage.setItem(WATCHLIST_SORT_KEY, JSON.stringify(next));
    } catch {}
    setIsSortMenuOpen(false);
  };

  const handleHeaderSort = (colKey: WatchlistSortKey) => {
    if (sortConfig.key !== colKey) {
      updateSort({ key: colKey, dir: colKey === 'symbol' ? 'asc' : 'desc' });
    } else if (
      (colKey === 'symbol' && sortConfig.dir === 'asc') ||
      (colKey !== 'symbol' && sortConfig.dir === 'desc')
    ) {
      updateSort({ key: colKey, dir: sortConfig.dir === 'asc' ? 'desc' : 'asc' });
    } else {
      updateSort({ key: 'default', dir: 'asc' });
    }
  };

  const activeSymbolList = useMemo(() => {
    if (activeListId === 'main') return watchlistOrder;
    const foundList = namedLists.find((l) => l.id === activeListId);
    return foundList ? foundList.symbols : watchlistOrder;
  }, [activeListId, namedLists, watchlistOrder]);

  const handleAddToWatchlist = (item: MarketSymbol) => {
    registerDynamicSymbol(item);
    const upper = item.symbol.toUpperCase();
    if (activeListId === 'main') {
      const exists = watchlistOrder.some((s) => s.toUpperCase() === upper);
      if (!exists) {
        const next = [item.symbol, ...watchlistOrder];
        setWatchlistOrder(next);
        saveWatchlistSymbols(next);
      }
    } else {
      const nextLists = namedLists.map((l) => {
        if (l.id !== activeListId) return l;
        if (l.symbols.some((s) => s.toUpperCase() === upper)) return l;
        return { ...l, symbols: [item.symbol, ...l.symbols] };
      });
      setNamedLists(nextLists);
      try { localStorage.setItem(WATCHLIST_LISTS_KEY, JSON.stringify(nextLists)); } catch {}
    }
  };

  const handleRemoveFromWatchlist = (symbolName: string) => {
    const upper = symbolName.toUpperCase();
    if (activeListId === 'main') {
      const next = watchlistOrder.filter((s) => s.toUpperCase() !== upper);
      setWatchlistOrder(next);
      saveWatchlistSymbols(next);
    } else {
      const nextLists = namedLists.map((l) =>
        l.id === activeListId
          ? { ...l, symbols: l.symbols.filter((s) => s.toUpperCase() !== upper) }
          : l
      );
      setNamedLists(nextLists);
      try { localStorage.setItem(WATCHLIST_LISTS_KEY, JSON.stringify(nextLists)); } catch {}
    }
  };

  const handleResetDefaultWatchlist = () => {
    const allDefaults = COMPREHENSIVE_SYMBOLS.map((s) => s.symbol);
    setWatchlistOrder(allDefaults);
    saveWatchlistSymbols(allDefaults);
    updateSort({ key: 'default', dir: 'asc' });
  };

  // Resolve watchlist MarketSymbol items preserving order
  const watchlistItems = useMemo(() => {
    const map = new Map<string, MarketSymbol>();
    for (const s of COMPREHENSIVE_SYMBOLS) {
      map.set(s.symbol.toUpperCase(), s);
    }
    const items: MarketSymbol[] = [];
    for (const symStr of activeSymbolList) {
      const clean = symStr.toUpperCase();
      const found = map.get(clean) || map.get(clean.replace(/\.NS$/i, ''));
      if (found) items.push(found);
    }
    return items;
  }, [activeSymbolList, /* liveTick intentionally triggers live re-read */ COMPREHENSIVE_SYMBOLS.length]);

  // Filter + Sort
  const displayedItems = useMemo(() => {
    const q = search.trim().toLowerCase();

    const filtered = watchlistItems.filter((s) => {
      if (flagFilter !== 'none' && (symbolFlags[s.symbol.toUpperCase()] || 'none') !== flagFilter) {
        return false;
      }
      const matchesCat =
        activeCategory === 'all' ||
        s.category === activeCategory ||
        (s.altCategories && s.altCategories.includes(activeCategory));
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.exchange.toLowerCase().includes(q)
      );
    });

    if (sortConfig.key === 'default') return filtered;

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortConfig.key === 'symbol') {
        cmp = a.symbol.localeCompare(b.symbol);
      } else if (sortConfig.key === 'price') {
        cmp = a.price - b.price;
      } else if (sortConfig.key === 'change24h') {
        cmp = a.change24h - b.change24h;
      } else if (sortConfig.key === 'category') {
        cmp = a.category.localeCompare(b.category) || a.symbol.localeCompare(b.symbol);
      }
      return sortConfig.dir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [watchlistItems, search, activeCategory, sortConfig, namedLists, activeListId, flagFilter, symbolFlags]);

  const watchlistSet = useMemo(
    () => new Set(watchlistOrder.map((s) => s.toUpperCase())),
    [watchlistOrder]
  );

  const isCurrentInWatchlist = watchlistSet.has(currentSymbol.symbol.toUpperCase());

  const addModalResults = isAddModalOpen ? searchAllMarketSymbols(addSearch, 'all') : [];
  const { symQuery: addParsedSym } = parseTradingViewQuery(addSearch);
  const cleanAddSym = addParsedSym.trim().toUpperCase();
  const hasExactAddMatch =
    cleanAddSym.length >= 2 &&
    addModalResults.some((s) => s.symbol.toUpperCase() === cleanAddSym);

  const renderSortArrow = (key: WatchlistSortKey) => {
    if (sortConfig.key !== key) return null;
    return sortConfig.dir === 'asc' ? (
      <ArrowUp size={10} style={{ color: 'var(--tv-accent)' }} />
    ) : (
      <ArrowDown size={10} style={{ color: 'var(--tv-accent)' }} />
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      {/* Header & Controls */}
      <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--tv-border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <div ref={listMenuRef} style={{ display: 'flex', alignItems: 'center', gap: 6, position: 'relative' }}>
            <button
              className="tv-btn"
              onClick={() => setIsListMenuOpen((prev) => !prev)}
              style={{
                padding: '2px 6px',
                height: 24,
                fontSize: 12.5,
                fontWeight: 700,
                gap: 4,
              }}
              title="Switch Watchlist"
            >
              <span>{namedLists.find((l) => l.id === activeListId)?.name || 'Watchlist'}</span>
              <ChevronDown size={12} />
            </button>
            <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)' }}>
              ({displayedItems.length})
            </span>

            {isListMenuOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: 4,
                  width: 190,
                  backgroundColor: 'var(--tv-bg-secondary)',
                  border: '1px solid var(--tv-border)',
                  borderRadius: 6,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
                  zIndex: 1000,
                  padding: 4,
                }}
              >
                {namedLists.map((list) => {
                  const count = list.id === 'main' ? watchlistOrder.length : list.symbols.length;
                  return (
                    <div
                      key={list.id}
                      className={`tv-menu-item ${activeListId === list.id ? 'active' : ''}`}
                      style={{
                        padding: '6px 8px',
                        borderRadius: 4,
                        fontSize: 12,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                      onClick={() => selectWatchlist(list.id)}
                    >
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                        {list.name} <span style={{ opacity: 0.55, fontSize: 10 }}>({count})</span>
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                        {activeListId === list.id && <Check size={12} color="var(--tv-accent)" />}
                        {list.id !== 'main' && (
                          <>
                            <button
                              onClick={(e) => handleRenameList(e, list.id, list.name)}
                              title="Rename Watchlist"
                              style={{ background: 'transparent', border: 'none', color: 'var(--tv-text-secondary)', cursor: 'pointer', padding: '0 2px', fontSize: 10 }}
                            >
                              ✎
                            </button>
                            <button
                              onClick={(e) => handleDeleteList(e, list.id)}
                              title="Delete Watchlist"
                              style={{ background: 'transparent', border: 'none', color: 'var(--tv-red)', cursor: 'pointer', padding: '0 2px', fontSize: 11 }}
                            >
                              ×
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div style={{ height: 1, backgroundColor: 'var(--tv-border)', margin: '4px 0' }} />
                <div
                  className="tv-menu-item"
                  style={{ padding: '6px 8px', borderRadius: 4, fontSize: 12, cursor: 'pointer', color: 'var(--tv-accent)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                  onClick={handleCreateCustomList}
                >
                  <Plus size={12} />
                  <span>Create New List</span>
                </div>
                <div style={{ padding: '6px 8px 4px', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)' }}>Flag:</span>
                  {FLAG_CYCLE.map((fc) => (
                    <button
                      key={fc}
                      onClick={() => {
                        setFlagFilter(fc);
                        setIsListMenuOpen(false);
                      }}
                      title={fc === 'none' ? 'All Flags' : `Filter ${fc} flag`}
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '50%',
                        border: flagFilter === fc ? '2px solid #fff' : '1px solid var(--tv-border)',
                        backgroundColor: fc === 'none' ? 'var(--tv-bg-tertiary)' : FLAG_HEX[fc],
                        cursor: 'pointer',
                        padding: 0,
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {/* Quick-Add Current Symbol if removed */}
            {!isCurrentInWatchlist && (
              <button
                className="tv-btn"
                style={{
                  height: 22,
                  padding: '0 6px',
                  fontSize: 10,
                  gap: 3,
                  color: 'var(--tv-accent)',
                  borderColor: 'var(--tv-accent)',
                }}
                onClick={() => handleAddToWatchlist(currentSymbol)}
                title={`Add ${currentSymbol.symbol} to Watchlist`}
              >
                <Plus size={11} />
                <span>{currentSymbol.symbol}</span>
              </button>
            )}

            {/* Sort Dropdown Button */}
            <div style={{ position: 'relative' }} ref={sortMenuRef}>
              <button
                className={`tv-btn tv-btn-icon ${sortConfig.key !== 'default' ? 'active' : ''}`}
                style={{
                  width: 24,
                  height: 24,
                  color: sortConfig.key !== 'default' ? 'var(--tv-accent)' : undefined,
                }}
                onClick={() => setIsSortMenuOpen(!isSortMenuOpen)}
                title="Sort Watchlist"
              >
                <ArrowUpDown size={13} />
              </button>

              {isSortMenuOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: 4,
                    width: 195,
                    backgroundColor: 'var(--tv-bg-secondary)',
                    border: '1px solid var(--tv-border)',
                    borderRadius: 6,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
                    zIndex: 1000,
                    padding: 4,
                  }}
                >
                  <div style={{ padding: '4px 8px', fontSize: 10, fontWeight: 700, color: 'var(--tv-text-secondary)', textTransform: 'uppercase' }}>
                    Sort By
                  </div>
                  {(
                    [
                      { key: 'default', dir: 'asc', label: 'Default Order' },
                      { key: 'symbol', dir: 'asc', label: 'Symbol (A → Z)' },
                      { key: 'symbol', dir: 'desc', label: 'Symbol (Z → A)' },
                      { key: 'change24h', dir: 'desc', label: 'Change % (Top Gainers)' },
                      { key: 'change24h', dir: 'asc', label: 'Change % (Top Losers)' },
                      { key: 'price', dir: 'desc', label: 'Last Price (High → Low)' },
                      { key: 'price', dir: 'asc', label: 'Last Price (Low → High)' },
                      { key: 'category', dir: 'asc', label: 'Asset Category' },
                    ] as const
                  ).map((opt) => {
                    const isActive = sortConfig.key === opt.key && sortConfig.dir === opt.dir;
                    return (
                      <div
                        key={`${opt.key}_${opt.dir}`}
                        onClick={() => updateSort({ key: opt.key, dir: opt.dir })}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '6px 8px',
                          borderRadius: 4,
                          fontSize: 11,
                          cursor: 'pointer',
                          backgroundColor: isActive ? 'rgba(41, 98, 255, 0.14)' : 'transparent',
                          color: isActive ? 'var(--tv-accent)' : 'var(--tv-text-primary)',
                          fontWeight: isActive ? 600 : 400,
                        }}
                      >
                        <span>{opt.label}</span>
                        {isActive && <Check size={12} />}
                      </div>
                    );
                  })}

                  <div style={{ height: 1, backgroundColor: 'var(--tv-border)', margin: '4px 0' }} />
                  <div
                    onClick={() => {
                      handleResetDefaultWatchlist();
                      setIsSortMenuOpen(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '6px 8px',
                      borderRadius: 4,
                      fontSize: 11,
                      cursor: 'pointer',
                      color: 'var(--tv-text-secondary)',
                    }}
                  >
                    <RotateCcw size={12} />
                    <span>Reset All Symbols</span>
                  </div>
                </div>
              )}
            </div>

            {/* Add Symbol Button (+) */}
            <button
              className="tv-btn tv-btn-icon"
              style={{
                width: 24,
                height: 24,
                color: 'var(--tv-text-primary)',
              }}
              onClick={() => {
                setAddSearch('');
                setIsAddModalOpen(true);
              }}
              title="Add Symbol to Watchlist"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>

        {/* Filter Search */}
        <div style={{ position: 'relative' }}>
          <Search
            size={14}
            style={{ position: 'absolute', left: 8, top: 7, color: 'var(--tv-text-secondary)' }}
          />
          <input
            type="text"
            className="tv-input"
            style={{ height: 28, fontSize: 12, paddingLeft: 28, paddingRight: search ? 24 : 8 }}
            placeholder="Filter watchlist..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{
                position: 'absolute',
                right: 6,
                top: 6,
                background: 'transparent',
                border: 'none',
                color: 'var(--tv-text-secondary)',
                cursor: 'pointer',
                padding: 2,
              }}
              title="Clear filter"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            marginTop: 8,
            overflowX: 'auto',
            paddingBottom: 2,
            scrollbarWidth: 'none',
          }}
        >
          {WATCHLIST_CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => updateCategory(cat.id)}
                style={{
                  flexShrink: 0,
                  padding: '3px 8px',
                  fontSize: 10.5,
                  fontWeight: isActive ? 600 : 500,
                  borderRadius: 12,
                  border: isActive ? '1px solid var(--tv-accent)' : '1px solid var(--tv-border-subtle)',
                  backgroundColor: isActive ? 'rgba(41, 98, 255, 0.16)' : 'transparent',
                  color: isActive ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                  cursor: 'pointer',
                  transition: 'all 0.12s ease',
                }}
                title={`Filter by ${cat.label}`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Clickable Sortable Table Headers */}
      <div
        style={{
          display: 'flex',
          padding: '6px 12px',
          fontSize: 11,
          color: 'var(--tv-text-secondary)',
          borderBottom: '1px solid var(--tv-border-subtle)',
          userSelect: 'none',
        }}
      >
        <div
          style={{
            flex: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            cursor: 'pointer',
            color: sortConfig.key === 'symbol' ? 'var(--tv-accent)' : undefined,
            fontWeight: sortConfig.key === 'symbol' ? 700 : 500,
          }}
          onClick={() => handleHeaderSort('symbol')}
          title="Sort by Symbol"
        >
          <span>{tr('symbol')}</span>
          {renderSortArrow('symbol')}
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 3,
            cursor: 'pointer',
            color: sortConfig.key === 'price' ? 'var(--tv-accent)' : undefined,
            fontWeight: sortConfig.key === 'price' ? 700 : 500,
          }}
          onClick={() => handleHeaderSort('price')}
          title="Sort by Last Price"
        >
          {renderSortArrow('price')}
          <span>{tr('lastPrice')}</span>
        </div>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 3,
            cursor: 'pointer',
            color: sortConfig.key === 'change24h' ? 'var(--tv-accent)' : undefined,
            fontWeight: sortConfig.key === 'change24h' ? 700 : 500,
          }}
          onClick={() => handleHeaderSort('change24h')}
          title="Sort by Change %"
        >
          {renderSortArrow('change24h')}
          <span>{tr('chgPct')}</span>
        </div>
      </div>

      {/* Watchlist Rows */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {displayedItems.length === 0 ? (
          <div style={{ padding: 20, textAlign: 'center', color: 'var(--tv-text-secondary)', fontSize: 12 }}>
            <div>No matching symbols in Watchlist.</div>
            <button
              className="tv-btn tv-btn-primary"
              style={{ marginTop: 10, fontSize: 11, padding: '4px 10px' }}
              onClick={() => {
                setAddSearch(search);
                setIsAddModalOpen(true);
              }}
            >
              <Plus size={12} /> Add Symbol
            </button>
          </div>
        ) : (
          displayedItems.map((item) => {
            const isSelected = item.symbol === currentSymbol.symbol;
            const isUp = item.change24h >= 0;
            const isHovered = hoveredSymbol === item.symbol;

            const itemFlag = symbolFlags[item.symbol.toUpperCase()] || 'none';
            return (
              <div
                key={item.symbol}
                className={`tv-watchlist-row ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelectSymbol(item)}
                onMouseEnter={() => setHoveredSymbol(item.symbol)}
                onMouseLeave={() => setHoveredSymbol((prev) => (prev === item.symbol ? null : prev))}
                style={{ position: 'relative' }}
              >
                <div style={{ flex: 1.5, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      cycleSymbolFlag(item.symbol);
                    }}
                    title="Click to cycle color flag"
                    style={{
                      background: 'transparent',
                      border: 'none',
                      padding: 2,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      color: itemFlag === 'none' ? 'rgba(255,255,255,0.22)' : FLAG_HEX[itemFlag],
                      flexShrink: 0,
                    }}
                  >
                    <Flag size={11} fill={itemFlag === 'none' ? 'none' : FLAG_HEX[itemFlag]} />
                  </button>
                  <SymbolLogo symbol={item} size={26} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {item.symbol}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--tv-text-secondary)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                      {item.name || item.exchange}
                    </div>
                  </div>
                </div>

                <MiniSparkline symbol={item.symbol} isUp={isUp} />

                <div style={{ flex: 0.9, textAlign: 'right', fontFamily: 'var(--tv-mono-font)', fontSize: 12 }}>
                  {formatSymbolPrice(item)}
                </div>

                <div
                  className={isUp ? 'up' : 'down'}
                  style={{
                    flex: 1,
                    textAlign: 'right',
                    fontFamily: 'var(--tv-mono-font)',
                    fontSize: 12,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 2,
                  }}
                >
                  {isHovered ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFromWatchlist(item.symbol);
                      }}
                      title={`Remove ${item.symbol} from Watchlist`}
                      style={{
                        background: 'rgba(242, 54, 69, 0.14)',
                        border: '1px solid rgba(242, 54, 69, 0.35)',
                        color: '#f23645',
                        borderRadius: 4,
                        padding: '2px 5px',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 10,
                      }}
                    >
                      <X size={11} />
                    </button>
                  ) : (
                    <>
                      {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      <span>
                        {isUp ? '+' : ''}
                        {item.change24h}%
                      </span>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Symbol to Watchlist Modal */}
      {isAddModalOpen && (
        <div className="tv-modal-backdrop" onClick={() => setIsAddModalOpen(false)}>
          <div className="tv-modal" onClick={(e) => e.stopPropagation()} style={{ width: 560 }}>
            <div className="tv-modal-header">
              <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Plus size={16} color="var(--tv-accent)" />
                <span>Add Symbol to Watchlist</span>
              </div>
              <button className="tv-btn tv-btn-icon" onClick={() => setIsAddModalOpen(false)}>
                <X size={18} />
              </button>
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
                  placeholder="Search symbol (e.g. BTC.D, USDT.D, AAPL, EURUSD, BONKUSDT.P)..."
                  autoFocus
                  value={addSearch}
                  onChange={(e) => setAddSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && addModalResults.length > 0) {
                      e.preventDefault();
                      handleAddToWatchlist(addModalResults[0]);
                    }
                  }}
                />
              </div>
            </div>

            <div className="tv-modal-list" style={{ maxHeight: 400 }}>
              {addModalResults.slice(0, 80).map((item) => {
                const inList = watchlistSet.has(item.symbol.toUpperCase());
                return (
                  <div
                    key={`${item.exchange}_${item.symbol}`}
                    className="tv-modal-item"
                    onClick={() => {
                      if (inList) {
                        handleRemoveFromWatchlist(item.symbol);
                      } else {
                        handleAddToWatchlist(item);
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: 6,
                          backgroundColor: 'var(--tv-bg-tertiary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: 10,
                          color: 'var(--tv-accent)',
                          border: '1px solid var(--tv-border)',
                        }}
                      >
                        {item.baseAsset.substring(0, 4)}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontWeight: 700, fontSize: 13 }}>{item.symbol}</span>
                          <span
                            style={{
                              fontSize: 10,
                              backgroundColor: 'var(--tv-bg-primary)',
                              padding: '1px 5px',
                              borderRadius: 3,
                              color: 'var(--tv-text-secondary)',
                            }}
                          >
                            {item.exchange}
                          </span>
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>{item.name}</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ fontFamily: 'var(--tv-mono-font)', fontSize: 12, fontWeight: 600 }}>
                        {formatSymbolPrice(item)}
                      </span>
                      <button
                        className={`tv-btn ${inList ? 'active' : ''}`}
                        style={{
                          height: 26,
                          padding: '0 10px',
                          fontSize: 11,
                          gap: 4,
                          backgroundColor: inList ? 'rgba(8, 153, 129, 0.16)' : 'var(--tv-accent)',
                          color: inList ? '#089981' : '#ffffff',
                          borderColor: inList ? '#089981' : 'var(--tv-accent)',
                        }}
                      >
                        {inList ? (
                          <>
                            <Check size={12} />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus size={12} />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              {cleanAddSym.length >= 2 && !hasExactAddMatch && (
                <div
                  className="tv-modal-item"
                  style={{ backgroundColor: 'rgba(41, 98, 255, 0.06)' }}
                  onClick={() => {
                    const custom = createCustomMarketSymbol(addSearch);
                    handleAddToWatchlist(custom);
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>+ Add Custom Symbol "{cleanAddSym}"</div>
                    <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>
                      Add custom TradingView ticker directly to Watchlist
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
