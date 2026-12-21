import React, { useState, useEffect, useRef } from 'react';
import { BirthdayTreatModal } from './components/Common/BirthdayTreatModal';
import { IChartApi, UTCTimestamp } from 'lightweight-charts';
import {
  BarReplayState,
  Candle,
  ChartSettings,
  DEFAULT_CHART_SETTINGS,
  DEFAULT_MULTI_MA_LINES,
  ChartType,
  DrawingElement,
  DrawingTool,
  IndicatorConfig,
  MarketSymbol,
  OrderBookEntry,
  PaperAccount,
  PaperOrder,
  PaperPosition,
  PriceAlert,
  StrategyPerformance,
  Timeframe,
  TradeTick,
} from './types';
import {
  COMPREHENSIVE_SYMBOLS,
  fetchHistoricalCandles,
  formatSymbolPrice,
  getSymbolBidAsk,
  getTimeframeSeconds,
  LiveDataFeed,
  sounds,
  syncAllMarketTickers,
} from './services/dataFeed';
import { runPineStrategy, STRATEGY_TEMPLATES } from './services/pineScriptEngine';
import { Header } from './components/Header/Header';
import { DrawingToolbar } from './components/DrawingToolbar/DrawingToolbar';
import { FavoritesToolbar } from './components/DrawingToolbar/FavoritesToolbar';
import { TradingViewChart } from './components/Chart/TradingViewChart';
import { RightSidebar } from './components/RightSidebar/RightSidebar';
import { BottomPanel } from './components/BottomPanel/BottomPanel';
import { AlertsModal } from './components/Header/AlertsModal';
import { SymbolSearchModal } from './components/Header/SymbolSearchModal';
import { WorkspaceTabs, WorkspaceTab } from './components/Header/WorkspaceTabs';
import { IndicatorSettingsModal } from './components/Header/IndicatorSettingsModal';
import { SymbolOverviewModal } from './components/Header/SymbolOverviewModal';
import { WidgetEmbedModal } from './components/Header/WidgetEmbedModal';
import { AuthModal } from './components/Header/AuthModal';
import { SubscriptionModal } from './components/Header/SubscriptionModal';
import { LanguageModal } from './components/Header/LanguageModal';
import { LanguageProvider } from './i18n/LanguageContext';
import { SiteLanguageCode, getLanguageOption, t } from './i18n/translations';
import {
  AuthUser,
  fetchCurrentSession,
  fetchCloudUserSettings,
  getUserEntitlements,
  saveCloudUserSettings,
  setStoredAuthToken,
} from './services/authClient';
import { SymbolLogo } from './components/Common/SymbolLogo';
import { ObjectTreeModal } from './components/Chart/ObjectTreeModal';
import { DrawingSettingsModal } from './components/Chart/DrawingSettingsModal';
import { MarketScreener } from './components/BottomPanel/MarketScreener';
import { ExploreMarkets } from './components/BottomPanel/ExploreMarkets';
import { CommunityIdeas } from './components/BottomPanel/CommunityIdeas';
import { PaperTradingPanel } from './components/BottomPanel/PaperTradingPanel';
import { StrategyTester } from './components/BottomPanel/StrategyTester';
import { PineEditor } from './components/BottomPanel/PineEditor';
import { OrderBook } from './components/RightSidebar/OrderBook';
import { OrderEntryWidget } from './components/RightSidebar/OrderEntryWidget';
import { RecentTrades } from './components/RightSidebar/RecentTrades';
import { TechnicalGauge } from './components/RightSidebar/TechnicalGauge';
import { EconomicCalendar } from './components/RightSidebar/EconomicCalendar';
import { MarketNews } from './components/RightSidebar/MarketNews';
import { SymbolDetails } from './components/RightSidebar/SymbolDetails';
import {
  Search, ChevronDown, Check, X, Camera, List, CandlestickChart, Pencil, Activity, Settings,
  Undo2, Redo2, Bell, MoreHorizontal, Sun, Moon, GitCompare, SlidersHorizontal, ShoppingBag,
  Layers, ArrowDownUp, Gauge, Calendar, Newspaper, Info, Code2, TrendingUp, FastForward,
  Maximize2, Minimize2, Flame, MessageSquare, LayoutGrid, User, Globe, Sparkles
} from 'lucide-react';
import html2canvas from 'html2canvas';
import './styles/tradingview.css';

export const SITE_FONT_MAP: Record<string, string> = {
  default: "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif",
  inter: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  roboto: "'Roboto', -apple-system, BlinkMacSystemFont, sans-serif",
  jetbrains: "'JetBrains Mono', monospace",
  sf_pro: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  poppins: "'Poppins', sans-serif",
};

export function App() {
  const [mobileTab, setMobileTab] = useState<'chart' | 'watchlist' | 'draw'>('chart');
  const [isSymbolSearchOpen, setIsSymbolSearchOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<'none' | 'timeframe' | 'chartType' | 'more'>('none');
  const [mobileFeatureModal, setMobileFeatureModal] = useState<
    'none' | 'screener' | 'trading' | 'strategy' | 'pine' | 'orderbook' | 'trades' | 'technicals' | 'calendar' | 'news' | 'details' | 'explore' | 'ideas'
  >('none');
  const [isOverviewOpen, setIsOverviewOpen] = useState(false);
  const [isObjectTreeOpen, setIsObjectTreeOpen] = useState(false);
  const [isWidgetModalOpen, setIsWidgetModalOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [lockedFeatureReason, setLockedFeatureReason] = useState<string | null>(null);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const entitlements = getUserEntitlements(authUser);
  const openSubscriptionModal = (reason?: string) => {
    setLockedFeatureReason(reason || null);
    setIsSubscriptionModalOpen(true);
  };
  const handleSelectChartLayoutGuarded = (nextLayout: '1x1' | '2x1' | '1x2' | '2x2') => {
    if (nextLayout !== '1x1' && entitlements.maxCharts < 2) {
      openSubscriptionModal('Multi-Chart Layouts');
      return;
    }
    setChartLayout(nextLayout);
  };
  const handleSelectDrawingToolGuarded = (tool: DrawingTool) => {
    if (tool === 'fixed_range_volume_profile' && !entitlements.allowFrvp) {
      openSubscriptionModal('Fixed Range Volume Profile (FRVP)');
      return;
    }
    setActiveDrawingTool(tool);
  };
  const [customAccountName, setCustomAccountName] = useState<string>(() => {
    try {
      return localStorage.getItem('tv_account_display_name_v1') || '';
    } catch {
      return '';
    }
  });
  const effectiveAccountName =
    customAccountName.trim() ||
    authUser?.name ||
    (authUser?.email ? authUser.email.split('@')[0] : '') ||
    'Trader';
  const handleUpdateAccountName = (nextName: string) => {
    const cleaned = nextName.trim();
    setCustomAccountName(cleaned);
    try {
      if (cleaned) {
        localStorage.setItem('tv_account_display_name_v1', cleaned);
      } else {
        localStorage.removeItem('tv_account_display_name_v1');
      }
    } catch {}
  };
  const [lastCloudSyncedAt, setLastCloudSyncedAt] = useState<number | null>(null);
  const cloudHydratingRef = useRef(false);
  const lastServerSavedAtRef = useRef<string | null>(null);
  const lastServerUpdatedAtNumRef = useRef<number | null>(null);
  const pendingLocalSyncRef = useRef(false);
  const [isChartFullscreen, setIsChartFullscreen] = useState(false);

  const widgetParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const isWidgetMode = widgetParams?.get('widget') === '1';
  const widgetType = widgetParams?.get('type') === 'ticker' ? 'ticker' : 'chart';

  const toggleChartFullscreen = () => {
    setIsChartFullscreen((prev) => {
      const next = !prev;
      if (typeof document !== 'undefined') {
        if (next && window.innerWidth > 768 && !document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {});
        } else if (!next && document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
      }
      return next;
    });
  };

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && window.innerWidth > 768) {
        setIsChartFullscreen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isChartFullscreen) {
        setIsChartFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isChartFullscreen]);

  const androidBackHandlerRef = useRef<() => boolean>(() => false);
  const openSymbolFromWidgetRef = useRef<(sym: string) => void>(() => {});
  useEffect(() => {
    (window as any).__tvHandleAndroidBack = () => androidBackHandlerRef.current();
    (window as any).__tvOpenSymbol = (sym: string) => openSymbolFromWidgetRef.current(sym);
    return () => {
      delete (window as any).__tvHandleAndroidBack;
      delete (window as any).__tvOpenSymbol;
    };
  }, []);

  // Workspace Multi-Symbol Tabs
  const [tabs, setTabs] = useState<WorkspaceTab[]>(() => {
    try {
      const saved = localStorage.getItem('tv_workspace_tabs_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      {
        id: 'tab_default',
        symbol: COMPREHENSIVE_SYMBOLS[0],
        timeframe: '1D',
        chartType: 'candlestick',
      },
    ];
  });

  const [activeTabId, setActiveTabId] = useState<string>(() => {
    try {
      const savedActive = localStorage.getItem('tv_active_tab_id_v1');
      const savedTabs = localStorage.getItem('tv_workspace_tabs_v1');
      if (savedTabs) {
        const parsed = JSON.parse(savedTabs);
        if (savedActive && parsed.some((t: any) => t.id === savedActive)) return savedActive;
        if (parsed.length > 0) return parsed[0].id;
      }
    } catch {}
    return 'tab_default';
  });

  const [currentSymbol, setCurrentSymbol] = useState<MarketSymbol>(() => {
    try {
      const savedActive = localStorage.getItem('tv_active_tab_id_v1');
      const savedTabs = localStorage.getItem('tv_workspace_tabs_v1');
      if (savedTabs) {
        const parsed = JSON.parse(savedTabs);
        const activeTab = parsed.find((t: any) => t.id === savedActive) || parsed[0];
        if (activeTab && activeTab.symbol) {
          const found = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === activeTab.symbol.symbol);
          return found || activeTab.symbol;
        }
      }
      const savedState = localStorage.getItem('tv_saved_chart_state');
      if (savedState) {
        const parsed = JSON.parse(savedState);
        if (parsed.currentSymbol) {
          const found = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === parsed.currentSymbol);
          if (found) return found;
        }
      }
    } catch {}
    return COMPREHENSIVE_SYMBOLS[0];
  });

  const [timeframe, setTimeframe] = useState<Timeframe>(() => {
    try {
      const savedActive = localStorage.getItem('tv_active_tab_id_v1');
      const savedTabs = localStorage.getItem('tv_workspace_tabs_v1');
      if (savedTabs) {
        const parsed = JSON.parse(savedTabs);
        const activeTab = parsed.find((t: any) => t.id === savedActive) || parsed[0];
        if (activeTab && activeTab.timeframe) return activeTab.timeframe;
      }
      const savedState = localStorage.getItem('tv_saved_chart_state');
      if (savedState) {
        const parsed = JSON.parse(savedState);
        if (parsed.timeframe) return parsed.timeframe;
      }
    } catch {}
    return '1D';
  });

  const [chartType, setChartType] = useState<ChartType>(() => {
    try {
      const savedActive = localStorage.getItem('tv_active_tab_id_v1');
      const savedTabs = localStorage.getItem('tv_workspace_tabs_v1');
      if (savedTabs) {
        const parsed = JSON.parse(savedTabs);
        const activeTab = parsed.find((t: any) => t.id === savedActive) || parsed[0];
        if (activeTab && activeTab.chartType) return activeTab.chartType;
      }
      const savedState = localStorage.getItem('tv_saved_chart_state');
      if (savedState) {
        const parsed = JSON.parse(savedState);
        if (parsed.chartType) return parsed.chartType;
      }
    } catch {}
    return 'candlestick';
  });

  const [candlesCache, setCandlesCache] = useState<Record<string, Candle[]>>({});
  const currentKey = `${currentSymbol.symbol}_${timeframe}`;
  const candles = candlesCache[currentKey] || [];

  const setCandles = (newCandles: Candle[]) => {
    setCandlesCache((prev) => ({
      ...prev,
      [`${currentSymbol.symbol}_${timeframe}`]: newCandles,
    }));
  };

  useEffect(() => {
    try {
      localStorage.setItem('tv_active_tab_id_v1', activeTabId);
    } catch {}
  }, [activeTabId]);

  // Save workspace tabs
  useEffect(() => {
    try {
      localStorage.setItem('tv_workspace_tabs_v1', JSON.stringify(tabs));
    } catch {}
  }, [tabs]);

  // Sync tab updates
  useEffect(() => {
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTabId
          ? { ...t, symbol: currentSymbol, timeframe, chartType }
          : t
      )
    );
  }, [currentSymbol.symbol, timeframe, chartType, activeTabId]);

  const handleSelectTab = (id: string) => {
    const tab = tabs.find((t) => t.id === id);
    if (tab) {
      setActiveTabId(id);
      setCurrentSymbol(tab.symbol);
      setTimeframe(tab.timeframe);
      setChartType(tab.chartType);
    }
  };

  const handleAddTab = () => {
    // Pick next unused symbol if available
    const existingSymbols = new Set(tabs.map((t) => t.symbol.symbol));
    const nextSymbol = COMPREHENSIVE_SYMBOLS.find((s) => !existingSymbols.has(s.symbol)) || currentSymbol;

    const newTab: WorkspaceTab = {
      id: `tab_${Date.now()}`,
      symbol: nextSymbol,
      timeframe,
      chartType,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    setCurrentSymbol(nextSymbol);
  };

  const handleCloseTab = (id: string) => {
    if (tabs.length <= 1) return;
    const target = tabs.find((t) => t.id === id);
    if (target?.pinned) return;
    const nextTabs = tabs.filter((t) => t.id !== id);
    setTabs(nextTabs);
    if (activeTabId === id) {
      const nextActive = nextTabs[nextTabs.length - 1];
      setActiveTabId(nextActive.id);
      setCurrentSymbol(nextActive.symbol);
      setTimeframe(nextActive.timeframe);
      setChartType(nextActive.chartType);
    }
  };

  const [reloadingTabId, setReloadingTabId] = useState<string | null>(null);
  const [tabReloadNonce, setTabReloadNonce] = useState(0);
  const lastFetchedAtRef = useRef<Record<string, number>>({});
  const lastHiddenAtRef = useRef<number>(Date.now());
  const latestSymbolTfRef = useRef<{ symbol: MarketSymbol; timeframe: Timeframe }>({
    symbol: COMPREHENSIVE_SYMBOLS[0],
    timeframe: '1D',
  });

  const handleReorderTabs = (fromId: string, toId: string) => {
    setTabs((prev) => {
      const fromIdx = prev.findIndex((t) => t.id === fromId);
      const toIdx = prev.findIndex((t) => t.id === toId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleTogglePinTab = (id: string) => {
    setTabs((prev) => {
      const toggled = prev.map((t) => (t.id === id ? { ...t, pinned: !t.pinned } : t));
      return [...toggled.filter((t) => t.pinned), ...toggled.filter((t) => !t.pinned)];
    });
  };

  const handleReloadTab = (id: string) => {
    const tab = tabs.find((t) => t.id === id);
    if (!tab) return;
    setReloadingTabId(id);
    const cacheKey = `${tab.symbol.symbol}_${tab.timeframe}`;
    fetchHistoricalCandles(tab.symbol, tab.timeframe)
      .then((data) => {
        lastFetchedAtRef.current[cacheKey] = Date.now();
        setCandlesCache((prev) => ({ ...prev, [cacheKey]: data }));
        if (id === activeTabId && data.length > 0) {
          dataFeedRef.current?.syncLastPrice(data[data.length - 1].close);
        }
      })
      .finally(() => {
        setTimeout(() => setReloadingTabId((cur) => (cur === id ? null : cur)), 350);
      });
    if (id === activeTabId) {
      setTabReloadNonce((n) => n + 1);
    }
  };

  // Keep latest symbol/timeframe ref updated for mobile resume refresh
  latestSymbolTfRef.current = { symbol: currentSymbol, timeframe };

  // Refresh live candles, tickers & WebSocket when mobile/desktop app reopens or returns to foreground
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let refreshing = false;

    const handleMarkHidden = () => {
      lastHiddenAtRef.current = Date.now();
    };

    const handleResumeRefresh = (force = false) => {
      if (refreshing) return;
      const elapsed = Date.now() - lastHiddenAtRef.current;
      if (!force && elapsed < 2000) return;
      refreshing = true;
      lastHiddenAtRef.current = Date.now();

      const { symbol, timeframe: tf } = latestSymbolTfRef.current;
      const key = `${symbol.symbol}_${tf}`;
      syncAllMarketTickers().catch(() => {});
      fetchHistoricalCandles(symbol, tf)
        .then((data) => {
          if (data.length > 0) {
            lastFetchedAtRef.current[key] = Date.now();
            setCandlesCache((prev) => ({ ...prev, [key]: data }));
            dataFeedRef.current?.syncLastPrice(data[data.length - 1].close);
          }
        })
        .catch(() => {})
        .finally(() => {
          refreshing = false;
        });
      setTabReloadNonce((n) => n + 1);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        handleMarkHidden();
      } else if (document.visibilityState === 'visible') {
        handleResumeRefresh(false);
      }
    };
    const onNativeResume = () => handleResumeRefresh(true);
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) handleResumeRefresh(true);
    };

    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('resume', onNativeResume);
    document.addEventListener('pause', handleMarkHidden);
    window.addEventListener('pagehide', handleMarkHidden);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('resume', onNativeResume);
      document.removeEventListener('pause', handleMarkHidden);
      window.removeEventListener('pagehide', handleMarkHidden);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  // Multi-chart Layout (1x1, 2x1, 1x2, 2x2)
  const [chartLayout, setChartLayout] = useState<'1x1' | '2x1' | '1x2' | '2x2'>(() => {
    try {
      const savedState = localStorage.getItem('tv_saved_chart_state');
      if (savedState) {
        const parsed = JSON.parse(savedState);
        if (parsed.chartLayout) return parsed.chartLayout;
      }
    } catch {}
    return '1x1';
  });
  const [activePaneIndex, setActivePaneIndex] = useState<number>(0);

  // Independent timeframes for each pane in multi-chart layouts (persisted)
  const [paneTimeframes, setPaneTimeframes] = useState<Record<number, Timeframe>>(() => {
    try {
      const saved = localStorage.getItem('tv_pane_timeframes_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return { 0: '1D', 1: '1h', 2: '15m', 3: '5m' };
  });

  const handleSelectPaneTimeframe = (paneIdx: number, newTf: Timeframe) => {
    setPaneTimeframes((prev) => {
      const updated = { ...prev, [paneIdx]: newTf };
      try {
        localStorage.setItem('tv_pane_timeframes_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (activePaneIndex === paneIdx) {
      setTimeframe(newTf);
    }
  };

  const handleSelectHeaderTimeframe = (newTf: Timeframe) => {
    if (newTf !== timeframe) {
      recordAction({ type: 'TIMEFRAME_CHANGE', prevTimeframe: timeframe, newTimeframe: newTf });
    }
    setTimeframe(newTf);
    if (chartLayout !== '1x1') {
      setPaneTimeframes((prev) => {
        const updated = { ...prev, [activePaneIndex]: newTf };
        try {
          localStorage.setItem('tv_pane_timeframes_v1', JSON.stringify(updated));
        } catch {}
        return updated;
      });
    }
  };

  const handleSelectPane = (idx: number, sym: MarketSymbol) => {
    setActivePaneIndex(idx);
    setCurrentSymbol(sym);
    const tf = paneTimeframes[idx] || (idx === 1 ? '1h' : idx === 2 ? '15m' : idx === 3 ? '5m' : timeframe);
    setTimeframe(tf);
  };

  // Dedicated stable symbol assigned to each pane in multi-chart layouts (up to 4 panes)
  const [layoutPaneSymbols, setLayoutPaneSymbols] = useState<MarketSymbol[]>([
    COMPREHENSIVE_SYMBOLS[0],
    COMPREHENSIVE_SYMBOLS[1] || COMPREHENSIVE_SYMBOLS[0],
    COMPREHENSIVE_SYMBOLS[2] || COMPREHENSIVE_SYMBOLS[0],
    COMPREHENSIVE_SYMBOLS[3] || COMPREHENSIVE_SYMBOLS[0],
  ]);

  const [isPaneSearchOpen, setIsPaneSearchOpen] = useState(false);
  const [searchTargetPaneIdx, setSearchTargetPaneIdx] = useState<number | null>(null);

  const handleOpenPaneSymbolSearch = (paneIdx: number) => {
    setSearchTargetPaneIdx(paneIdx);
    setIsPaneSearchOpen(true);
  };

  const handleSelectSymbol = (symbol: MarketSymbol) => {
    if (symbol.symbol !== currentSymbol.symbol) {
      recordAction({ type: 'SYMBOL_CHANGE', prevSymbol: currentSymbol, newSymbol: symbol });
    }
    setCurrentSymbol(symbol);
    setLayoutPaneSymbols((prev) => {
      const next = [...prev];
      next[activePaneIndex] = symbol;
      return next;
    });
    const key = `${symbol.symbol}_${timeframe}`;
    if (!candlesCache[key]) {
      fetchHistoricalCandles(symbol, timeframe).then((data) => {
        setCandlesCache((prev) => ({ ...prev, [key]: data }));
      });
    }
  };

  const handleSelectPaneSymbol = (symbol: MarketSymbol) => {
    const targetIdx = searchTargetPaneIdx !== null ? searchTargetPaneIdx : activePaneIndex;
    setLayoutPaneSymbols((prev) => {
      const next = [...prev];
      next[targetIdx] = symbol;
      return next;
    });
    if (targetIdx === activePaneIndex || chartLayout === '1x1') {
      setCurrentSymbol(symbol);
    }
    const key = `${symbol.symbol}_${timeframe}`;
    if (!candlesCache[key]) {
      fetchHistoricalCandles(symbol, timeframe).then((data) => {
        setCandlesCache((prev) => ({ ...prev, [key]: data }));
      });
    }
    setIsPaneSearchOpen(false);
    setSearchTargetPaneIdx(null);
  };

  const fetchingKeysRef = useRef<Set<string>>(new Set());

  // Preload historical candles for all visible panes with independent timeframes
  useEffect(() => {
    if (chartLayout === '1x1') return;
    const count = chartLayout === '2x2' ? 4 : 2;
    for (let i = 0; i < count; i++) {
      const sym = layoutPaneSymbols[i] || COMPREHENSIVE_SYMBOLS[i];
      const tf = paneTimeframes[i] || (i === 1 ? '1h' : i === 2 ? '15m' : i === 3 ? '5m' : timeframe);
      if (sym) {
        const key = `${sym.symbol}_${tf}`;
        if (!candlesCache[key] && !fetchingKeysRef.current.has(key)) {
          fetchingKeysRef.current.add(key);
          fetchHistoricalCandles(sym, tf)
            .then((data) => {
              setCandlesCache((prev) => ({ ...prev, [key]: data }));
              fetchingKeysRef.current.delete(key);
            })
            .catch(() => {
              fetchingKeysRef.current.delete(key);
            });
        }
      }
    }
  }, [chartLayout, timeframe, layoutPaneSymbols, paneTimeframes]);

  // Universal Undo & Redo System
  type UndoAction =
    | { type: 'DRAWING_ADD'; symbol: string; drawing: DrawingElement }
    | { type: 'DRAWING_UPDATE'; symbol: string; prevDrawing: DrawingElement; newDrawing: DrawingElement }
    | { type: 'DRAWING_DELETE'; symbol: string; drawing: DrawingElement }
    | { type: 'DRAWING_CLEAR'; symbol: string; drawings: DrawingElement[] }
    | { type: 'INDICATOR_ADD'; indicator: IndicatorConfig }
    | { type: 'INDICATOR_REMOVE'; indicator: IndicatorConfig }
    | { type: 'INDICATOR_UPDATE'; prevIndicator: IndicatorConfig; newIndicator: IndicatorConfig }
    | { type: 'CHART_SETTINGS'; symbol: string; prevSettings: ChartSettings; newSettings: ChartSettings }
    | { type: 'SYMBOL_CHANGE'; prevSymbol: MarketSymbol; newSymbol: MarketSymbol }
    | { type: 'TIMEFRAME_CHANGE'; prevTimeframe: Timeframe; newTimeframe: Timeframe };

  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);
  const [redoStack, setRedoStack] = useState<UndoAction[]>([]);

  const recordAction = (action: UndoAction) => {
    setUndoStack((prev) => [...prev.slice(-50), action]);
    setRedoStack([]);
  };

  const focusSymbolByName = (symName: string) => {
    if (!symName || symName === currentSymbol.symbol) return;
    const found = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === symName);
    if (found) setCurrentSymbol(found);
  };

  const handleUndo = () => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const action = prevUndo[prevUndo.length - 1];
      const newUndo = prevUndo.slice(0, prevUndo.length - 1);

      switch (action.type) {
        case 'DRAWING_ADD':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const list = (prev[action.symbol] || []).filter((d) => d.id !== action.drawing.id);
            const next = { ...prev, [action.symbol]: list };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'DRAWING_UPDATE':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const list = (prev[action.symbol] || []).map((d) =>
              d.id === action.prevDrawing.id ? action.prevDrawing : d
            );
            const next = { ...prev, [action.symbol]: list };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'DRAWING_DELETE':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const list = [...(prev[action.symbol] || []), action.drawing];
            const next = { ...prev, [action.symbol]: list };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'DRAWING_CLEAR':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const next = { ...prev, [action.symbol]: action.drawings };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'INDICATOR_ADD':
          setIndicatorsForCurrentSymbol((prev) => prev.filter((i) => i.id !== action.indicator.id));
          break;
        case 'INDICATOR_REMOVE':
          setIndicatorsForCurrentSymbol((prev) => [...prev, action.indicator]);
          break;
        case 'INDICATOR_UPDATE':
          setIndicatorsForCurrentSymbol((prev) =>
            prev.map((i) => (i.id === action.prevIndicator.id ? action.prevIndicator : i))
          );
          break;
        case 'CHART_SETTINGS':
          focusSymbolByName(action.symbol);
          setSymbolSettings((prev) => {
            const updated = { ...prev, [action.symbol]: action.prevSettings };
            try { localStorage.setItem('tv_symbol_settings_v2', JSON.stringify(updated)); } catch {}
            return updated;
          });
          break;
        case 'SYMBOL_CHANGE':
          setCurrentSymbol(action.prevSymbol);
          break;
        case 'TIMEFRAME_CHANGE':
          setTimeframe(action.prevTimeframe);
          break;
      }

      setRedoStack((prevRedo) => [...prevRedo, action]);
      return newUndo;
    });
  };

  const handleRedo = () => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const action = prevRedo[prevRedo.length - 1];
      const newRedo = prevRedo.slice(0, prevRedo.length - 1);

      switch (action.type) {
        case 'DRAWING_ADD':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const list = [...(prev[action.symbol] || []), action.drawing];
            const next = { ...prev, [action.symbol]: list };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'DRAWING_UPDATE':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const list = (prev[action.symbol] || []).map((d) =>
              d.id === action.newDrawing.id ? action.newDrawing : d
            );
            const next = { ...prev, [action.symbol]: list };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'DRAWING_DELETE':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const list = (prev[action.symbol] || []).filter((d) => d.id !== action.drawing.id);
            const next = { ...prev, [action.symbol]: list };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'DRAWING_CLEAR':
          focusSymbolByName(action.symbol);
          setSymbolDrawings((prev) => {
            const next = { ...prev, [action.symbol]: [] };
            try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next)); } catch {}
            return next;
          });
          break;
        case 'INDICATOR_ADD':
          setIndicatorsForCurrentSymbol((prev) => [...prev, action.indicator]);
          break;
        case 'INDICATOR_REMOVE':
          setIndicatorsForCurrentSymbol((prev) => prev.filter((i) => i.id !== action.indicator.id));
          break;
        case 'INDICATOR_UPDATE':
          setIndicatorsForCurrentSymbol((prev) =>
            prev.map((i) => (i.id === action.newIndicator.id ? action.newIndicator : i))
          );
          break;
        case 'CHART_SETTINGS':
          focusSymbolByName(action.symbol);
          setSymbolSettings((prev) => {
            const updated = { ...prev, [action.symbol]: action.newSettings };
            try { localStorage.setItem('tv_symbol_settings_v2', JSON.stringify(updated)); } catch {}
            return updated;
          });
          break;
        case 'SYMBOL_CHANGE':
          setCurrentSymbol(action.newSymbol);
          break;
        case 'TIMEFRAME_CHANGE':
          setTimeframe(action.newTimeframe);
          break;
      }

      setUndoStack((prevUndo) => [...prevUndo, action]);
      return newRedo;
    });
  };

  const [defaultMultiMaTemplate, setDefaultMultiMaTemplate] = useState<IndicatorConfig>(() => {
    try {
      const saved = localStorage.getItem('tv_multima_default_template_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.type === 'MultiMA') return parsed;
      }
    } catch {}
    return {
      id: 'MultiMA-default',
      name: '5 SMA & 5 EMA (10 Moving Averages)',
      type: 'MultiMA',
      visible: true,
      color: '#2962ff',
      pane: 'main',
      maLines: DEFAULT_MULTI_MA_LINES.map((l) => ({ ...l })),
    };
  });

  // Default baseline indicators (clean chart with no indicators by default)
  const DEFAULT_INDICATORS: IndicatorConfig[] = [];

  // Indicators state per symbol (persisted in localStorage when logged in)
  const [symbolIndicators, setSymbolIndicators] = useState<Record<string, IndicatorConfig[]>>(() => {
    try {
      const saved = localStorage.getItem('tv_symbol_indicators_v2');
      if (saved) {
        return JSON.parse(saved) as Record<string, IndicatorConfig[]>;
      }
    } catch {
      // fallback
    }
    return {};
  });

  const [globalIndicators, setGlobalIndicators] = useState<IndicatorConfig[]>(() => {
    try {
      const savedGlobal = localStorage.getItem('tv_global_indicators_v1');
      if (savedGlobal) {
        const parsed = JSON.parse(savedGlobal);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return DEFAULT_INDICATORS;
  });

  const activeIndicators = globalIndicators;

  const setIndicatorsForCurrentSymbol = (
    updater: IndicatorConfig[] | ((prev: IndicatorConfig[]) => IndicatorConfig[])
  ) => {
    setGlobalIndicators((prevList) => {
      const nextList = typeof updater === 'function' ? updater(prevList) : updater;
      try {
        localStorage.setItem('tv_global_indicators_v1', JSON.stringify(nextList));
      } catch {}
      setSymbolIndicators((prevMap) => {
        const updatedMap: Record<string, IndicatorConfig[]> = {
          ...prevMap,
          [currentSymbol.symbol]: nextList,
        };
        for (const sym of Object.keys(updatedMap)) {
          updatedMap[sym] = nextList.map((ind) => ({
            ...ind,
            maLines: ind.maLines ? ind.maLines.map((l) => ({ ...l })) : undefined,
          }));
        }
        try {
          localStorage.setItem('tv_symbol_indicators_v2', JSON.stringify(updatedMap));
        } catch {}
        return updatedMap;
      });
      return nextList;
    });
  };

  const [selectedIndicatorForConfig, setSelectedIndicatorForConfig] = useState<IndicatorConfig | null>(null);
  const [isIndicatorSettingsOpen, setIsIndicatorSettingsOpen] = useState(false);

  const handleConfigureIndicator = (ind: IndicatorConfig) => {
    setSelectedIndicatorForConfig(ind);
    setIsIndicatorSettingsOpen(true);
  };

  const handleToggleIndicatorVisibility = (id: string) => {
    setIndicatorsForCurrentSymbol((prev) =>
      prev.map((ind) => (ind.id === id ? { ...ind, visible: !ind.visible } : ind))
    );
  };

  const handleRemoveIndicator = (id: string) => {
    const ind = activeIndicators.find((i) => i.id === id);
    setIndicatorsForCurrentSymbol((prev) => prev.filter((i) => i.id !== id));
    if (ind) {
      recordAction({ type: 'INDICATOR_REMOVE', indicator: ind });
    }
  };

  const handleSaveIndicatorSettings = (updated: IndicatorConfig) => {
    const prevInd = activeIndicators.find((i) => i.id === updated.id);
    if (updated.type === 'MultiMA') {
      const nextTemplate: IndicatorConfig = {
        ...updated,
        id: 'MultiMA-default',
        maLines: updated.maLines ? updated.maLines.map((l) => ({ ...l })) : undefined,
      };
      setDefaultMultiMaTemplate(nextTemplate);
      try {
        localStorage.setItem('tv_multima_default_template_v1', JSON.stringify(nextTemplate));
      } catch {}
    }
    setIndicatorsForCurrentSymbol((prev) =>
      prev.map((ind) => (ind.id === updated.id ? updated : ind))
    );
    if (prevInd) {
      recordAction({
        type: 'INDICATOR_UPDATE',
        prevIndicator: prevInd,
        newIndicator: updated,
      });
    }
  };

  // Drawing state (keyed and persisted by symbol)
  const [activeDrawingTool, setActiveDrawingTool] = useState<DrawingTool>('crosshair');
  const [symbolDrawings, setSymbolDrawings] = useState<Record<string, DrawingElement[]>>(() => {
    try {
      const saved = localStorage.getItem('tv_symbol_drawings_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {};
  });
  const [drawingsHidden, setDrawingsHidden] = useState<boolean>(false);
  const [drawingsLocked, setDrawingsLocked] = useState<boolean>(false);
  const [magnetMode, setMagnetMode] = useState<boolean>(false);

  // Active symbol's drawings
  const currentDrawings = symbolDrawings[currentSymbol.symbol] || [];

  const handleToggleLockDrawings = () => {
    setDrawingsLocked((prev) => !prev);
  };

  // Favorite drawing tools
  const [favoriteTools, setFavoriteTools] = useState<DrawingTool[]>(() => {
    try {
      const saved = localStorage.getItem('tv_favorite_tools');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [
      'trendline',
      'horizontal',
      'fibonacci',
      'rectangle',
      'path',
      'head_and_shoulders',
      'long_position',
      'measure',
    ];
  });

  const handleToggleFavorite = (tool: DrawingTool) => {
    setFavoriteTools((prev) => {
      const exists = prev.includes(tool);
      const next = exists ? prev.filter((t) => t !== tool) : [...prev, tool];
      try {
        localStorage.setItem('tv_favorite_tools', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Market DOM & Tape
  const [bids, setBids] = useState<OrderBookEntry[]>([]);
  const [asks, setAsks] = useState<OrderBookEntry[]>([]);
  const [trades, setTrades] = useState<TradeTick[]>([]);

  // Compare Overlay state
  const [comparedSymbol, setComparedSymbol] = useState<string | null>(null);
  const [compareColor, setCompareColor] = useState<string>('#ff9800');
  const [compareCandles, setCompareCandles] = useState<Candle[]>([]);

  // Price Alerts
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [alertPrefilledPrice, setAlertPrefilledPrice] = useState<number | undefined>(undefined);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'symbol' | 'status_line' | 'scales' | 'canvas' | 'trading'>('symbol');

  const handleOpenSettings = (tab: 'symbol' | 'status_line' | 'scales' | 'canvas' | 'trading' = 'symbol') => {
    setSettingsInitialTab(tab);
    setIsSettingsOpen(true);
  };
  const [isIndicatorsOpen, setIsIndicatorsOpen] = useState(false);
  const [editingDrawing, setEditingDrawing] = useState<DrawingElement | null>(null);

  const handleCloneDrawing = (id: string) => {
    const list = symbolDrawings[currentSymbol.symbol] || [];
    const source = list.find((d) => d.id === id);
    if (!source) return;
    const cloned: DrawingElement = {
      ...source,
      id: Math.random().toString(36).substring(7),
      points: source.points.map((p) => ({
        ...p,
        logical: p.logical !== undefined ? p.logical + 2 : undefined,
        price: p.price !== undefined ? p.price * 1.002 : undefined,
        x: p.x + 15,
        y: p.y - 15,
      })),
    };
    handleAddDrawing(cloned);
  };

  const handlePlaceTrade = (side: 'buy' | 'sell', price: number, type: 'limit' | 'stop') => {
    const newOrder: PaperOrder = {
      id: Math.random().toString(36).substring(7),
      symbol: currentSymbol.symbol,
      side,
      type,
      amount: currentSymbol.category === 'crypto' || currentSymbol.category === 'perps' ? 0.1 : 10,
      price,
      status: 'working',
      time: Date.now(),
    };
    setPaperOrders((prev) => [newOrder, ...prev]);
    sounds.playOrderFilledSound();
  };

  // Quick Date Range selection & Auto scale reset
  const [activeDateRange, setActiveDateRange] = useState<string>('ALL');

  const handleSelectDateRange = (range: string) => {
    setActiveDateRange(range);
    if (!chartApiRef.current || candles.length === 0) return;
    const lastCandle = candles[candles.length - 1];
    const lastTime = typeof lastCandle.time === 'number' ? lastCandle.time : Math.floor(Date.now() / 1000);

    let fromTime = lastTime - 86400;
    if (range === '1D') fromTime = lastTime - 86400;
    else if (range === '5D') fromTime = lastTime - 5 * 86400;
    else if (range === '1M') fromTime = lastTime - 30 * 86400;
    else if (range === '3M') fromTime = lastTime - 90 * 86400;
    else if (range === '6M') fromTime = lastTime - 180 * 86400;
    else if (range === 'YTD') {
      const d = new Date();
      fromTime = Math.floor(new Date(d.getFullYear(), 0, 1).getTime() / 1000);
    } else if (range === '1Y') fromTime = lastTime - 365 * 86400;
    else if (range === 'ALL') {
      chartApiRef.current.timeScale().fitContent();
      return;
    }

    try {
      chartApiRef.current.timeScale().setVisibleRange({
        from: fromTime as UTCTimestamp,
        to: lastTime as UTCTimestamp,
      });
    } catch (e) {
      console.warn(e);
    }
  };

  const handleResetScale = () => {
    try {
      chartApiRef.current?.timeScale().fitContent();
      chartApiRef.current?.priceScale('right').applyOptions({ autoScale: true });
      window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: true }));
    } catch {}
  };

  const handleReorderDrawing = (id: string, direction: 'front' | 'back') => {
    setSymbolDrawings((prev) => {
      const list = [...(prev[currentSymbol.symbol] || [])];
      const idx = list.findIndex((d) => d.id === id);
      if (idx === -1) return prev;
      const [item] = list.splice(idx, 1);
      if (direction === 'front') {
        list.push(item);
      } else {
        list.unshift(item);
      }
      const next = { ...prev, [currentSymbol.symbol]: list };
      try {
        localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Chart Settings per symbol (persisted in localStorage)
  const [symbolSettings, setSymbolSettings] = useState<Record<string, ChartSettings>>(() => {
    try {
      const saved = localStorage.getItem('tv_symbol_settings_v2');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return {};
  });

  // Site Font State
  const [siteFont, setSiteFont] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('tv_site_font');
      if (saved) return saved;
    } catch {}
    return 'default';
  });

  const [siteLanguage, setSiteLanguage] = useState<SiteLanguageCode>(() => {
    try {
      const saved = localStorage.getItem('tv_site_language') as SiteLanguageCode | null;
      if (saved) return saved;
    } catch {}
    return 'en';
  });

  useEffect(() => {
    const langOpt = getLanguageOption(siteLanguage);
    document.documentElement.lang = langOpt.code;
    document.documentElement.dir = langOpt.rtl ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('tv_site_language', siteLanguage);
    } catch {}
  }, [siteLanguage]);

  useEffect(() => {
    const family = SITE_FONT_MAP[siteFont] || SITE_FONT_MAP.default;
    document.documentElement.style.setProperty('--tv-font-family', family);
    document.documentElement.style.setProperty('--tv-font', family);
    try {
      localStorage.setItem('tv_site_font', siteFont);
    } catch {}
  }, [siteFont]);

  const [currentTimezone, setCurrentTimezone] = useState<string>(() => {
    try {
      return localStorage.getItem('tv_chart_timezone') || 'UTC';
    } catch {
      return 'UTC';
    }
  });

  useEffect(() => {
    const handleTzChanged = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (typeof customEvent.detail === 'string') {
        setCurrentTimezone(customEvent.detail);
        try {
          localStorage.setItem('tv_chart_timezone', customEvent.detail);
        } catch {}
      }
    };
    window.addEventListener('tv_timezone_changed', handleTzChanged);
    return () => window.removeEventListener('tv_timezone_changed', handleTzChanged);
  }, []);

  const [globalBackground, setGlobalBackground] = useState<{
    backgroundType: 'solid' | 'gradient';
    backgroundColor: string;
    backgroundColor2: string;
  } | null>(() => {
    try {
      const saved = localStorage.getItem('tv_canvas_background_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });

  const rawChartSettings = symbolSettings[currentSymbol.symbol] || DEFAULT_CHART_SETTINGS;
  const chartSettings: ChartSettings = {
    ...DEFAULT_CHART_SETTINGS,
    ...rawChartSettings,
    ...(globalBackground || {}),
    timezone: currentTimezone || rawChartSettings.timezone || 'UTC',
    fontFamily: rawChartSettings.fontFamily || siteFont,
  };

  const handleUpdateChartSettings = (newSettings: ChartSettings) => {
    recordAction({
      type: 'CHART_SETTINGS',
      symbol: currentSymbol.symbol,
      prevSettings: chartSettings,
      newSettings,
    });
    if (newSettings.fontFamily) {
      setSiteFont(newSettings.fontFamily);
    }
    if (newSettings.timezone && newSettings.timezone !== currentTimezone) {
      setCurrentTimezone(newSettings.timezone);
      try {
        localStorage.setItem('tv_chart_timezone', newSettings.timezone);
      } catch {}
    }
    const nextBg = {
      backgroundType: newSettings.backgroundType,
      backgroundColor: newSettings.backgroundColor,
      backgroundColor2: newSettings.backgroundColor2,
    };
    setGlobalBackground(nextBg);
    try {
      localStorage.setItem('tv_canvas_background_v1', JSON.stringify(nextBg));
    } catch {}
    setSymbolSettings((prev) => {
      const updated: Record<string, ChartSettings> = {};
      for (const k in prev) {
        updated[k] = {
          ...prev[k],
          timezone: newSettings.timezone || currentTimezone,
          ...nextBg,
        };
      }
      updated[currentSymbol.symbol] = newSettings;
      try {
        localStorage.setItem('tv_symbol_settings_v2', JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  // Bar Replay State
  const [replayState, setReplayState] = useState<BarReplayState>({
    isActive: false,
    isSelectingCut: false,
    isPlaying: false,
    speedMs: 1000,
    originalCandles: [],
    currentIndex: 0,
  });

  // Paper Trading Account
  const [paperAccount, setPaperAccount] = useState<PaperAccount>({
    balance: 100000,
    equity: 100000,
    unrealizedPnL: 0,
    realizedPnL: 0,
    marginUsed: 0,
    freeMargin: 100000,
  });
  const [paperPositions, setPaperPositions] = useState<PaperPosition[]>([]);
  const [paperOrders, setPaperOrders] = useState<PaperOrder[]>([]);

  // Pine Script & Strategy Tester
  const [pineCode, setPineCode] = useState<string>(STRATEGY_TEMPLATES[0].code);
  const [strategyPerformance, setStrategyPerformance] = useState<StrategyPerformance | null>(null);

  // Theme & Accent Color
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [accentColor, setAccentColor] = useState<string>(() => {
    try {
      return localStorage.getItem('tv_accent_color') || '#2962ff';
    } catch {
      return '#2962ff';
    }
  });

  // Chart API Ref & DOM Area Ref for snapshots
  const chartApiRef = useRef<IChartApi | null>(null);
  const chartsAreaRef = useRef<HTMLDivElement | null>(null);
  const [screenshotLoading, setScreenshotLoading] = useState(false);
  const [screenshotToast, setScreenshotToast] = useState<{
    visible: boolean;
    message: string;
    dataUrl?: string;
  } | null>(null);
  const dataFeedRef = useRef<LiveDataFeed | null>(null);
  const replayTimerRef = useRef<number | null>(null);

  // Sync theme attribute & accent color to document
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  useEffect(() => {
    const clean = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor : '#2962ff';
    document.documentElement.style.setProperty('--tv-accent', clean);
    document.documentElement.style.setProperty('--tv-accent-hover', clean);
    const r = parseInt(clean.slice(1, 3), 16);
    const g = parseInt(clean.slice(3, 5), 16);
    const b = parseInt(clean.slice(5, 7), 16);
    document.documentElement.style.setProperty('--tv-blue-subtle', `rgba(${r}, ${g}, ${b}, 0.16)`);
    try {
      localStorage.setItem('tv_accent_color', clean);
    } catch {}
  }, [accentColor]);

  // Helper to apply a live price tick (driven by Bid/Ask) across ALL cached timeframes of a symbol
  const applyTickAcrossSymbolTimeframes = (
    prevCache: Record<string, Candle[]>,
    symbolName: string,
    newPrice: number,
    activeStreamKey?: string,
    exactStreamCandle?: Candle
  ): { nextCache: Record<string, Candle[]>; changed: boolean } => {
    let changed = false;
    const nextCache = { ...prevCache };
    const prefix = `${symbolName}_`;
    const nowSec = Math.floor(Date.now() / 1000);

    for (const key of Object.keys(prevCache)) {
      if (!key.startsWith(prefix)) continue;
      const prev = prevCache[key];
      if (!prev || prev.length === 0) continue;
      const last = prev[prev.length - 1];

      // Guard against impossible jumps (e.g. stale catalog price vs live market price)
      if (Math.abs(newPrice - last.close) > Math.min(newPrice, last.close) * 0.25) continue;

      const tf = key.slice(prefix.length) as Timeframe;
      const step = getTimeframeSeconds(tf);
      const isNewBarDue = nowSec >= last.time + step;
      const currentBarTime =
        tf === '1W' || tf === '1M'
          ? last.time + step
          : Math.floor(nowSec / step) * step;

      if (activeStreamKey && key === activeStreamKey && exactStreamCandle) {
        if (exactStreamCandle.time > last.time && nowSec >= last.time + step) {
          nextCache[key] = [...prev.slice(-900), exactStreamCandle];
          changed = true;
        } else {
          const next = [...prev];
          next[next.length - 1] = {
            ...last,
            high: Math.max(last.high, exactStreamCandle.high),
            low: Math.min(last.low, exactStreamCandle.low),
            close: exactStreamCandle.close,
            volume: last.volume + (exactStreamCandle.volume ? 1 : 0),
          };
          nextCache[key] = next;
          changed = true;
        }
      } else {
        if (isNewBarDue) {
          const newBar: Candle = {
            time: currentBarTime,
            open: last.close,
            high: Math.max(last.close, newPrice),
            low: Math.min(last.close, newPrice),
            close: newPrice,
            volume: 1,
          };
          nextCache[key] = [...prev.slice(-900), newBar];
          changed = true;
        } else if (
          last.close !== newPrice ||
          newPrice > last.high ||
          newPrice < last.low
        ) {
          const next = [...prev];
          next[next.length - 1] = {
            ...last,
            high: Math.max(last.high, newPrice),
            low: Math.min(last.low, newPrice),
            close: newPrice,
            volume: last.volume + 1,
          };
          nextCache[key] = next;
          changed = true;
        }
      }
    }

    return { nextCache, changed };
  };

  // Live market ticker sync listener & universal 1-second candle tick engine across all timeframes
  useEffect(() => {
    const handleSymbolsUpdated = () => {
      // 1. Update currentSymbol
      const found = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === currentSymbol.symbol);
      if (found && (found.price !== currentSymbol.price || found.change24h !== currentSymbol.change24h)) {
        setCurrentSymbol({ ...found });
      }

      // 2. Update all multi-chart layout pane symbols
      setLayoutPaneSymbols((prev) =>
        prev.map((sym) => {
          const live = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === sym.symbol);
          return live ? { ...live } : sym;
        })
      );

      // 3. Real-time 1-second candle tick across ALL cached timeframes for visible symbols
      const activeSymbols = chartLayout === '1x1'
        ? [currentSymbol]
        : layoutPaneSymbols.slice(0, chartLayout === '2x2' ? 4 : 2);

      setCandlesCache((prevCache) => {
        let anyChanged = false;
        let workingCache = prevCache;
        const processed = new Set<string>();

        activeSymbols.forEach((sym) => {
          if (processed.has(sym.symbol)) return;
          processed.add(sym.symbol);
          const liveSym = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === sym.symbol) || sym;
          const res = applyTickAcrossSymbolTimeframes(workingCache, sym.symbol, liveSym.price);
          if (res.changed) {
            workingCache = res.nextCache;
            anyChanged = true;
          }
        });

        return anyChanged ? workingCache : prevCache;
      });
    };
    window.addEventListener('tv_symbols_updated', handleSymbolsUpdated);
    return () => window.removeEventListener('tv_symbols_updated', handleSymbolsUpdated);
  }, [currentSymbol.symbol, currentSymbol.price, currentSymbol.change24h, chartLayout, timeframe, layoutPaneSymbols, paneTimeframes]);

  // Load historical candles
  useEffect(() => {
    let isMounted = true;
    const targetKey = `${currentSymbol.symbol}_${timeframe}`;

    const isStale = Date.now() - (lastFetchedAtRef.current[targetKey] || 0) > 10000;
    if (!candlesCache[targetKey] || isStale) {
      fetchHistoricalCandles(currentSymbol, timeframe).then((data) => {
        if (isMounted) {
          lastFetchedAtRef.current[targetKey] = Date.now();
          setCandlesCache((prev) => ({ ...prev, [targetKey]: data }));
          if (data.length > 0) {
            dataFeedRef.current?.syncLastPrice(data[data.length - 1].close);
          }
          if (replayState.isActive) {
            setReplayState((prev) => ({
              ...prev,
              originalCandles: data,
              currentIndex: Math.max(10, Math.floor(data.length * 0.7)),
            }));
          }
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [currentSymbol.symbol, timeframe]);

  // Load Compare symbol data if active
  useEffect(() => {
    if (!comparedSymbol) {
      setCompareCandles([]);
      return;
    }

    const symObj = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === comparedSymbol);
    if (symObj) {
      fetchHistoricalCandles(symObj, timeframe).then((data) => {
        setCompareCandles(data);
      });
    }
  }, [comparedSymbol, timeframe]);

  // Connect live data feed (Binance WebSocket & DOM stream)
  useEffect(() => {
    if (replayState.isActive) return; // Freeze live feed during replay mode

    if (dataFeedRef.current) {
      dataFeedRef.current.stop();
      dataFeedRef.current = null;
    }

    const currentSym = currentSymbol;
    const streamKey = `${currentSymbol.symbol}_${timeframe}`;

    dataFeedRef.current = new LiveDataFeed(
      currentSymbol,
      timeframe,
      (updatedCandle) => {
        // Keep shared symbol price synchronized with live Bid/Ask feed
        const catalogSym = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === currentSym.symbol);
        if (catalogSym) {
          catalogSym.price = updatedCandle.close;
        }

        // Update ALL cached timeframes for this symbol every second according to Bid/Ask price
        setCandlesCache((cache) => {
          const { nextCache, changed } = applyTickAcrossSymbolTimeframes(
            cache,
            currentSym.symbol,
            updatedCandle.close,
            streamKey,
            updatedCandle
          );
          return changed ? nextCache : cache;
        });

        // Update symbol price only if changed
        setCurrentSymbol((prevSym) => {
          if (prevSym.symbol !== currentSym.symbol || prevSym.price === updatedCandle.close) return prevSym;
          return {
            ...prevSym,
            price: updatedCandle.close,
          };
        });

        // Check active Price Alerts (only create new array if an alert triggers)
        setAlerts((prevAlerts) => {
          if (prevAlerts.length === 0) return prevAlerts;
          let changed = false;
          const next = prevAlerts.map((alt) => {
            if (alt.symbol === currentSymbol.symbol && !alt.triggered) {
              const triggered =
                (alt.condition === 'crossing_up' && updatedCandle.close >= alt.targetPrice) ||
                (alt.condition === 'crossing_down' && updatedCandle.close <= alt.targetPrice) ||
                (alt.condition === 'greater_than' && updatedCandle.close > alt.targetPrice) ||
                (alt.condition === 'less_than' && updatedCandle.close < alt.targetPrice);

              if (triggered) {
                changed = true;
                if (alt.sound) sounds.playAlertChime();
                if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
                  try {
                    new Notification(`Trade Screener Alert: ${alt.symbol}`, {
                      body: `${alt.symbol} ${alt.condition.replace(/_/g, ' ')} ${alt.targetPrice} (Now: ${updatedCandle.close})`,
                    });
                  } catch {}
                }
                return { ...alt, triggered: true };
              }
            }
            return alt;
          });
          return changed ? next : prevAlerts;
        });

        // Update Paper Positions Unrealized PnL (skip if empty)
        setPaperPositions((prevPos) => {
          if (prevPos.length === 0) return prevPos;
          let changed = false;
          const next = prevPos.map((pos) => {
            if (pos.symbol === currentSymbol.symbol && pos.currentPrice !== updatedCandle.close) {
              changed = true;
              const diff =
                pos.side === 'long'
                  ? updatedCandle.close - pos.entryPrice
                  : pos.entryPrice - updatedCandle.close;
              const unrealizedPnL = diff * pos.amount;
              const unrealizedPnLPercent = (diff / pos.entryPrice) * 100;
              return {
                ...pos,
                currentPrice: updatedCandle.close,
                unrealizedPnL,
                unrealizedPnLPercent,
              };
            }
            return pos;
          });
          return changed ? next : prevPos;
        });
      },
      (tick) => {
        setTrades((prev) => [tick, ...prev.slice(0, 40)]);
      },
      (newBids, newAsks) => {
        setBids(newBids);
        setAsks(newAsks);
      }
    );

    return () => {
      dataFeedRef.current?.stop();
    };
  }, [currentSymbol.symbol, timeframe, replayState.isActive, tabReloadNonce]);

  // Recalculate Paper Account Equity when positions change
  useEffect(() => {
    const totalUnrealized = paperPositions.reduce((acc, p) => acc + p.unrealizedPnL, 0);
    const marginUsed = paperPositions.reduce((acc, p) => acc + p.entryPrice * p.amount * 0.1, 0); // 10x leverage margin

    setPaperAccount((prev) => ({
      ...prev,
      equity: prev.balance + totalUnrealized,
      unrealizedPnL: totalUnrealized,
      marginUsed,
      freeMargin: Math.max(0, prev.balance + totalUnrealized - marginUsed),
    }));
  }, [paperPositions]);

  // Bar Replay Logic (TradingView-style cut-point selection + playback)
  const handleToggleReplay = () => {
    if (!replayState.isActive) {
      if (!entitlements.allowReplay) {
        openSubscriptionModal('Bar Replay Mode');
        return;
      }
      if (candles.length < 2) return;
      setReplayState({
        isActive: true,
        isSelectingCut: true,
        isPlaying: false,
        speedMs: replayState.speedMs || 1000,
        originalCandles: candles,
        currentIndex: candles.length,
      });
    } else {
      if (replayTimerRef.current) {
        clearInterval(replayTimerRef.current);
        replayTimerRef.current = null;
      }
      if (replayState.originalCandles.length > 0) {
        setCandles(replayState.originalCandles);
      }
      setReplayState((prev) => ({
        isActive: false,
        isSelectingCut: false,
        isPlaying: false,
        speedMs: prev.speedMs || 1000,
        originalCandles: [],
        currentIndex: 0,
      }));
    }
  };

  const handleJumpToReplay = () => {
    if (!replayState.isActive) return;
    setReplayState((prev) => ({
      ...prev,
      isPlaying: false,
      isSelectingCut: true,
    }));
  };

  const handleSelectReplayCut = (cutIndex: number) => {
    setReplayState((prev) => {
      if (!prev.isActive || prev.originalCandles.length === 0) return prev;
      const clampedIdx = Math.max(1, Math.min(prev.originalCandles.length, cutIndex + 1));
      return {
        ...prev,
        isSelectingCut: false,
        isPlaying: false,
        currentIndex: clampedIdx,
      };
    });
  };

  const handleStepReplay = () => {
    setReplayState((prev) => {
      if (!prev.isActive || prev.isSelectingCut || prev.currentIndex >= prev.originalCandles.length) {
        return prev;
      }
      return {
        ...prev,
        isPlaying: false,
        currentIndex: prev.currentIndex + 1,
      };
    });
  };

  const handlePlayReplay = () => {
    setReplayState((prev) => {
      if (!prev.isActive || prev.isSelectingCut) return prev;
      if (prev.isPlaying) {
        return { ...prev, isPlaying: false };
      }
      if (prev.currentIndex >= prev.originalCandles.length) {
        return prev;
      }
      return { ...prev, isPlaying: true };
    });
  };

  const handleReplaySpeedChange = (speedMs: number) => {
    setReplayState((prev) => ({ ...prev, speedMs }));
  };

  // Exit Bar Replay cleanly if user switches symbol or timeframe
  useEffect(() => {
    setReplayState((prev) =>
      prev.isActive
        ? {
            isActive: false,
            isSelectingCut: false,
            isPlaying: false,
            speedMs: prev.speedMs || 1000,
            originalCandles: [],
            currentIndex: 0,
          }
        : prev
    );
  }, [currentSymbol.symbol, timeframe]);

  // Sync chart candles with Bar Replay state
  useEffect(() => {
    if (!replayState.isActive || replayState.originalCandles.length === 0) return;
    if (replayState.isSelectingCut) {
      setCandles(replayState.originalCandles);
    } else {
      setCandles(replayState.originalCandles.slice(0, Math.max(1, replayState.currentIndex)));
    }
  }, [replayState.isActive, replayState.isSelectingCut, replayState.currentIndex, replayState.originalCandles]);

  // Bar Replay playback interval
  useEffect(() => {
    if (!replayState.isActive || !replayState.isPlaying || replayState.isSelectingCut) {
      if (replayTimerRef.current) {
        clearInterval(replayTimerRef.current);
        replayTimerRef.current = null;
      }
      return;
    }
    const timer = window.setInterval(() => {
      setReplayState((prev) => {
        if (!prev.isActive || !prev.isPlaying || prev.isSelectingCut) return prev;
        if (prev.currentIndex >= prev.originalCandles.length) {
          return { ...prev, isPlaying: false };
        }
        return { ...prev, currentIndex: prev.currentIndex + 1 };
      });
    }, replayState.speedMs);
    replayTimerRef.current = timer;
    return () => {
      clearInterval(timer);
      if (replayTimerRef.current === timer) replayTimerRef.current = null;
    };
  }, [replayState.isActive, replayState.isPlaying, replayState.isSelectingCut, replayState.speedMs]);

  // Floating flash notification for Ctrl+S local save
  const [saveFlashMsg, setSaveFlashMsg] = useState<{ text: string; success: boolean } | null>(null);

  // Build complete snapshot of EVERY setting, drawing, indicator, watchlist, and workspace preference
  const buildFullStatePayload = () => {
    const readJsonLS = (key: string) => {
      try {
        const val = localStorage.getItem(key);
        return val ? JSON.parse(val) : undefined;
      } catch {
        return undefined;
      }
    };

    return {
      version: '1.1.0',
      savedAt: new Date().toISOString(),
      currentSymbol: currentSymbol.symbol,
      timeframe,
      chartLayout,
      chartType,
      isDarkMode,
      accentColor,
      siteFont,
      siteLanguage,
      timezone: currentTimezone,
      paneTimeframes,
      layoutPaneSymbols: layoutPaneSymbols.map((s) => s.symbol),
      favoriteTools,
      symbolSettings,
      symbolDrawings,
      symbolIndicators,
      drawingsHidden,
      drawingsLocked,
      magnetMode,
      tabs:
        typeof window !== 'undefined' && window.innerWidth <= 768 && lastCloudDesktopTabsRef.current.tabs?.length
          ? lastCloudDesktopTabsRef.current.tabs
          : tabs.map((t) => ({ ...t, symbol: t.symbol })),
      activeTabId:
        typeof window !== 'undefined' && window.innerWidth <= 768 && lastCloudDesktopTabsRef.current.activeTabId
          ? lastCloudDesktopTabsRef.current.activeTabId
          : activeTabId,
      alerts,
      pineCode,
      watchlistSymbols: readJsonLS('tv_watchlist_symbols_v1'),
      watchlistSort: readJsonLS('tv_watchlist_sort_v1'),
      watchlistCategory: localStorage.getItem('tv_watchlist_category_v1') || 'all',
      customSymbols: readJsonLS('tv_custom_symbols_v1'),
      subPaneHeights: readJsonLS('tv_subpane_heights_map'),
      collapsedSubPanes: readJsonLS('tv_collapsed_subpanes'),
      areSubPanesHidden: localStorage.getItem('tv_subpanes_hidden') === 'true',
      toolPreferences: readJsonLS('tv_tool_settings_v1'),
      importedIndicators: readJsonLS('tv_imported_indicators_v1'),
      defaultMultiMaTemplate,
      globalIndicators,
      accountDisplayName: customAccountName,
    };
  };

  const latestBuildPayloadRef = useRef(buildFullStatePayload);
  latestBuildPayloadRef.current = buildFullStatePayload;
  const lastCloudDesktopTabsRef = useRef<{ tabs?: WorkspaceTab[]; activeTabId?: string }>({});

  const applyCloudSettings = (data: any) => {
    if (!data || typeof data !== 'object' || Object.keys(data).length === 0) return;
    cloudHydratingRef.current = true;
    if (typeof data.savedAt === 'string') {
      lastServerSavedAtRef.current = data.savedAt;
    }
    try {
      if (Array.isArray(data.customSymbols) && data.customSymbols.length > 0) {
        try {
          localStorage.setItem('tv_custom_symbols_v1', JSON.stringify(data.customSymbols));
          for (const cs of data.customSymbols) {
            if (cs && cs.symbol && !COMPREHENSIVE_SYMBOLS.some((s) => s.symbol.toUpperCase() === cs.symbol.toUpperCase())) {
              COMPREHENSIVE_SYMBOLS.push(cs);
            }
          }
          window.dispatchEvent(new CustomEvent('tv_symbols_updated', { detail: COMPREHENSIVE_SYMBOLS }));
        } catch {}
      }
      if (data.chartType) setChartType(data.chartType);
      if (typeof data.isDarkMode === 'boolean') setIsDarkMode(data.isDarkMode);
      if (typeof data.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.accentColor)) {
        setAccentColor(data.accentColor);
      }
      if (data.timezone) {
        setCurrentTimezone(data.timezone);
        try { localStorage.setItem('tv_chart_timezone', data.timezone); } catch {}
      }
      if (typeof data.drawingsHidden === 'boolean') setDrawingsHidden(data.drawingsHidden);
      if (typeof data.magnetMode === 'boolean') setMagnetMode(data.magnetMode);
      if (typeof data.accountDisplayName === 'string') {
        setCustomAccountName(data.accountDisplayName);
        try {
          if (data.accountDisplayName) {
            localStorage.setItem('tv_account_display_name_v1', data.accountDisplayName);
          } else {
            localStorage.removeItem('tv_account_display_name_v1');
          }
        } catch {}
      }
      if (typeof data.pineCode === 'string') setPineCode(data.pineCode);
      if (data.symbolSettings && typeof data.symbolSettings === 'object') {
        setSymbolSettings(data.symbolSettings);
        try { localStorage.setItem('tv_symbol_settings_v2', JSON.stringify(data.symbolSettings)); } catch {}
      }
      if (data.symbolDrawings && typeof data.symbolDrawings === 'object') {
        setSymbolDrawings(data.symbolDrawings);
        try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(data.symbolDrawings)); } catch {}
      }
      if (data.symbolIndicators && typeof data.symbolIndicators === 'object') {
        setSymbolIndicators(data.symbolIndicators);
        try { localStorage.setItem('tv_symbol_indicators_v2', JSON.stringify(data.symbolIndicators)); } catch {}
      }
      if (data.siteFont) {
        setSiteFont(data.siteFont);
        try { localStorage.setItem('tv_site_font', data.siteFont); } catch {}
      }
      if (data.siteLanguage) {
        setSiteLanguage(data.siteLanguage as SiteLanguageCode);
        try { localStorage.setItem('tv_site_language', data.siteLanguage); } catch {}
      }
      if (Array.isArray(data.favoriteTools)) {
        setFavoriteTools(data.favoriteTools);
      }
      if (Array.isArray(data.alerts)) {
        setAlerts(data.alerts);
        try { localStorage.setItem('tv_price_alerts_v1', JSON.stringify(data.alerts)); } catch {}
      }
      if (Array.isArray(data.watchlistSymbols)) {
        try {
          localStorage.setItem('tv_watchlist_symbols_v1', JSON.stringify(data.watchlistSymbols));
          window.dispatchEvent(new CustomEvent('tv_watchlist_updated', { detail: data.watchlistSymbols }));
        } catch {}
      }
      if (data.toolPreferences && typeof data.toolPreferences === 'object') {
        try { localStorage.setItem('tv_tool_settings_v1', JSON.stringify(data.toolPreferences)); } catch {}
      }
      if (data.defaultMultiMaTemplate && data.defaultMultiMaTemplate.type === 'MultiMA') {
        setDefaultMultiMaTemplate(data.defaultMultiMaTemplate);
        try { localStorage.setItem('tv_multima_default_template_v1', JSON.stringify(data.defaultMultiMaTemplate)); } catch {}
      }
      if (Array.isArray(data.tabs) && data.tabs.length > 0) {
        lastCloudDesktopTabsRef.current = {
          tabs: data.tabs,
          activeTabId: typeof data.activeTabId === 'string' ? data.activeTabId : data.tabs[0]?.id,
        };
        const isDesktopViewport = typeof window === 'undefined' || window.innerWidth > 768;
        if (isDesktopViewport) {
          setTabs(data.tabs);
          try {
            localStorage.setItem('tv_workspace_tabs_v1', JSON.stringify(data.tabs));
          } catch {}
          const nextActiveId =
            typeof data.activeTabId === 'string' && data.tabs.some((t: any) => t.id === data.activeTabId)
              ? data.activeTabId
              : data.tabs[0]?.id;
          if (nextActiveId) {
            setActiveTabId(nextActiveId);
            try {
              localStorage.setItem('tv_active_tab_id_v1', nextActiveId);
            } catch {}
            const activeTabObj = data.tabs.find((t: any) => t.id === nextActiveId);
            if (activeTabObj?.symbol) {
              const foundSym =
                COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === activeTabObj.symbol.symbol) ||
                activeTabObj.symbol;
              setCurrentSymbol(foundSym);
            }
            if (activeTabObj?.timeframe) setTimeframe(activeTabObj.timeframe);
            if (activeTabObj?.chartType) setChartType(activeTabObj.chartType);
          }
        }
      }
      if (Array.isArray(data.globalIndicators)) {
        setGlobalIndicators(data.globalIndicators);
        try { localStorage.setItem('tv_global_indicators_v1', JSON.stringify(data.globalIndicators)); } catch {}
      }
    } finally {
      window.setTimeout(() => {
        cloudHydratingRef.current = false;
        window.dispatchEvent(new Event('resize'));
      }, 1500);
    }
  };

  const handlePullFromCloud = async () => {
    if (!authUser) return;
    const res = await fetchCloudUserSettings();
    if (res?.settings && typeof res.settings === 'object') {
      applyCloudSettings(res.settings);
      setLastCloudSyncedAt(Date.now());
    }
  };

  const handleForceCloudSync = async () => {
    if (!authUser) return;
    const payload = latestBuildPayloadRef.current();
    await saveCloudUserSettings(payload);
    setLastCloudSyncedAt(Date.now());
  };

  const resetAccountScopedWorkspace = () => {
    setSymbolDrawings({});
    setUndoStack([]);
    setRedoStack([]);
    setCustomAccountName('');
    setAlerts([]);
    try {
      localStorage.removeItem('tv_symbol_drawings_v1');
      localStorage.removeItem('tv_account_display_name_v1');
      localStorage.removeItem('tv_price_alerts_v1');
    } catch {}
  };

  const handleAuthSuccess = (user: AuthUser, cloudSettings: any) => {
    setAuthUser(user);
    setIsAuthModalOpen(false);
    setMobileTab('chart');
    if (cloudSettings && typeof cloudSettings === 'object' && Object.keys(cloudSettings).length > 0) {
      if (!cloudSettings.symbolDrawings) {
        setSymbolDrawings({});
        try { localStorage.removeItem('tv_symbol_drawings_v1'); } catch {}
      }
      if (typeof cloudSettings.accountDisplayName !== 'string') {
        setCustomAccountName('');
        try { localStorage.removeItem('tv_account_display_name_v1'); } catch {}
      }
      applyCloudSettings(cloudSettings);
      setLastCloudSyncedAt(Date.now());
    } else {
      // First login on a fresh account: start with clean empty drawings/profile (never inherit previous account's drawings)
      resetAccountScopedWorkspace();
      const freshPayload = {
        ...latestBuildPayloadRef.current(),
        symbolDrawings: {},
        accountDisplayName: '',
        alerts: [],
      };
      saveCloudUserSettings(freshPayload)
        .then(() => setLastCloudSyncedAt(Date.now()))
        .catch(() => {});
    }
  };

  const handleAuthLogout = () => {
    setAuthUser(null);
    setLastCloudSyncedAt(null);
    resetAccountScopedWorkspace();
  };

  // Restore cloud auth session (and capture #auth_token=... from Google OAuth callback / Android deep-link)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const processAuthFragment = (rawFragment: string) => {
      let openAuthAfterError: string | null = null;
      const clean = (rawFragment || '').replace(/^#/, '');
      if (clean.includes('auth_token=')) {
        const params = new URLSearchParams(clean);
        const token = params.get('auth_token');
        if (token) {
          setStoredAuthToken(token);
        }
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (clean.includes('auth_error=')) {
        const params = new URLSearchParams(clean);
        openAuthAfterError = params.get('auth_error');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }

      fetchCurrentSession()
        .then((session) => {
          if (session?.user) {
            handleAuthSuccess(session.user, session.settings);
          } else if (openAuthAfterError) {
            setIsAuthModalOpen(true);
          }
        })
        .catch(() => {});
    };

    (window as any).__tvCompleteOAuth = processAuthFragment;
    const onHashChange = () => {
      if (window.location.hash && (window.location.hash.includes('auth_token=') || window.location.hash.includes('auth_error='))) {
        processAuthFragment(window.location.hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);

    processAuthFragment(window.location.hash || '');

    return () => {
      window.removeEventListener('hashchange', onHashChange);
      if ((window as any).__tvCompleteOAuth === processAuthFragment) {
        delete (window as any).__tvCompleteOAuth;
      }
    };
  }, []);

  // Debounced automatic cloud settings sync for signed-in subscribers (150ms)
  useEffect(() => {
    if (!authUser || cloudHydratingRef.current) {
      pendingLocalSyncRef.current = false;
      return;
    }
    pendingLocalSyncRef.current = true;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled || cloudHydratingRef.current) {
        pendingLocalSyncRef.current = false;
        return;
      }
      const payload = latestBuildPayloadRef.current();
      lastServerSavedAtRef.current = payload.savedAt;
      saveCloudUserSettings(payload)
        .then((res) => {
          if (res?.updatedAt) lastServerUpdatedAtNumRef.current = res.updatedAt;
          setLastCloudSyncedAt(Date.now());
          try {
            if (typeof BroadcastChannel !== 'undefined') {
              const ch = new BroadcastChannel('tv_cloud_sync');
              ch.postMessage({ userId: authUser.id, settings: payload, updatedAt: res?.updatedAt || Date.now() });
              ch.close();
            }
          } catch {}
        })
        .catch(() => {})
        .finally(() => {
          pendingLocalSyncRef.current = false;
        });
    }, 1500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      pendingLocalSyncRef.current = false;
    };
  }, [
    authUser,
    chartType,
    isDarkMode,
    accentColor,
    siteFont,
    siteLanguage,
    currentTimezone,
    favoriteTools,
    symbolSettings,
    symbolDrawings,
    symbolIndicators,
    drawingsHidden,
    drawingsLocked,
    magnetMode,
    alerts,
    pineCode,
    defaultMultiMaTemplate,
    globalIndicators,
    ...(typeof window === 'undefined' || window.innerWidth > 768 ? [tabs, activeTabId] : [null, null]),
  ]);

  // Cross-device live sync: 0ms same-device BroadcastChannel + 1s lightweight pull when visible
  useEffect(() => {
    if (!authUser) return;
    let inFlight = false;
    const pullLatestFromCloud = () => {
      if (inFlight || pendingLocalSyncRef.current || cloudHydratingRef.current) return;
      inFlight = true;
      fetchCloudUserSettings(lastServerUpdatedAtNumRef.current)
        .then((res) => {
          if (res?.updatedAt) lastServerUpdatedAtNumRef.current = res.updatedAt;
          if (res?.unchanged) return;
          const remote = res?.settings;
          if (!remote || typeof remote !== 'object') return;
          const remoteStamp = remote.savedAt || (res?.updatedAt ? String(res.updatedAt) : null);
          if (
            remoteStamp &&
            remoteStamp !== lastServerSavedAtRef.current &&
            !pendingLocalSyncRef.current &&
            !cloudHydratingRef.current
          ) {
            applyCloudSettings(remote);
            if (remoteStamp) lastServerSavedAtRef.current = remoteStamp;
            setLastCloudSyncedAt(Date.now());
          }
        })
        .catch(() => {})
        .finally(() => {
          inFlight = false;
        });
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('tv_cloud_sync');
        bc.onmessage = (ev) => {
          const msg = ev.data;
          if (!msg || msg.userId !== authUser.id || !msg.settings) return;
          if (msg.settings.savedAt && msg.settings.savedAt !== lastServerSavedAtRef.current) {
            if (msg.updatedAt) lastServerUpdatedAtNumRef.current = msg.updatedAt;
            applyCloudSettings(msg.settings);
            lastServerSavedAtRef.current = msg.settings.savedAt;
            setLastCloudSyncedAt(Date.now());
          }
        };
      }
    } catch {}

    const onVisibility = () => {
      if (document.visibilityState === 'visible') pullLatestFromCloud();
    };
    (window as any).__tvPullCloudSync = pullLatestFromCloud;
    pullLatestFromCloud();
    window.addEventListener('focus', pullLatestFromCloud);
    window.addEventListener('pageshow', pullLatestFromCloud);
    document.addEventListener('resume', pullLatestFromCloud);
    document.addEventListener('visibilitychange', onVisibility);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') pullLatestFromCloud();
    }, 30000);
    return () => {
      if ((window as any).__tvPullCloudSync === pullLatestFromCloud) {
        delete (window as any).__tvPullCloudSync;
      }
      window.removeEventListener('focus', pullLatestFromCloud);
      window.removeEventListener('pageshow', pullLatestFromCloud);
      document.removeEventListener('resume', pullLatestFromCloud);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(intervalId);
      try { bc?.close(); } catch {}
    };
  }, [authUser]);

  const persistPayloadToLocalStorage = (payload: ReturnType<typeof buildFullStatePayload>) => {
    try {
      localStorage.setItem('tv_saved_chart_state', JSON.stringify(payload));
      localStorage.setItem('tv_symbol_settings_v2', JSON.stringify(payload.symbolSettings));
      localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(payload.symbolDrawings));
      localStorage.setItem('tv_symbol_indicators_v2', JSON.stringify(payload.symbolIndicators));
      localStorage.setItem('tv_pane_timeframes_v1', JSON.stringify(payload.paneTimeframes));
      localStorage.setItem('tv_site_font', payload.siteFont);
      localStorage.setItem('tv_chart_timezone', payload.timezone);
      localStorage.setItem('tv_theme', payload.isDarkMode ? 'dark' : 'light');
      localStorage.setItem('tv_favorites_tools_v1', JSON.stringify(payload.favoriteTools));
      localStorage.setItem('tv_chart_layout_v1', payload.chartLayout);
      localStorage.setItem('tv_chart_type_v1', payload.chartType);
      localStorage.setItem('tv_price_alerts_v1', JSON.stringify(payload.alerts));
      localStorage.setItem('tv_last_autosave_at', payload.savedAt);
    } catch {}
  };

  // Load saved state from saved_chart_state.json on initial app mount (only when not signed in)
  useEffect(() => {
    try {
      if (localStorage.getItem('tv_auth_token_v1')) return;
    } catch {}
    const applySavedData = (data: any) => {
      if (!data || typeof data !== 'object') return;
      if (Array.isArray(data.customSymbols) && data.customSymbols.length > 0) {
        try {
          const existing = localStorage.getItem('tv_custom_symbols_v1');
          if (!existing) {
            localStorage.setItem('tv_custom_symbols_v1', JSON.stringify(data.customSymbols));
          }
          for (const cs of data.customSymbols) {
            if (cs && cs.symbol && !COMPREHENSIVE_SYMBOLS.some((s) => s.symbol.toUpperCase() === cs.symbol.toUpperCase())) {
              COMPREHENSIVE_SYMBOLS.push(cs);
            }
          }
          window.dispatchEvent(new CustomEvent('tv_symbols_updated', { detail: COMPREHENSIVE_SYMBOLS }));
        } catch {}
      }
      if (data.chartType) setChartType(data.chartType);
      if (typeof data.isDarkMode === 'boolean') setIsDarkMode(data.isDarkMode);
      if (typeof data.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.accentColor)) {
        setAccentColor(data.accentColor);
      }
      if (data.timezone) {
        let existingTz: string | null = null;
        try {
          existingTz = localStorage.getItem('tv_chart_timezone');
        } catch {}
        if (!existingTz) {
          setCurrentTimezone(data.timezone);
          try { localStorage.setItem('tv_chart_timezone', data.timezone); } catch {}
        }
      }
      if (typeof data.drawingsHidden === 'boolean') setDrawingsHidden(data.drawingsHidden);
      if (typeof data.magnetMode === 'boolean') setMagnetMode(data.magnetMode);
      if (typeof data.accountDisplayName === 'string') {
        setCustomAccountName(data.accountDisplayName);
        try {
          if (data.accountDisplayName) {
            localStorage.setItem('tv_account_display_name_v1', data.accountDisplayName);
          } else {
            localStorage.removeItem('tv_account_display_name_v1');
          }
        } catch {}
      }
      if (data.pineCode && typeof data.pineCode === 'string') setPineCode(data.pineCode);

      if (data.symbolSettings && Object.keys(data.symbolSettings).length > 0) {
        setSymbolSettings((prev) => {
          const next = { ...data.symbolSettings, ...prev };
          try { localStorage.setItem('tv_symbol_settings_v2', JSON.stringify(next)); } catch {}
          return next;
        });
      }
      if (data.symbolDrawings && typeof data.symbolDrawings === 'object') {
        setSymbolDrawings((prev) => {
          const allKeys = Array.from(new Set([...Object.keys(data.symbolDrawings), ...Object.keys(prev)]));
          const merged: Record<string, DrawingElement[]> = {};
          for (const k of allKeys) {
            merged[k] = (prev[k] && prev[k].length > 0) ? prev[k] : (data.symbolDrawings[k] || []);
          }
          try { localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(merged)); } catch {}
          return merged;
        });
      }
      if (data.paneTimeframes) {
        setPaneTimeframes((prev) => {
          const next = { ...data.paneTimeframes, ...prev };
          try { localStorage.setItem('tv_pane_timeframes_v1', JSON.stringify(next)); } catch {}
          return next;
        });
      }
      if (data.siteFont) {
        setSiteFont(data.siteFont);
        try { localStorage.setItem('tv_site_font', data.siteFont); } catch {}
      }
      if (data.siteLanguage) {
        setSiteLanguage(data.siteLanguage as SiteLanguageCode);
        try { localStorage.setItem('tv_site_language', data.siteLanguage); } catch {}
      }
      if (data.favoriteTools && Array.isArray(data.favoriteTools)) {
        setFavoriteTools(data.favoriteTools);
      }
      if (Array.isArray(data.watchlistSymbols) && data.watchlistSymbols.length > 0) {
        try {
          if (!localStorage.getItem('tv_watchlist_symbols_v1')) {
            localStorage.setItem('tv_watchlist_symbols_v1', JSON.stringify(data.watchlistSymbols));
            window.dispatchEvent(new CustomEvent('tv_watchlist_updated', { detail: data.watchlistSymbols }));
          }
        } catch {}
      }
      if (data.watchlistSort && !localStorage.getItem('tv_watchlist_sort_v1')) {
        try { localStorage.setItem('tv_watchlist_sort_v1', JSON.stringify(data.watchlistSort)); } catch {}
      }
      if (data.watchlistCategory && !localStorage.getItem('tv_watchlist_category_v1')) {
        try { localStorage.setItem('tv_watchlist_category_v1', String(data.watchlistCategory)); } catch {}
      }
      if (data.subPaneHeights && !localStorage.getItem('tv_subpane_heights_map')) {
        try { localStorage.setItem('tv_subpane_heights_map', JSON.stringify(data.subPaneHeights)); } catch {}
      }
      if (data.collapsedSubPanes && !localStorage.getItem('tv_collapsed_subpanes')) {
        try { localStorage.setItem('tv_collapsed_subpanes', JSON.stringify(data.collapsedSubPanes)); } catch {}
      }
      if (typeof data.areSubPanesHidden === 'boolean' && localStorage.getItem('tv_subpanes_hidden') === null) {
        try { localStorage.setItem('tv_subpanes_hidden', String(data.areSubPanesHidden)); } catch {}
      }
      if (data.toolPreferences && !localStorage.getItem('tv_tool_settings_v1')) {
        try { localStorage.setItem('tv_tool_settings_v1', JSON.stringify(data.toolPreferences)); } catch {}
      }
      if (data.importedIndicators && !localStorage.getItem('tv_imported_indicators_v1')) {
        try { localStorage.setItem('tv_imported_indicators_v1', JSON.stringify(data.importedIndicators)); } catch {}
      }
      if (data.defaultMultiMaTemplate && data.defaultMultiMaTemplate.type === 'MultiMA' && !localStorage.getItem('tv_multima_default_template_v1')) {
        setDefaultMultiMaTemplate(data.defaultMultiMaTemplate);
        try { localStorage.setItem('tv_multima_default_template_v1', JSON.stringify(data.defaultMultiMaTemplate)); } catch {}
      }
    };

    const isLocalDev =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    if (!isLocalDev) {
      fetch('/saved_chart_state.json')
        .then((r) => (r.ok ? r.json() : null))
        .then((staticData) => {
          if (staticData) applySavedData(staticData);
        })
        .catch(() => {});
      return;
    }

    fetch('/api/load-state')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          applySavedData(data);
        } else {
          // Fallback to static public file (e.g. on GitHub Pages)
          fetch('/saved_chart_state.json')
            .then((r) => (r.ok ? r.json() : null))
            .then((staticData) => {
              if (staticData) applySavedData(staticData);
            })
            .catch(() => {});
        }
      })
      .catch(() => {
        fetch('/saved_chart_state.json')
          .then((r) => (r.ok ? r.json() : null))
          .then((staticData) => {
            if (staticData) applySavedData(staticData);
          })
          .catch(() => {});
      });
  }, []);

  // Automatic background auto-sync on change (800ms debounce)
  const autoSaveTimerRef = useRef<any>(null);
  const isInitialLoadRef = useRef(true);

  useEffect(() => {
    if (isInitialLoadRef.current) {
      isInitialLoadRef.current = false;
      return;
    }

    const payload = buildFullStatePayload();
    persistPayloadToLocalStorage(payload);

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    const isLocalDev =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (isLocalDev) {
      autoSaveTimerRef.current = setTimeout(() => {
        fetch('/api/save-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => {});
      }, 800);
    }

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [
    symbolDrawings,
    symbolSettings,
    symbolIndicators,
    currentSymbol.symbol,
    timeframe,
    chartLayout,
    chartType,
    isDarkMode,
    accentColor,
    siteFont,
    siteLanguage,
    currentTimezone,
    paneTimeframes,
    layoutPaneSymbols,
    favoriteTools,
    drawingsHidden,
    drawingsLocked,
    magnetMode,
    alerts,
    pineCode,
    tabs,
    activeTabId,
  ]);

  // Guaranteed periodic auto-save of EVERY setting every 10 seconds + on tab unload
  useEffect(() => {
    const isLocalDev =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    const runPeriodicSave = () => {
      const payload = latestBuildPayloadRef.current();
      persistPayloadToLocalStorage(payload);
      if (isLocalDev) {
        fetch('/api/save-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => {});
      }
    };

    const intervalId = window.setInterval(runPeriodicSave, 10000);

    const handleBeforeUnload = () => {
      const payload = latestBuildPayloadRef.current();
      persistPayloadToLocalStorage(payload);
      if (isLocalDev) {
        try {
          navigator.sendBeacon(
            '/api/save-state',
            new Blob([JSON.stringify(payload)], { type: 'application/json' })
          );
        } catch {}
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  // Save all settings, drawings, indicators silently in the background (requires login)
  const handleSaveAllSettingsLocally = async () => {
    if (!authUser) {
      setIsAuthModalOpen(true);
      return;
    }
    const payload = buildFullStatePayload();
    persistPayloadToLocalStorage(payload);
    lastServerSavedAtRef.current = payload.savedAt;
    saveCloudUserSettings(payload)
      .then((res) => {
        if (res?.updatedAt) lastServerUpdatedAtNumRef.current = res.updatedAt;
        setLastCloudSyncedAt(Date.now());
      })
      .catch(() => {});
    if (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ) {
      fetch('/api/save-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {});
    }
  };

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      // Ctrl+Shift+S: Take Screenshot & Copy to Clipboard
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key.toLowerCase() === 's' || e.code === 'KeyS')) {
        e.preventDefault();
        handleTakeSnapshot();
        return;
      }

      // Ctrl+S: Save all settings to local PC for GitHub push
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key.toLowerCase() === 's' || e.code === 'KeyS')) {
        e.preventDefault();
        handleSaveAllSettingsLocally();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        e.preventDefault();
        handleRedo();
      } else if (e.altKey && e.key.toLowerCase() === 't') {
        setActiveDrawingTool('trendline');
      } else if (e.altKey && e.key.toLowerCase() === 'h') {
        setActiveDrawingTool('horizontal');
      } else if (e.altKey && e.key.toLowerCase() === 'f') {
        setActiveDrawingTool('fibonacci');
      } else if (e.altKey && e.key.toLowerCase() === 'c') {
        setActiveDrawingTool('crosshair');
      } else if (e.key === 'Escape') {
        setActiveDrawingTool('crosshair');
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const symList = symbolDrawings[currentSymbol.symbol] || [];
        if (symList.length > 0) {
          handleDeleteDrawing(symList[symList.length - 1].id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSymbol.symbol, symbolDrawings, symbolSettings, symbolIndicators, paneTimeframes, siteFont, chartLayout, favoriteTools, handleUndo, handleRedo]);

  // Handlers for Paper Trading execution
  const handleExecutePaperOrder = (order: PaperOrder) => {
    setPaperOrders((prev) => [order, ...prev]);

    // Check if symbol already has a position
    const existingIdx = paperPositions.findIndex((p) => p.symbol === order.symbol);
    const orderCost = (order.price ?? currentSymbol.price) * order.amount;

    if (existingIdx >= 0) {
      // Modify position
      setPaperPositions((prev) =>
        prev.map((p, idx) =>
          idx === existingIdx
            ? {
                ...p,
                amount: p.amount + order.amount,
                entryPrice: (p.entryPrice * p.amount + orderCost) / (p.amount + order.amount),
              }
            : p
        )
      );
    } else {
      // Add position
      const newPos: PaperPosition = {
        symbol: order.symbol,
        side: order.side === 'buy' ? 'long' : 'short',
        amount: order.amount,
        entryPrice: order.price ?? currentSymbol.price,
        currentPrice: currentSymbol.price,
        unrealizedPnL: 0,
        unrealizedPnLPercent: 0,
        time: Math.floor(Date.now() / 1000),
      };
      setPaperPositions((prev) => [...prev, newPos]);
    }
  };

  const handleClosePaperPosition = (symbol: string) => {
    const pos = paperPositions.find((p) => p.symbol === symbol);
    if (!pos) return;

    setPaperAccount((prev) => ({
      ...prev,
      balance: prev.balance + pos.unrealizedPnL,
      realizedPnL: prev.realizedPnL + pos.unrealizedPnL,
    }));

    setPaperPositions((prev) => prev.filter((p) => p.symbol !== symbol));
    sounds.playOrderFilledSound();
  };

  const handleResetPaperAccount = () => {
    setPaperAccount({
      balance: 100000,
      equity: 100000,
      unrealizedPnL: 0,
      realizedPnL: 0,
      marginUsed: 0,
      freeMargin: 100000,
    });
    setPaperPositions([]);
    setPaperOrders([]);
  };

  // Handlers for indicators
  const handleToggleIndicator = (ind: IndicatorConfig) => {
    setIndicatorsForCurrentSymbol((prev) => {
      const exists = prev.some((i) => i.type === ind.type && i.period === ind.period);
      if (exists) {
        const found = prev.find((i) => i.type === ind.type && i.period === ind.period);
        if (found) recordAction({ type: 'INDICATOR_REMOVE', indicator: found });
        return prev.filter((i) => !(i.type === ind.type && i.period === ind.period));
      } else {
        recordAction({ type: 'INDICATOR_ADD', indicator: ind });
        return [...prev, ind];
      }
    });
  };

  // Handlers for drawings (keyed & persisted per symbol)
  const handleAddDrawingForSymbol = (targetSymbol: string, drawing: DrawingElement) => {
    if (drawingsHidden) setDrawingsHidden(false);
    const fullDrawing = { ...drawing, extraData: { ...drawing.extraData, symbol: targetSymbol } };
    setSymbolDrawings((prev) => {
      const symList = prev[targetSymbol] || [];
      const updated = {
        ...prev,
        [targetSymbol]: [...symList, fullDrawing],
      };
      try {
        localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    recordAction({
      type: 'DRAWING_ADD',
      symbol: targetSymbol,
      drawing: fullDrawing,
    });
  };

  const handleUpdateDrawingForSymbol = (
    targetSymbol: string,
    drawing: DrawingElement,
    options?: { skipHistory?: boolean; prevOverride?: DrawingElement }
  ) => {
    const prevDrawing =
      options?.prevOverride ||
      (symbolDrawings[targetSymbol] || []).find((d) => d.id === drawing.id);
    setSymbolDrawings((prev) => {
      const symList = prev[targetSymbol] || [];
      const updated = {
        ...prev,
        [targetSymbol]: symList.map((d) => (d.id === drawing.id ? drawing : d)),
      };
      try {
        localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (!options?.skipHistory && prevDrawing) {
      recordAction({
        type: 'DRAWING_UPDATE',
        symbol: targetSymbol,
        prevDrawing,
        newDrawing: drawing,
      });
    }
  };

  const handleDeleteDrawingForSymbol = (targetSymbol: string, id: string) => {
    const drawing = (symbolDrawings[targetSymbol] || []).find((d) => d.id === id);
    setSymbolDrawings((prev) => {
      const symList = prev[targetSymbol] || [];
      const updated = {
        ...prev,
        [targetSymbol]: symList.filter((d) => d.id !== id),
      };
      try {
        localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (drawing) {
      recordAction({
        type: 'DRAWING_DELETE',
        symbol: targetSymbol,
        drawing,
      });
    }
  };

  const handleClearAllDrawingsForSymbol = (targetSymbol: string) => {
    const currentList = symbolDrawings[targetSymbol] || [];
    if (currentList.length === 0) return;
    setSymbolDrawings((prev) => {
      const updated = {
        ...prev,
        [targetSymbol]: [],
      };
      try {
        localStorage.setItem('tv_symbol_drawings_v1', JSON.stringify(updated));
      } catch {}
      return updated;
    });
    recordAction({
      type: 'DRAWING_CLEAR',
      symbol: targetSymbol,
      drawings: currentList,
    });
  };

  const handleAddDrawing = (drawing: DrawingElement) =>
    handleAddDrawingForSymbol(currentSymbol.symbol, drawing);

  const handleUpdateDrawing = (
    drawing: DrawingElement,
    options?: { skipHistory?: boolean; prevOverride?: DrawingElement }
  ) => handleUpdateDrawingForSymbol(currentSymbol.symbol, drawing, options);

  const handleDeleteDrawing = (id: string) =>
    handleDeleteDrawingForSymbol(currentSymbol.symbol, id);

  const handleClearAllDrawings = () =>
    handleClearAllDrawingsForSymbol(currentSymbol.symbol);

  // Handler for Pine Script Strategy execution
  const handleRunStrategy = () => {
    if (!entitlements.allowPineScript) {
      openSubscriptionModal('Pine Script Strategy Backtester');
      return;
    }
    if (candles.length > 0) {
      const result = runPineStrategy(pineCode, candles);
      setStrategyPerformance(result);
    }
  };

  const composeTradingViewScreenshot = (
    sourceCanvas: HTMLCanvasElement,
    accountLabel: string,
    dark: boolean,
    refClientWidth: number
  ): HTMLCanvasElement => {
    const scale = Math.max(1, sourceCanvas.width / Math.max(1, refClientWidth));
    const topBarH = Math.round(28 * scale);
    const bottomBarH = Math.round(34 * scale);

    const out = document.createElement('canvas');
    out.width = sourceCanvas.width;
    out.height = topBarH + sourceCanvas.height + bottomBarH;

    const ctx = out.getContext('2d');
    if (!ctx) return sourceCanvas;

    const bg = dark ? '#131722' : '#ffffff';
    const textMuted = dark ? '#b2b5be' : '#434651';
    const textPrimary = dark ? '#d1d4dc' : '#131722';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, out.width, out.height);

    // Top-left attribution header with local date/time + UTC offset
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const datePart = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const offsetMin = -now.getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const absMin = Math.abs(offsetMin);
    const offH = Math.floor(absMin / 60);
    const offM = absMin % 60;
    const utcStr = offM === 0 ? `UTC${sign}${offH}` : `UTC${sign}${offH}:${String(offM).padStart(2, '0')}`;
    const headerText = `${accountLabel} created with Trade Screener, ${datePart} ${hh}:${mm} ${utcStr}`;

    ctx.fillStyle = textMuted;
    ctx.font = `500 ${Math.round(11.5 * scale)}px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(headerText, Math.round(12 * scale), Math.round(topBarH / 2));

    // Chart body
    ctx.drawImage(sourceCanvas, 0, topBarH);

    // Bottom-left Trade Screener logo + brand name
    const footerCenterY = topBarH + sourceCanvas.height + Math.round(bottomBarH / 2);
    const logoSize = Math.round(18 * scale);
    const logoX = Math.round(12 * scale);
    const logoY = footerCenterY - Math.round(logoSize / 2);
    const s = logoSize / 24;

    ctx.save();
    ctx.translate(logoX, logoY);
    ctx.scale(s, s);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;

    // T mark
    ctx.strokeStyle = dark ? '#ffffff' : '#0a0e20';
    ctx.beginPath();
    ctx.moveTo(4.3, 7.2);
    ctx.lineTo(12, 7.2);
    ctx.moveTo(8.2, 7.2);
    ctx.lineTo(8.2, 17.3);
    ctx.stroke();

    // Upward chart line
    ctx.strokeStyle = '#00e6b4';
    ctx.beginPath();
    ctx.moveTo(11, 16.3);
    ctx.lineTo(13.9, 11.5);
    ctx.lineTo(16.3, 13.9);
    ctx.lineTo(19.9, 6.7);
    ctx.stroke();

    // Accent dot
    ctx.fillStyle = dark ? '#ffffff' : '#00d4ff';
    ctx.beginPath();
    ctx.arc(19.9, 6.7, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = textPrimary;
    ctx.font = `700 ${Math.round(14 * scale)}px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, Ubuntu, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('Trade Screener', logoX + logoSize + Math.round(7 * scale), footerCenterY);

    return out;
  };

  // Take Snapshot & Copy to Clipboard function (Ctrl+Shift+S or Camera button)
  const handleTakeSnapshot = async () => {
    const target = chartsAreaRef.current;
    if (!target) return;

    try {
      setScreenshotLoading(true);

      const rawCanvas = await html2canvas(target, {
        backgroundColor: isDarkMode ? '#131722' : '#ffffff',
        scale: Math.max(2, window.devicePixelRatio || 2),
        logging: false,
        useCORS: true,
        allowTaint: true,
        onclone: (_clonedDoc, element) => {
          // Hide floating in-chart brand badge since the screenshot adds the full bottom footer brand bar
          element.querySelectorAll('.tv-brand-chart-badge').forEach((el) => {
            (el as HTMLElement).style.display = 'none';
          });
          // Clone all live HTML5 canvases into the cloned DOM so full candlestick charts & indicators are visible
          const origCanvases = target.querySelectorAll('canvas');
          const clonedCanvases = element.querySelectorAll('canvas');
          for (let i = 0; i < origCanvases.length; i++) {
            const orig = origCanvases[i];
            const cloned = clonedCanvases[i];
            if (orig && cloned) {
              cloned.width = orig.width;
              cloned.height = orig.height;
              const ctx = cloned.getContext('2d');
              if (ctx) {
                try {
                  ctx.drawImage(orig, 0, 0);
                } catch {}
              }
            }
          }
        },
      });

      const canvas = composeTradingViewScreenshot(
        rawCanvas,
        effectiveAccountName,
        isDarkMode,
        target.clientWidth || rawCanvas.width
      );

      canvas.toBlob(async (blob) => {
        if (blob) {
          const dataUrl = canvas.toDataURL('image/png');
          try {
            await navigator.clipboard.write([
              new ClipboardItem({ 'image/png': blob }),
            ]);
            setScreenshotToast({
              visible: true,
              message: 'Chart image copied to clipboard! (Ctrl+V to paste)',
              dataUrl,
            });
            sounds.playOrderFilledSound();
          } catch (clipErr) {
            console.warn('Clipboard write permission denied, providing download fallback', clipErr);
            const link = document.createElement('a');
            link.download = `TradeScreener_${currentSymbol.symbol}_${timeframe}.png`;
            link.href = dataUrl;
            link.click();
            setScreenshotToast({
              visible: true,
              message: 'Screenshot downloaded (Clipboard write was restricted)',
              dataUrl,
            });
          }
          setTimeout(() => {
            setScreenshotToast((prev) => (prev ? { ...prev, visible: false } : null));
          }, 4500);
        }
        setScreenshotLoading(false);
      }, 'image/png');
    } catch (err) {
      console.error('Screenshot failed', err);
      setScreenshotLoading(false);
      if (chartApiRef.current) {
        try {
          const rawFallback = chartApiRef.current.takeScreenshot();
          const fallbackCanvas = composeTradingViewScreenshot(
            rawFallback,
            effectiveAccountName,
            isDarkMode,
            target.clientWidth || rawFallback.width
          );
          fallbackCanvas.toBlob(async (blob) => {
            if (blob) {
              const dataUrl = fallbackCanvas.toDataURL('image/png');
              try {
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                setScreenshotToast({
                  visible: true,
                  message: 'Chart image copied to clipboard! (Ctrl+V to paste)',
                  dataUrl,
                });
                sounds.playOrderFilledSound();
              } catch {
                const link = document.createElement('a');
                link.download = `TradeScreener_${currentSymbol.symbol}_${timeframe}.png`;
                link.href = dataUrl;
                link.click();
              }
            }
          });
        } catch {}
      }
    }
  };

  openSymbolFromWidgetRef.current = (symStr: string) => {
    const clean = symStr.trim().toUpperCase();
    const found = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol.toUpperCase() === clean);
    if (found) {
      handleSelectSymbol(found);
      setIsOverviewOpen(false);
      setMobileFeatureModal('none');
      setMobileSheet('none');
      setMobileTab('chart');
    }
  };

  androidBackHandlerRef.current = () => {
    if (editingDrawing !== null) {
      setEditingDrawing(null);
      return true;
    }
    if (isIndicatorSettingsOpen) {
      setIsIndicatorSettingsOpen(false);
      return true;
    }
    if (isSettingsOpen) {
      setIsSettingsOpen(false);
      return true;
    }
    if (isIndicatorsOpen) {
      setIsIndicatorsOpen(false);
      return true;
    }
    if (isAlertModalOpen) {
      setIsAlertModalOpen(false);
      return true;
    }
    if (isSymbolSearchOpen) {
      setIsSymbolSearchOpen(false);
      return true;
    }
    if (isCompareModalOpen) {
      setIsCompareModalOpen(false);
      return true;
    }
    if (isObjectTreeOpen) {
      setIsObjectTreeOpen(false);
      return true;
    }
    if (isWidgetModalOpen) {
      setIsWidgetModalOpen(false);
      return true;
    }
    if (isAuthModalOpen) {
      setIsAuthModalOpen(false);
      return true;
    }
    if (isLanguageModalOpen) {
      setIsLanguageModalOpen(false);
      return true;
    }
    if (isOverviewOpen) {
      setIsOverviewOpen(false);
      return true;
    }
    if (mobileFeatureModal !== 'none') {
      setMobileFeatureModal('none');
      return true;
    }
    if (mobileSheet !== 'none') {
      setMobileSheet('none');
      return true;
    }
    if (isChartFullscreen) {
      setIsChartFullscreen(false);
      return true;
    }
    if (mobileTab !== 'chart') {
      setMobileTab('chart');
      return true;
    }
    if (activeDrawingTool !== 'crosshair' && activeDrawingTool !== 'cursor' && activeDrawingTool !== 'dot') {
      setActiveDrawingTool('crosshair');
      return true;
    }
    return false;
  };

  if (isWidgetMode) {
    const paramSym = widgetParams?.get('symbol');
    const paramTf = widgetParams?.get('tf') as Timeframe | null;
    const paramTheme = widgetParams?.get('theme');
    const widgetDark = paramTheme ? paramTheme === 'dark' : isDarkMode;
    const activeWidgetSym =
      (paramSym && COMPREHENSIVE_SYMBOLS.find((s) => s.symbol.toUpperCase() === paramSym.toUpperCase())) ||
      currentSymbol;

    if (widgetType === 'ticker') {
      const tickerItems = COMPREHENSIVE_SYMBOLS.slice(0, 12);
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            padding: '0 14px',
            overflowX: 'auto',
            backgroundColor: widgetDark ? '#0b0e14' : '#ffffff',
            color: widgetDark ? '#e2e8f0' : '#131722',
            fontFamily: 'var(--tv-font)',
          }}
        >
          {tickerItems.map((sym) => {
            const up = sym.change24h >= 0;
            return (
              <a
                key={sym.symbol}
                href={`${window.location.origin}/`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  textDecoration: 'none',
                  color: 'inherit',
                  flexShrink: 0,
                  padding: '4px 8px',
                  borderRadius: 6,
                  backgroundColor: widgetDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
                }}
              >
                <SymbolLogo symbol={sym} size={20} />
                <span style={{ fontWeight: 700, fontSize: 12 }}>{sym.symbol}</span>
                <span style={{ fontFamily: 'var(--tv-mono-font)', fontSize: 12 }}>{formatSymbolPrice(sym)}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: up ? '#089981' : '#f23645' }}>
                  {up ? '+' : ''}
                  {sym.change24h.toFixed(2)}%
                </span>
              </a>
            );
          })}
        </div>
      );
    }

    return (
      <div style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', backgroundColor: widgetDark ? '#0b0e14' : '#ffffff' }}>
        <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
          <TradingViewChart
            key={`widget_${activeWidgetSym.symbol}`}
            currentSymbol={activeWidgetSym}
            timeframe={paramTf || timeframe}
            candles={candlesCache[`${activeWidgetSym.symbol}_${paramTf || timeframe}`] || candles}
            chartType={chartType}
            activeIndicators={activeIndicators}
            activeDrawingTool="crosshair"
            drawings={[]}
            onAddDrawing={() => {}}
            onUpdateDrawing={() => {}}
            onDeleteDrawing={() => {}}
            drawingsHidden={true}
            drawingsLocked={true}
            isDarkMode={widgetDark}
            chartSettings={chartSettings}
            onUpdateChartSettings={handleUpdateChartSettings}
          />
        </div>
      </div>
    );
  }

  return (
    <LanguageProvider language={siteLanguage}>
    <div
      className={`tv-app-shell ${
        mobileTab === 'watchlist' ? 'mobile-watchlist-open' : ''
      } ${mobileTab === 'draw' ? 'mobile-draw-open' : ''} ${
        isChartFullscreen ? 'chart-fullscreen' : ''
      }`}
    >
      {/* Top Header */}
      <Header
        currentSymbol={currentSymbol}
        onSelectSymbol={handleSelectSymbol}
        timeframe={timeframe}
        onSelectTimeframe={handleSelectHeaderTimeframe}
        chartType={chartType}
        onSelectChartType={setChartType}
        activeIndicators={activeIndicators}
        onToggleIndicator={handleToggleIndicator}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode(!isDarkMode)}
        accentColor={accentColor}
        onChangeAccentColor={setAccentColor}
        onTakeSnapshot={handleTakeSnapshot}
        onCompareSymbol={(sym, col) => {
          setComparedSymbol(sym.symbol);
          setCompareColor(col);
        }}
        comparedSymbol={comparedSymbol}
        onRemoveCompare={() => setComparedSymbol(null)}
        alerts={alerts}
        onAddAlert={(a) => {
          setAlerts((prev) => [...prev, a]);
          if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {});
          }
        }}
        onDeleteAlert={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
        chartSettings={chartSettings}
        onUpdateChartSettings={handleUpdateChartSettings}
        replayState={replayState}
        onToggleReplay={handleToggleReplay}
        onStepReplay={handleStepReplay}
        onPlayReplay={handlePlayReplay}
        isSettingsOpen={isSettingsOpen}
        onOpenSettings={handleOpenSettings}
        onCloseSettings={() => setIsSettingsOpen(false)}
        settingsInitialTab={settingsInitialTab}
        isIndicatorsOpen={isIndicatorsOpen}
        onOpenIndicators={() => setIsIndicatorsOpen(true)}
        onCloseIndicators={() => setIsIndicatorsOpen(false)}
        isAlertsOpen={isAlertModalOpen}
        onOpenAlerts={() => setIsAlertModalOpen(true)}
        onCloseAlerts={() => setIsAlertModalOpen(false)}
        isSearchOpen={isSymbolSearchOpen}
        onOpenSearch={() => setIsSymbolSearchOpen(true)}
        onCloseSearch={() => setIsSymbolSearchOpen(false)}
        isCompareOpen={isCompareModalOpen}
        onOpenCompare={() => setIsCompareModalOpen(true)}
        onCloseCompare={() => setIsCompareModalOpen(false)}
        alertPrefilledPrice={alertPrefilledPrice}
        chartLayout={chartLayout}
        onSelectChartLayout={handleSelectChartLayoutGuarded}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSaveLocalState={handleSaveAllSettingsLocally}
        isFullscreen={isChartFullscreen}
        onToggleFullscreen={toggleChartFullscreen}
        onOpenWidgetModal={() => setIsWidgetModalOpen(true)}
        authUser={authUser}
        accountName={customAccountName}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenSubscriptionModal={() => openSubscriptionModal()}
        isBirthdayTreatActive={entitlements.isBirthdayTreatActive}
        effectivePlan={entitlements.effectivePlan}
        siteLanguage={siteLanguage}
        onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
      />

      {/* Main Workspace (Drawing Toolbar + Chart Stage + Right Sidebar) */}
      <div className="tv-workspace">
        {/* Left Drawing Toolbar */}
        <DrawingToolbar
          activeTool={activeDrawingTool}
          onSelectTool={(tool) => {
            handleSelectDrawingToolGuarded(tool);
            if (typeof window !== 'undefined' && window.innerWidth <= 768) {
              setMobileTab('chart');
            }
          }}
          magnetMode={magnetMode}
          onToggleMagnet={() => setMagnetMode(!magnetMode)}
          drawingsLocked={drawingsLocked}
          onToggleLock={handleToggleLockDrawings}
          drawingsHidden={drawingsHidden}
          onToggleHide={() => setDrawingsHidden(!drawingsHidden)}
          onClearAllDrawings={handleClearAllDrawings}
          favoriteTools={favoriteTools}
          onToggleFavorite={handleToggleFavorite}
          isMobileOpen={mobileTab === 'draw'}
          onCloseMobile={() => setMobileTab('chart')}
        />

        {/* Floating Draggable Favorites Bar */}
        <FavoritesToolbar
          favoriteTools={favoriteTools}
          activeTool={activeDrawingTool}
          onSelectTool={handleSelectDrawingToolGuarded}
          onRemoveFavorite={handleToggleFavorite}
        />

        {/* Center Stage: Chart & Bottom Panel */}
        <div className="tv-center-stage">
          {/* Multi-Symbol Workspace Tabs */}
          <WorkspaceTabs
            tabs={tabs}
            activeTabId={activeTabId}
            onSelectTab={handleSelectTab}
            onCloseTab={handleCloseTab}
            onAddTab={handleAddTab}
            onTogglePinTab={handleTogglePinTab}
            onReloadTab={handleReloadTab}
            onReorderTabs={handleReorderTabs}
            reloadingTabId={reloadingTabId}
          />

          {/* Charts Area (Single or Multi-Grid) for Screenshot & Layout */}
          <div
            ref={chartsAreaRef}
            className="tv-charts-wrapper"
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              overflow: 'hidden',
              minHeight: 0,
              height: '100%',
              width: '100%',
            }}
          >
            {chartLayout === '1x1' ? (
            <TradingViewChart
              key={currentSymbol.symbol}
              currentSymbol={currentSymbol}
              timeframe={timeframe}
              candles={candles}
              chartType={chartType}
              activeIndicators={activeIndicators}
              activeDrawingTool={activeDrawingTool}
              drawings={replayState.isActive ? [] : currentDrawings}
              onAddDrawing={handleAddDrawing}
              onUpdateDrawing={handleUpdateDrawing}
              onDeleteDrawing={handleDeleteDrawing}
              drawingsHidden={drawingsHidden || replayState.isActive}
              drawingsLocked={drawingsLocked}
              isDarkMode={isDarkMode}
              chartSettings={chartSettings}
              onUpdateChartSettings={handleUpdateChartSettings}
              compareCandles={compareCandles}
              compareSymbolName={comparedSymbol}
              compareColor={compareColor}
              onChartReady={(api) => {
                chartApiRef.current = api;
              }}
              onResetTool={() => setActiveDrawingTool('crosshair')}
              onToggleTheme={() => setIsDarkMode((prev) => !prev)}
              onOpenSettings={handleOpenSettings}
              onOpenAlertModal={(price) => {
                setAlertPrefilledPrice(price);
                setIsAlertModalOpen(true);
              }}
              onOpenIndicatorsModal={() => setIsIndicatorsOpen(true)}
              onPlaceTrade={handlePlaceTrade}
              onToggleHideDrawings={() => setDrawingsHidden((prev) => !prev)}
              onToggleLockDrawings={handleToggleLockDrawings}
              onClearAllDrawings={handleClearAllDrawings}
              onClearAllIndicators={() => setIndicatorsForCurrentSymbol([])}
              onBringToFront={(id) => handleReorderDrawing(id, 'front')}
              onSendToBack={(id) => handleReorderDrawing(id, 'back')}
              onConfigureIndicator={handleConfigureIndicator}
              onToggleIndicatorVisibility={handleToggleIndicatorVisibility}
              onRemoveIndicator={handleRemoveIndicator}
              onOpenSymbolSearch={() => handleOpenPaneSymbolSearch(0)}
              magnetMode={magnetMode}
              bidPrice={bids[0]?.price}
              askPrice={asks[0]?.price}
              onExecutePaperOrder={handleExecutePaperOrder}
              onOpenDrawingSettings={(d) => setEditingDrawing(d)}
              replayState={replayState}
              onSelectReplayCut={handleSelectReplayCut}
              onJumpToReplay={handleJumpToReplay}
              onPlayReplay={handlePlayReplay}
              onStepReplay={handleStepReplay}
              onReplaySpeedChange={handleReplaySpeedChange}
              onExitReplay={handleToggleReplay}
            />
          ) : (
            <div className={`tv-layout-grid tv-layout-grid-${chartLayout}`}>
              {Array.from({ length: chartLayout === '2x2' ? 4 : 2 }).map((_, idx) => {
                const paneSymbol = layoutPaneSymbols[idx] || COMPREHENSIVE_SYMBOLS[idx] || currentSymbol;
                const paneTf = paneTimeframes[idx] || (idx === 1 ? '1h' : idx === 2 ? '15m' : idx === 3 ? '5m' : timeframe);
                const paneCandles = candlesCache[`${paneSymbol.symbol}_${paneTf}`] || [];
                const isActivePane = activePaneIndex === idx;

                return (
                  <div
                    key={`tv-layout-pane-slot-${idx}`}
                    className={`tv-layout-pane ${isActivePane ? 'active' : ''}`}
                    onPointerDownCapture={() => {
                      if (activePaneIndex !== idx) {
                        handleSelectPane(idx, paneSymbol);
                      }
                    }}
                    onClick={() => {
                      handleSelectPane(idx, paneSymbol);
                    }}
                  >
                    {/* Floating Pane Header with Symbol Selector and Timeframe Switcher */}
                    <div className="tv-pane-header">
                      <button
                        className="tv-pane-symbol-pill"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenPaneSymbolSearch(idx);
                        }}
                        title={`Change symbol for this chart (${paneSymbol.symbol})`}
                      >
                        <Search size={11} />
                        <span style={{ fontWeight: 700 }}>{paneSymbol.symbol}</span>
                        <ChevronDown size={10} style={{ opacity: 0.7 }} />
                      </button>

                      {/* Independent Pane Timeframe Selector */}
                      <div className="tv-pane-timeframes">
                        {(['1m', '5m', '15m', '1h', '4h', '1D', '1W'] as Timeframe[]).map((tf) => {
                          const isTfActive = paneTf === tf;
                          return (
                            <button
                              key={tf}
                              className={`tv-pane-tf-btn ${isTfActive ? 'active' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectPaneTimeframe(idx, tf);
                              }}
                              title={`Set chart to ${tf}`}
                            >
                              {tf}
                            </button>
                          );
                        })}
                      </div>

                      {isActivePane && <span className="tv-pane-active-badge">ACTIVE</span>}
                    </div>

                    {paneCandles.length > 0 ? (
                      <TradingViewChart
                        key={`pane-chart-${idx}-${paneSymbol.symbol}`}
                        currentSymbol={paneSymbol}
                        timeframe={paneTf}
                        candles={paneCandles}
                        chartType={chartType}
                        activeIndicators={activeIndicators}
                        activeDrawingTool={activeDrawingTool}
                        drawings={symbolDrawings[paneSymbol.symbol] || []}
                        onAddDrawing={(d) => handleAddDrawingForSymbol(paneSymbol.symbol, d)}
                        onUpdateDrawing={(d, opts) => handleUpdateDrawingForSymbol(paneSymbol.symbol, d, opts)}
                        onDeleteDrawing={(id) => handleDeleteDrawingForSymbol(paneSymbol.symbol, id)}
                        drawingsHidden={drawingsHidden}
                        drawingsLocked={drawingsLocked}
                        isDarkMode={isDarkMode}
                        chartSettings={{
                          ...(symbolSettings[paneSymbol.symbol] || DEFAULT_CHART_SETTINGS),
                          timezone: currentTimezone,
                        }}
                        onUpdateChartSettings={(s) => {
                          setSymbolSettings((prev) => {
                            const updated = { ...prev, [paneSymbol.symbol]: s };
                            try { localStorage.setItem('tv_symbol_settings_v2', JSON.stringify(updated)); } catch {}
                            return updated;
                          });
                        }}
                        onResetTool={() => setActiveDrawingTool('crosshair')}
                        onToggleTheme={() => setIsDarkMode((prev) => !prev)}
                        onOpenSettings={handleOpenSettings}
                        onOpenAlertModal={(price) => {
                          setAlertPrefilledPrice(price);
                          setIsAlertModalOpen(true);
                        }}
                        onOpenIndicatorsModal={() => setIsIndicatorsOpen(true)}
                        onPlaceTrade={handlePlaceTrade}
                        onToggleHideDrawings={() => setDrawingsHidden((prev) => !prev)}
                        onToggleLockDrawings={handleToggleLockDrawings}
                        onClearAllDrawings={() => handleClearAllDrawingsForSymbol(paneSymbol.symbol)}
                        onClearAllIndicators={() => setIndicatorsForCurrentSymbol([])}
                        onConfigureIndicator={handleConfigureIndicator}
                        onToggleIndicatorVisibility={handleToggleIndicatorVisibility}
                        onRemoveIndicator={handleRemoveIndicator}
                        onOpenSymbolSearch={() => handleOpenPaneSymbolSearch(idx)}
                        magnetMode={isActivePane ? magnetMode : false}
                        bidPrice={
                          paneSymbol.symbol === currentSymbol.symbol && bids[0]?.price
                            ? bids[0].price
                            : getSymbolBidAsk(paneSymbol).bid
                        }
                        askPrice={
                          paneSymbol.symbol === currentSymbol.symbol && asks[0]?.price
                            ? asks[0].price
                            : getSymbolBidAsk(paneSymbol).ask
                        }
                        onExecutePaperOrder={handleExecutePaperOrder}
                        onOpenDrawingSettings={(d) => setEditingDrawing(d)}
                      />
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          height: '100%',
                          color: 'var(--tv-text-secondary)',
                          fontSize: 13,
                        }}
                      >
                        Loading {paneSymbol.symbol} ({paneTf})...
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          </div>

          {/* Bottom Panel (Pine Script / Strategy Tester / Paper Trading / Screener) */}
          <BottomPanel
            pineCode={pineCode}
            onChangePineCode={setPineCode}
            onRunStrategy={handleRunStrategy}
            strategyPerformance={strategyPerformance}
            onSelectSymbol={handleSelectSymbol}
            paperAccount={paperAccount}
            paperPositions={paperPositions}
            paperOrders={paperOrders}
            onClosePosition={handleClosePaperPosition}
            onResetAccount={handleResetPaperAccount}
            chartSettings={chartSettings}
            onUpdateChartSettings={handleUpdateChartSettings}
            activeDateRange={activeDateRange}
            onSelectDateRange={handleSelectDateRange}
            onResetScale={handleResetScale}
          />
        </div>

        {/* Right Sidebar (Watchlist, DOM, Trades, Alerts, Technicals, Calendar, Details, News) */}
        <RightSidebar
          currentSymbol={currentSymbol}
          onSelectSymbol={(sym) => {
            handleSelectSymbol(sym);
            setMobileTab('chart');
            if (typeof window !== 'undefined' && window.innerWidth <= 768) {
              setIsOverviewOpen(true);
            }
          }}
          bids={bids}
          asks={asks}
          trades={trades}
          candles={candles}
          alerts={alerts}
          onOpenAlertsModal={() => setIsAlertModalOpen(true)}
          onExecuteOrder={handleExecutePaperOrder}
          mobileOpen={mobileTab === 'watchlist'}
          onCloseMobile={() => setMobileTab('chart')}
        />
      </div>

      {/* TradingView-style Mobile Bottom Sheet Popups (<= 768px) */}
      {mobileSheet !== 'none' && (
        <div
          className="tv-mobile-sheet-backdrop"
          onClick={() => setMobileSheet('none')}
        >
          <div className="tv-mobile-sheet" onClick={(e) => e.stopPropagation()}>
            {mobileSheet === 'timeframe' && (
              <>
                <div className="tv-mobile-sheet-header">
                  <span>Interval</span>
                  <button onClick={() => setMobileSheet('none')}><X size={16} /></button>
                </div>
                <div className="tv-mobile-tf-grid">
                  {(['1s', '1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '1D', '1W', '1M'] as Timeframe[]).map((tf) => (
                    <button
                      key={tf}
                      className={`tv-mobile-tf-btn ${timeframe === tf ? 'active' : ''}`}
                      onClick={() => {
                        handleSelectHeaderTimeframe(tf);
                        setMobileSheet('none');
                      }}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </>
            )}
            {mobileSheet === 'chartType' && (
              <>
                <div className="tv-mobile-sheet-header">
                  <span>{t(siteLanguage, 'chartType')}</span>
                  <button onClick={() => setMobileSheet('none')}><X size={16} /></button>
                </div>
                <div className="tv-mobile-tf-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  {(
                    [
                      { id: 'candles', label: 'Candles' },
                      { id: 'hollow', label: 'Hollow Candles' },
                      { id: 'bars', label: 'Bars' },
                      { id: 'line', label: 'Line' },
                      { id: 'area', label: 'Area' },
                      { id: 'heikin_ashi', label: 'Heikin Ashi' },
                    ] as { id: ChartType; label: string }[]
                  ).map((ct) => (
                    <button
                      key={ct.id}
                      className={`tv-mobile-tf-btn ${chartType === ct.id ? 'active' : ''}`}
                      onClick={() => {
                        setChartType(ct.id);
                        setMobileSheet('none');
                      }}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>
              </>
            )}
            {mobileSheet === 'more' && (
              <>
                <div className="tv-mobile-sheet-header">
                  <span>{t(siteLanguage, 'allFeaturesTools')}</span>
                  <button onClick={() => setMobileSheet('none')}><X size={16} /></button>
                </div>
                <div className="tv-mobile-more-scroll">
                  <div className="tv-mobile-draw-section-title">{t(siteLanguage, 'chart')}</div>
                  <div className="tv-mobile-tf-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 10 }}>
                    <button className="tv-mobile-tf-btn" onClick={() => setMobileSheet('chartType')}>
                      <CandlestickChart size={14} /><span>{t(siteLanguage, 'chartType')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setIsCompareModalOpen(true);
                      }}
                    >
                      <GitCompare size={14} /><span>{t(siteLanguage, 'compare')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        handleToggleReplay();
                      }}
                    >
                      <FastForward size={14} /><span>{replayState.isActive ? t(siteLanguage, 'stopReplay') : t(siteLanguage, 'barReplay')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setIsDarkMode(!isDarkMode);
                        setMobileSheet('none');
                      }}
                    >
                      {isDarkMode ? <Sun size={14} /> : <Moon size={14} />}
                      <span>{isDarkMode ? t(siteLanguage, 'lightTheme') : t(siteLanguage, 'darkTheme')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        handleTakeSnapshot();
                      }}
                    >
                      <Camera size={14} /><span>{t(siteLanguage, 'snapshot')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        handleOpenSettings();
                      }}
                    >
                      <Settings size={14} /><span>{t(siteLanguage, 'chartSettings')}</span>
                    </button>
                  </div>

                  <div className="tv-mobile-draw-section-title">{t(siteLanguage, 'tradingAndAlerts')}</div>
                  <div className="tv-mobile-tf-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 10 }}>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('trading');
                      }}
                    >
                      <ShoppingBag size={14} /><span>{t(siteLanguage, 'paperTrading')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('orderbook');
                      }}
                    >
                      <Layers size={14} /><span>{t(siteLanguage, 'orderBook')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('trades');
                      }}
                    >
                      <ArrowDownUp size={14} /><span>{t(siteLanguage, 'recentTrades')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setIsAlertModalOpen(true);
                      }}
                    >
                      <Bell size={14} /><span>{t(siteLanguage, 'alerts')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        handleRedo();
                        setMobileSheet('none');
                      }}
                      disabled={redoStack.length === 0}
                      style={{ opacity: redoStack.length === 0 ? 0.45 : 1 }}
                    >
                      <Redo2 size={14} /><span>{t(siteLanguage, 'redo')}</span>
                    </button>
                  </div>

                  <div className="tv-mobile-draw-section-title">{t(siteLanguage, 'exploreIdeasTools')}</div>
                  <div className="tv-mobile-tf-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', marginBottom: 10 }}>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('explore');
                      }}
                    >
                      <Flame size={14} /><span>{t(siteLanguage, 'exploreHeatmap')}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('ideas');
                      }}
                    >
                      <MessageSquare size={14} /><span>Community Ideas</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setIsOverviewOpen(true);
                      }}
                    >
                      <Info size={14} /><span>Symbol Overview</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setIsObjectTreeOpen(true);
                      }}
                    >
                      <Layers size={14} /><span>Object Tree</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setIsAuthModalOpen(true);
                      }}
                    >
                      <User size={14} />
                      <span>
                        {customAccountName
                          ? customAccountName
                          : authUser
                          ? `${authUser.name || authUser.email.split('@')[0]} (${authUser.role})`
                          : t(siteLanguage, 'accountAndSync')}
                      </span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        openSubscriptionModal();
                      }}
                    >
                      <Sparkles size={14} color="#ffb703" />
                      <span>{entitlements.isAdmin ? 'Plans (Admin)' : entitlements.isBirthdayTreatActive ? 'Birthday Pass' : 'Plans & Upgrade'}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setIsLanguageModalOpen(true);
                      }}
                    >
                      <Globe size={14} />
                      <span>{t(siteLanguage, 'language')}: {getLanguageOption(siteLanguage).nativeName}</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setIsWidgetModalOpen(true);
                      }}
                    >
                      <Code2 size={14} /><span>Embed Widget</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        const order: ('1x1' | '2x1' | '1x2' | '2x2')[] = ['1x1', '2x1', '1x2', '2x2'];
                        setChartLayout(order[(order.indexOf(chartLayout) + 1) % order.length]);
                        setMobileSheet('none');
                      }}
                    >
                      <LayoutGrid size={14} /><span>Layout: {chartLayout}</span>
                    </button>
                  </div>

                  <div className="tv-mobile-draw-section-title">Screener, Analysis & Pine</div>
                  <div className="tv-mobile-tf-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('screener');
                      }}
                    >
                      <SlidersHorizontal size={14} /><span>Market Screener</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('technicals');
                      }}
                    >
                      <Gauge size={14} /><span>Technicals</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('calendar');
                      }}
                    >
                      <Calendar size={14} /><span>Calendar</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('news');
                      }}
                    >
                      <Newspaper size={14} /><span>Market News</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('details');
                      }}
                    >
                      <Info size={14} /><span>Symbol Info</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('strategy');
                      }}
                    >
                      <TrendingUp size={14} /><span>Strategy Tester</span>
                    </button>
                    <button
                      className="tv-mobile-tf-btn"
                      onClick={() => {
                        setMobileSheet('none');
                        setMobileFeatureModal('pine');
                      }}
                    >
                      <Code2 size={14} /><span>Pine Editor</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Active Drawing Tool Pill on Mobile (<= 768px) */}
      {mobileTab === 'chart' &&
        activeDrawingTool !== 'crosshair' &&
        activeDrawingTool !== 'cursor' &&
        activeDrawingTool !== 'dot' && (
          <div className="tv-mobile-active-tool-pill">
            <span>Drawing: {activeDrawingTool.replace(/_/g, ' ')}</span>
            <button
              onClick={() => setActiveDrawingTool('crosshair')}
              title="Exit Drawing Mode"
            >
              <X size={13} />
            </button>
          </div>
        )}

      {/* TradingView Android-style Mobile Chart Bottom Toolbar (<= 768px) */}
      {mobileTab !== 'watchlist' && (
        <div className="tv-mobile-chart-bar" aria-label="Mobile Chart Toolbar">
          <button
            className="tv-mobile-bar-symbol"
            onClick={() => {
              setMobileSheet('none');
              setIsSymbolSearchOpen(true);
            }}
          >
            <span>{currentSymbol.symbol}</span>
          </button>

          <button
            className={`tv-mobile-bar-tf ${mobileSheet === 'timeframe' ? 'active' : ''}`}
            onClick={() => setMobileSheet((prev) => (prev === 'timeframe' ? 'none' : 'timeframe'))}
          >
            <span>{timeframe}</span>
          </button>

          <div style={{ flex: 1 }} />

          <button
            className={`tv-mobile-bar-btn ${mobileTab === 'draw' ? 'active' : ''}`}
            onClick={() => {
              setMobileSheet('none');
              setMobileTab((prev) => (prev === 'draw' ? 'chart' : 'draw'));
            }}
            title="Draw"
          >
            <Pencil size={17} />
          </button>
          <button
            className="tv-mobile-bar-btn"
            onClick={() => {
              setMobileSheet('none');
              setIsIndicatorsOpen(true);
            }}
            title="Indicators"
          >
            <Activity size={17} />
          </button>
          <button
            className={`tv-mobile-bar-btn ${mobileSheet === 'more' ? 'active' : ''}`}
            onClick={() => setMobileSheet((prev) => (prev === 'more' ? 'none' : 'more'))}
            title="More"
          >
            <MoreHorizontal size={18} />
          </button>
          <button
            className="tv-mobile-bar-btn"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title={t(siteLanguage, 'undo')}
          >
            <Undo2 size={17} />
          </button>
          <button
            className="tv-mobile-bar-btn"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title={t(siteLanguage, 'redo')}
          >
            <Redo2 size={17} />
          </button>
          <button
            className="tv-mobile-bar-btn"
            onClick={() => {
              setMobileSheet('none');
              setIsAuthModalOpen(true);
            }}
            title={authUser ? `Signed in as ${authUser.email}` : 'Sign In & Sync'}
            aria-label={authUser ? 'Account & Cloud Sync' : 'Sign In'}
            style={{
              color: authUser ? '#2962ff' : '#f59e0b',
              position: 'relative',
            }}
          >
            {authUser?.avatarUrl ? (
              <img
                src={authUser.avatarUrl}
                alt={authUser.name || authUser.email}
                style={{ width: 18, height: 18, borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <User size={17} />
            )}
          </button>
          <button
            className="tv-mobile-bar-btn"
            onClick={toggleChartFullscreen}
            title="Fullscreen Chart"
            aria-label="Fullscreen Chart"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      )}

      {/* Exit Fullscreen Floating Pill (Desktop & Mobile) */}
      {isChartFullscreen && (
        <button
          className="tv-exit-fullscreen-btn"
          onClick={toggleChartFullscreen}
          title="Exit Fullscreen (Esc)"
          aria-label="Exit Fullscreen"
        >
          <Minimize2 size={14} />
          <span>{t(siteLanguage, 'exitFullscreen')}</span>
        </button>
      )}

      {/* Full-Screen Mobile Feature Modal (Screener, Paper Trading, DOM, Technicals, Calendar, News, Pine, Strategy) */}
      {mobileFeatureModal !== 'none' && (
        <div className="tv-modal-backdrop" onClick={() => setMobileFeatureModal('none')}>
          <div className="tv-modal tv-mobile-feature-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tv-modal-header">
              <div className="tv-modal-title" style={{ textTransform: 'capitalize' }}>
                {mobileFeatureModal === 'orderbook'
                  ? 'Order Book (DOM)'
                  : mobileFeatureModal === 'trading'
                  ? 'Paper Trading'
                  : mobileFeatureModal === 'screener'
                  ? 'Market Screener'
                  : mobileFeatureModal === 'strategy'
                  ? 'Strategy Tester'
                  : mobileFeatureModal === 'pine'
                  ? 'Pine Editor'
                  : mobileFeatureModal === 'trades'
                  ? 'Recent Trades'
                  : mobileFeatureModal === 'details'
                  ? 'Symbol Info'
                  : mobileFeatureModal === 'explore'
                  ? 'Explore Markets & Heatmaps'
                  : mobileFeatureModal === 'ideas'
                  ? 'Community Ideas'
                  : mobileFeatureModal}
              </div>
              <button className="tv-btn tv-btn-icon" onClick={() => setMobileFeatureModal('none')}>
                <X size={18} />
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {mobileFeatureModal === 'screener' && (
                <MarketScreener
                  onSelectSymbol={(sym) => {
                    handleSelectSymbol(sym);
                    setMobileFeatureModal('none');
                  }}
                />
              )}
              {mobileFeatureModal === 'trading' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 8 }}>
                  <OrderEntryWidget currentSymbol={currentSymbol} onExecuteOrder={handleExecutePaperOrder} />
                  <PaperTradingPanel
                    account={paperAccount}
                    positions={paperPositions}
                    orders={paperOrders}
                    onClosePosition={handleClosePaperPosition}
                    onResetAccount={handleResetPaperAccount}
                  />
                </div>
              )}
              {mobileFeatureModal === 'orderbook' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 8 }}>
                  <OrderEntryWidget currentSymbol={currentSymbol} onExecuteOrder={handleExecutePaperOrder} />
                  <OrderBook currentSymbol={currentSymbol} bids={bids} asks={asks} />
                </div>
              )}
              {mobileFeatureModal === 'trades' && <RecentTrades currentSymbol={currentSymbol} trades={trades} />}
              {mobileFeatureModal === 'technicals' && <TechnicalGauge candles={candles} />}
              {mobileFeatureModal === 'calendar' && <EconomicCalendar />}
              {mobileFeatureModal === 'news' && <MarketNews symbol={currentSymbol} />}
              {mobileFeatureModal === 'details' && <SymbolDetails symbol={currentSymbol} />}
              {mobileFeatureModal === 'strategy' && (
                <StrategyTester performance={strategyPerformance} />
              )}
              {mobileFeatureModal === 'pine' && (
                <PineEditor code={pineCode} onChangeCode={setPineCode} onRunStrategy={handleRunStrategy} />
              )}
              {mobileFeatureModal === 'explore' && (
                <ExploreMarkets
                  onSelectSymbol={(sym) => {
                    handleSelectSymbol(sym);
                    setMobileFeatureModal('none');
                    setIsOverviewOpen(true);
                  }}
                />
              )}
              {mobileFeatureModal === 'ideas' && (
                <CommunityIdeas
                  currentSymbol={currentSymbol}
                  onSelectSymbol={(sym) => {
                    handleSelectSymbol(sym);
                    setMobileFeatureModal('none');
                    setMobileTab('chart');
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* TradingView-style Mobile Bottom Navigation Bar (<= 768px) */}
      <nav className="tv-mobile-bottom-nav" aria-label="Mobile Navigation">
        <button
          className={`tv-mobile-nav-btn ${mobileTab === 'watchlist' ? 'active' : ''}`}
          onClick={() => setMobileTab((prev) => (prev === 'watchlist' ? 'chart' : 'watchlist'))}
        >
          <List size={18} />
          <span>{t(siteLanguage, 'watchlist')}</span>
        </button>
        <button
          className={`tv-mobile-nav-btn ${mobileTab === 'chart' ? 'active' : ''}`}
          onClick={() => setMobileTab('chart')}
        >
          <CandlestickChart size={18} />
          <span>{t(siteLanguage, 'chart')}</span>
        </button>
        <button
          className={`tv-mobile-nav-btn ${mobileFeatureModal === 'explore' ? 'active' : ''}`}
          onClick={() => {
            setMobileTab('chart');
            setMobileFeatureModal((prev) => (prev === 'explore' ? 'none' : 'explore'));
          }}
        >
          <Flame size={18} />
          <span>{t(siteLanguage, 'explore')}</span>
        </button>
        <button
          className={`tv-mobile-nav-btn ${mobileFeatureModal === 'ideas' ? 'active' : ''}`}
          onClick={() => {
            setMobileTab('chart');
            setMobileFeatureModal((prev) => (prev === 'ideas' ? 'none' : 'ideas'));
          }}
        >
          <MessageSquare size={18} />
          <span>{t(siteLanguage, 'ideas')}</span>
        </button>
        <button
          className="tv-mobile-nav-btn"
          onClick={() => {
            setMobileTab('chart');
            handleOpenSettings();
          }}
        >
          <Settings size={18} />
          <span>{t(siteLanguage, 'settings')}</span>
        </button>
      </nav>

      {/* Symbol Overview Modal (Quote Details + Mini Chart + Full-Featured Chart CTA) */}
      <SymbolOverviewModal
        isOpen={isOverviewOpen}
        symbol={currentSymbol}
        candles={candles}
        onClose={() => setIsOverviewOpen(false)}
        onOpenFullChart={(fullscreen) => {
          setIsOverviewOpen(false);
          setMobileTab('chart');
          if (fullscreen) setIsChartFullscreen(true);
        }}
        onOpenAlert={() => {
          setIsOverviewOpen(false);
          setIsAlertModalOpen(true);
        }}
        onOpenTrade={() => {
          setIsOverviewOpen(false);
          setMobileFeatureModal('trading');
        }}
      />

      {/* Object Tree Modal (Indicators & Drawings Manager) */}
      <ObjectTreeModal
        isOpen={isObjectTreeOpen}
        onClose={() => setIsObjectTreeOpen(false)}
        activeIndicators={activeIndicators}
        drawings={currentDrawings}
        onToggleIndicatorVisibility={handleToggleIndicatorVisibility}
        onConfigureIndicator={handleConfigureIndicator}
        onRemoveIndicator={handleRemoveIndicator}
        onDeleteDrawing={handleDeleteDrawing}
        onClearAllDrawings={handleClearAllDrawings}
      />

      {/* Embeddable Widget Generator Modal */}
      <WidgetEmbedModal
        isOpen={isWidgetModalOpen}
        onClose={() => setIsWidgetModalOpen(false)}
        currentSymbol={currentSymbol}
        timeframe={timeframe}
      />

      {/* Subscriber Auth & Cloud Settings Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={authUser}
        onAuthSuccess={handleAuthSuccess}
        onLogout={handleAuthLogout}
        onForceCloudSync={handleForceCloudSync}
        onPullFromCloud={handlePullFromCloud}
        syncedDrawingsCount={Object.values(symbolDrawings).reduce((acc, arr) => acc + (Array.isArray(arr) ? arr.length : 0), 0)}
        lastSyncedAt={lastCloudSyncedAt}
        siteLanguage={siteLanguage}
        onOpenLanguageModal={() => setIsLanguageModalOpen(true)}
        accountName={customAccountName || authUser?.name || ''}
        onUpdateAccountName={handleUpdateAccountName}
      />

      {/* Subscription & Pricing Plans Modal */}
      <SubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => {
          setIsSubscriptionModalOpen(false);
          setLockedFeatureReason(null);
        }}
        user={authUser}
        entitlements={entitlements}
        lockedFeatureReason={lockedFeatureReason}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      {/* World Languages Modal */}
      <LanguageModal
        isOpen={isLanguageModalOpen}
        onClose={() => setIsLanguageModalOpen(false)}
        currentLanguage={siteLanguage}
        onSelectLanguage={(lang) => setSiteLanguage(lang)}
      />

      {/* Floating Alerts Modal */}
      <AlertsModal
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        currentSymbol={currentSymbol}
        alerts={alerts}
        onAddAlert={(a) => {
          setAlerts((prev) => [...prev, a]);
          if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {});
          }
        }}
        onDeleteAlert={(id) => setAlerts((prev) => prev.filter((a) => a.id !== id))}
        prefilledPrice={alertPrefilledPrice}
      />

      {/* Indicator Inputs & Style Settings Modal */}
      <IndicatorSettingsModal
        isOpen={isIndicatorSettingsOpen}
        onClose={() => setIsIndicatorSettingsOpen(false)}
        indicator={selectedIndicatorForConfig}
        onSave={handleSaveIndicatorSettings}
      />

      {/* Vector Drawing Tool Settings Modal */}
      <DrawingSettingsModal
        isOpen={editingDrawing !== null}
        onClose={() => setEditingDrawing(null)}
        drawing={editingDrawing}
        onUpdateDrawing={handleUpdateDrawing}
        onDeleteDrawing={handleDeleteDrawing}
        onCloneDrawing={handleCloneDrawing}
      />

      {/* Pane Symbol Search Modal */}
      <SymbolSearchModal
        isOpen={isPaneSearchOpen}
        onClose={() => {
          setIsPaneSearchOpen(false);
          setSearchTargetPaneIdx(null);
        }}
        onSelectSymbol={handleSelectPaneSymbol}
        currentSymbol={
          searchTargetPaneIdx !== null && layoutPaneSymbols[searchTargetPaneIdx]
            ? layoutPaneSymbols[searchTargetPaneIdx]
            : currentSymbol
        }
      />

      {/* Screenshot Toast Notification */}
      {screenshotToast && screenshotToast.visible && (
        <div
          style={{
            position: 'fixed',
            top: 60,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: isDarkMode ? '#1e222d' : '#ffffff',
            color: isDarkMode ? '#d1d4dc' : '#131722',
            padding: '10px 16px',
            borderRadius: 8,
            boxShadow: '0 8px 28px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.12)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            minWidth: 320,
            maxWidth: 480,
          }}
        >
          {screenshotToast.dataUrl && (
            <img
              src={screenshotToast.dataUrl}
              alt="Screenshot Preview"
              style={{
                width: 48,
                height: 32,
                objectFit: 'cover',
                borderRadius: 4,
                border: '1px solid rgba(255, 255, 255, 0.15)',
                backgroundColor: isDarkMode ? '#131722' : '#f0f3fa',
              }}
            />
          )}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
                fontSize: 13,
                color: isDarkMode ? '#f0f3fa' : '#131722',
              }}
            >
              <Check size={16} color="#089981" strokeWidth={2.5} />
              <span>Copied to Clipboard</span>
            </div>
            <div style={{ fontSize: 11, color: isDarkMode ? '#787b86' : '#5d606b' }}>
              {screenshotToast.message}
            </div>
          </div>
          {screenshotToast.dataUrl && (
            <button
              onClick={() => {
                const link = document.createElement('a');
                link.download = `TradeScreener_${currentSymbol.symbol}_${timeframe}.png`;
                link.href = screenshotToast.dataUrl!;
                link.click();
              }}
              style={{
                background: 'rgba(41, 98, 255, 0.12)',
                border: '1px solid rgba(41, 98, 255, 0.3)',
                color: '#2962ff',
                padding: '4px 10px',
                borderRadius: 4,
                cursor: 'pointer',
                fontSize: 11,
                fontWeight: 600,
              }}
              title="Download image file"
            >
              Save
            </button>
          )}
          <button
            onClick={() => setScreenshotToast((prev) => (prev ? { ...prev, visible: false } : null))}
            style={{
              background: 'transparent',
              border: 'none',
              color: isDarkMode ? '#787b86' : '#5d606b',
              cursor: 'pointer',
              padding: 2,
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Screenshot Loading Indicator */}
      {screenshotLoading && (
        <div
          style={{
            position: 'fixed',
            top: 60,
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: isDarkMode ? '#1e222d' : '#ffffff',
            color: isDarkMode ? '#d1d4dc' : '#131722',
            padding: '8px 16px',
            borderRadius: 6,
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.5)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12,
            fontWeight: 600,
            border: '1px solid rgba(255, 255, 255, 0.1)',
          }}
        >
          <Camera size={14} />
          <span>Capturing chart screenshot...</span>
        </div>
      )}
      {/* 1-Week Birthday Treat Celebration Popup */}
      <BirthdayTreatModal isWidgetMode={isWidgetMode} userId={authUser?.id || 'guest'} />
    </div>
    </LanguageProvider>
  );
}

export default App;
