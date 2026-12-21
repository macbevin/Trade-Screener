import React, { useState, useEffect } from 'react';
import {
  BarChart2,
  CandlestickChart,
  LineChart,
  AreaChart,
  Activity,
  Camera,
  Maximize2,
  Sun,
  Moon,
  ChevronDown,
  Undo2,
  Redo2,
  Layers,
  Save,
  GitCompare,
  Bell,
  Settings,
  Keyboard,
  RotateCcw,
  Play,
  Pause,
  FastForward,
  LayoutGrid,
  Columns2,
  Rows2,
  Grid2X2,
  Star,
  MonitorDown,
  User,
  Globe,
  Crown,
  Palette,
} from 'lucide-react';
import { ChartType, MarketSymbol, Timeframe, IndicatorConfig, ChartSettings, BarReplayState } from '../../types';
import { AuthUser } from '../../services/authClient';
import { SiteLanguageCode, getLanguageOption, t } from '../../i18n/translations';
import { SymbolSearchModal } from './SymbolSearchModal';
import { IndicatorsModal } from './IndicatorsModal';
import { CompareSymbolModal } from './CompareSymbolModal';
import { AlertsModal } from './AlertsModal';
import { ChartSettingsModal } from './ChartSettingsModal';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import { SymbolLogo } from '../Common/SymbolLogo';

interface HeaderProps {
  currentSymbol: MarketSymbol;
  onSelectSymbol: (symbol: MarketSymbol) => void;
  timeframe: Timeframe;
  onSelectTimeframe: (tf: Timeframe) => void;
  chartType: ChartType;
  onSelectChartType: (type: ChartType) => void;
  activeIndicators: IndicatorConfig[];
  onToggleIndicator: (indicator: IndicatorConfig) => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  accentColor?: string;
  onChangeAccentColor?: (color: string) => void;
  onTakeSnapshot: () => void;
  onCompareSymbol: (symbol: MarketSymbol, color: string) => void;
  comparedSymbol: string | null;
  onRemoveCompare: () => void;
  alerts: any[];
  onAddAlert: (alert: any) => void;
  onDeleteAlert: (id: string) => void;
  chartSettings: ChartSettings;
  onUpdateChartSettings: (settings: ChartSettings) => void;
  replayState: BarReplayState;
  onToggleReplay: () => void;
  onStepReplay: () => void;
  onPlayReplay: () => void;
  isSettingsOpen?: boolean;
  onOpenSettings?: () => void;
  onCloseSettings?: () => void;
  isIndicatorsOpen?: boolean;
  onOpenIndicators?: () => void;
  onCloseIndicators?: () => void;
  isAlertsOpen?: boolean;
  onOpenAlerts?: () => void;
  onCloseAlerts?: () => void;
  isSearchOpen?: boolean;
  onOpenSearch?: () => void;
  onCloseSearch?: () => void;
  isCompareOpen?: boolean;
  onOpenCompare?: () => void;
  onCloseCompare?: () => void;
  alertPrefilledPrice?: number;
  settingsInitialTab?: 'symbol' | 'status_line' | 'scales' | 'canvas' | 'trading';
  chartLayout?: '1x1' | '2x1' | '1x2' | '2x2';
  onSelectChartLayout?: (layout: '1x1' | '2x1' | '1x2' | '2x2') => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onSaveLocalState?: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onOpenWidgetModal?: () => void;
  authUser?: AuthUser | null;
  accountName?: string;
  onOpenAuthModal?: () => void;
  onOpenSubscriptionModal?: () => void;
  isBirthdayTreatActive?: boolean;
  effectivePlan?: string;
  siteLanguage?: SiteLanguageCode;
  onOpenLanguageModal?: () => void;
}

const TIMEFRAMES: Timeframe[] = ['1s', '1m', '3m', '5m', '15m', '30m', '1h', '2h', '4h', '1D', '1W', '1M'];

export const Header: React.FC<HeaderProps> = ({
  currentSymbol,
  onSelectSymbol,
  timeframe,
  onSelectTimeframe,
  chartType,
  onSelectChartType,
  activeIndicators,
  onToggleIndicator,
  isDarkMode,
  onToggleTheme,
  accentColor = '#2962ff',
  onChangeAccentColor,
  onTakeSnapshot,
  onCompareSymbol,
  comparedSymbol,
  onRemoveCompare,
  alerts,
  onAddAlert,
  onDeleteAlert,
  chartSettings,
  onUpdateChartSettings,
  replayState,
  onToggleReplay,
  onStepReplay,
  onPlayReplay,
  isSettingsOpen,
  onOpenSettings,
  onCloseSettings,
  isIndicatorsOpen,
  onOpenIndicators,
  onCloseIndicators,
  isAlertsOpen,
  onOpenAlerts,
  onCloseAlerts,
  isSearchOpen: controlledSearchOpen,
  onOpenSearch,
  onCloseSearch,
  isCompareOpen: controlledCompareOpen,
  onOpenCompare,
  onCloseCompare,
  alertPrefilledPrice,
  settingsInitialTab,
  chartLayout = '1x1',
  onSelectChartLayout,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onSaveLocalState,
  isFullscreen = false,
  onToggleFullscreen,
  onOpenWidgetModal,
  authUser = null,
  accountName = '',
  onOpenAuthModal,
  onOpenSubscriptionModal,
  isBirthdayTreatActive = false,
  effectivePlan = 'free',
  siteLanguage = 'en',
  onOpenLanguageModal,
}) => {
  const [internalSearchOpen, setInternalSearchOpen] = useState(false);
  const isSearchOpen = controlledSearchOpen !== undefined ? controlledSearchOpen : internalSearchOpen;
  const setIsSearchOpen = (open: boolean) => {
    setInternalSearchOpen(open);
    if (open) onOpenSearch?.();
    else onCloseSearch?.();
  };
  const [internalIndicatorsOpen, setInternalIndicatorsOpen] = useState(false);
  const [internalCompareOpen, setInternalCompareOpen] = useState(false);
  const isCompareOpen = controlledCompareOpen !== undefined ? controlledCompareOpen : internalCompareOpen;
  const setIsCompareOpen = (open: boolean) => {
    setInternalCompareOpen(open);
    if (open) onOpenCompare?.();
    else onCloseCompare?.();
  };
  const [internalAlertsOpen, setInternalAlertsOpen] = useState(false);
  const [internalSettingsOpen, setInternalSettingsOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isLayoutOpen, setIsLayoutOpen] = useState(false);
  const [isAccentOpen, setIsAccentOpen] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);
  const [isStandaloneApp, setIsStandaloneApp] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (localStorage.getItem('tv_app_installed') === '1') return true;
    } catch {}
    return (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: window-controls-overlay)').matches ||
      window.matchMedia?.('(display-mode: minimal-ui)').matches ||
      (window.navigator as any).standalone === true ||
      window.locationbar?.visible === false ||
      window.toolbar?.visible === false ||
      Boolean((window as any).Capacitor?.isNativePlatform?.())
    );
  });
  const [installHintOpen, setInstallHintOpen] = useState(false);

  useEffect(() => {
    const checkInstalled = async () => {
      try {
        const nav = navigator as any;
        if (typeof nav.getInstalledRelatedApps === 'function') {
          const apps = await nav.getInstalledRelatedApps();
          if (Array.isArray(apps) && apps.length > 0) {
            setIsStandaloneApp(true);
            try { localStorage.setItem('tv_app_installed', '1'); } catch {}
          }
        }
      } catch {}
    };
    checkInstalled();

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandaloneApp(true);
      setInstallHintOpen(false);
      try { localStorage.setItem('tv_app_installed', '1'); } catch {}
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallWindowsApp = async () => {
    if (deferredInstallPrompt) {
      try {
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          setDeferredInstallPrompt(null);
        }
      } catch {
        setInstallHintOpen((prev) => !prev);
      }
    } else {
      setInstallHintOpen((prev) => !prev);
    }
  };
  const [isChartTypeDropdownOpen, setIsChartTypeDropdownOpen] = useState(false);
  const [isTimeframeDropdownOpen, setIsTimeframeDropdownOpen] = useState(false);

  // Favorite timeframes stored in localStorage
  const [favoriteTimeframes, setFavoriteTimeframes] = useState<Timeframe[]>(() => {
    try {
      const saved = localStorage.getItem('tv_favorite_timeframes_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['1m', '5m', '15m', '1h', '4h', '1D'];
  });

  const toggleFavoriteTimeframe = (tf: Timeframe) => {
    setFavoriteTimeframes((prev) => {
      const exists = prev.includes(tf);
      const next = exists ? prev.filter((t) => t !== tf) : [...prev, tf];
      try {
        localStorage.setItem('tv_favorite_timeframes_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const TIMEFRAME_GROUPS: { group: string; items: { tf: Timeframe; label: string }[] }[] = [
    {
      group: 'SECONDS',
      items: [{ tf: '1s', label: '1 second' }],
    },
    {
      group: 'MINUTES',
      items: [
        { tf: '1m', label: '1 minute' },
        { tf: '3m', label: '3 minutes' },
        { tf: '5m', label: '5 minutes' },
        { tf: '15m', label: '15 minutes' },
        { tf: '30m', label: '30 minutes' },
      ],
    },
    {
      group: 'HOURS',
      items: [
        { tf: '1h', label: '1 hour' },
        { tf: '2h', label: '2 hours' },
        { tf: '4h', label: '4 hours' },
      ],
    },
    {
      group: 'DAYS',
      items: [
        { tf: '1D', label: '1 day' },
        { tf: '1W', label: '1 week' },
        { tf: '1M', label: '1 month' },
      ],
    },
  ];

  const indicatorsOpen = isIndicatorsOpen !== undefined ? isIndicatorsOpen : internalIndicatorsOpen;
  const setIndicatorsOpen = (open: boolean) => {
    setInternalIndicatorsOpen(open);
    if (open) onOpenIndicators?.();
    else onCloseIndicators?.();
  };

  const alertsOpen = isAlertsOpen !== undefined ? isAlertsOpen : internalAlertsOpen;
  const setAlertsOpen = (open: boolean) => {
    setInternalAlertsOpen(open);
    if (open) onOpenAlerts?.();
    else onCloseAlerts?.();
  };

  const settingsOpen = isSettingsOpen !== undefined ? isSettingsOpen : internalSettingsOpen;
  const setSettingsOpen = (open: boolean) => {
    setInternalSettingsOpen(open);
    if (open) onOpenSettings?.();
    else onCloseSettings?.();
  };

  const toggleFullscreen = () => {
    if (onToggleFullscreen) {
      onToggleFullscreen();
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const isUp = currentSymbol.change24h >= 0;

  return (
    <>
      <header className="tv-header">
        {/* Left Section */}
        <div className="tv-header-left">
          {/* Brand Logo */}
          <div className="tv-brand" title="Trade Screener Platform">
            <div className="tv-brand-logo" style={{ background: 'linear-gradient(180deg, #0a0e20 0%, #182650 100%)', border: '1px solid #00d4ff' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4.3 7.2H12M8.2 7.2V17.3" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
                <path d="M11 16.3L13.9 11.5L16.3 13.9L19.9 6.7" stroke="#00e6b4" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="19.9" cy="6.7" r="1.4" fill="#ffffff" />
              </svg>
            </div>
            <span className="tv-brand-title">
              Trade <span style={{ color: '#00e6b4' }}>Screener</span>
            </span>
          </div>

          <div className="tv-divider-v" />

          {/* Symbol Selector Chip */}
          <div
            className="tv-symbol-chip"
            onClick={() => setIsSearchOpen(true)}
            title="Click to search across All Symbols (Crypto, Stocks, Forex, Indices, Bonds)"
          >
            <SymbolLogo symbol={currentSymbol} size={18} />
            <span>{currentSymbol.symbol}</span>
            <span style={{ color: 'var(--tv-text-secondary)', fontSize: 11 }}>
              {currentSymbol.exchange}
            </span>
            <div
              className={isUp ? 'up' : 'down'}
              style={{ fontSize: 11, marginLeft: 4, fontWeight: 600 }}
            >
              {isUp ? '+' : ''}
              {currentSymbol.change24h}%
            </div>
            <ChevronDown size={14} color="var(--tv-text-secondary)" />
          </div>

          {/* Compare / Overlay Symbol Button */}
          <button
            className={`tv-btn ${comparedSymbol ? 'active' : ''}`}
            onClick={() => setIsCompareOpen(true)}
            title="Compare or Add Symbol Benchmark Overlay"
          >
            <GitCompare size={15} color={comparedSymbol ? 'var(--tv-accent)' : undefined} />
            <span>{comparedSymbol ? `vs ${comparedSymbol}` : 'Compare'}</span>
          </button>

          <div className="tv-divider-v" />

          {/* Timeframe Chips with Favorites & Dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 2, position: 'relative' }}>
            <div className="tv-timeframe-group">
              {favoriteTimeframes.map((tf) => (
                <button
                  key={tf}
                  className={`tv-timeframe-btn ${timeframe === tf ? 'active' : ''}`}
                  onClick={() => onSelectTimeframe(tf)}
                  title={`${tf} timeframe`}
                >
                  {tf}
                </button>
              ))}
              {!favoriteTimeframes.includes(timeframe) && (
                <button
                  className="tv-timeframe-btn active"
                  onClick={() => onSelectTimeframe(timeframe)}
                  title={`${timeframe} timeframe (current)`}
                >
                  {timeframe}
                </button>
              )}
            </div>

            {/* Timeframe Dropdown Toggle */}
            <button
              className={`tv-btn ${isTimeframeDropdownOpen ? 'active' : ''}`}
              style={{ padding: '0 4px', height: 26 }}
              onClick={() => setIsTimeframeDropdownOpen(!isTimeframeDropdownOpen)}
              title="All Timeframes"
            >
              <ChevronDown size={12} />
            </button>

            {/* Timeframe Dropdown Menu */}
            {isTimeframeDropdownOpen && (
              <div
                className="tv-dropdown-menu"
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: 4,
                  width: 200,
                  maxHeight: 360,
                  overflowY: 'auto',
                  backgroundColor: 'var(--tv-bg-secondary)',
                  border: '1px solid var(--tv-border)',
                  borderRadius: 6,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                  zIndex: 100,
                  padding: '4px 0',
                }}
              >
                {TIMEFRAME_GROUPS.map((grp) => (
                  <div key={grp.group} style={{ marginBottom: 4 }}>
                    <div
                      style={{
                        padding: '4px 12px',
                        fontSize: 10,
                        fontWeight: 700,
                        color: 'var(--tv-text-secondary)',
                        letterSpacing: '0.05em',
                      }}
                    >
                      {grp.group}
                    </div>
                    {grp.items.map((item) => {
                      const isFav = favoriteTimeframes.includes(item.tf);
                      const isSelected = timeframe === item.tf;
                      return (
                        <div
                          key={item.tf}
                          className={`tv-menu-item ${isSelected ? 'active' : ''}`}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 12px',
                            cursor: 'pointer',
                          }}
                          onClick={() => {
                            onSelectTimeframe(item.tf);
                            setIsTimeframeDropdownOpen(false);
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontWeight: 600, width: 32 }}>{item.tf}</span>
                            <span style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>
                              {item.label}
                            </span>
                          </div>
                          <button
                            style={{
                              background: 'transparent',
                              border: 'none',
                              cursor: 'pointer',
                              padding: 2,
                              display: 'flex',
                              alignItems: 'center',
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavoriteTimeframe(item.tf);
                            }}
                            title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                          >
                            <Star
                              size={13}
                              fill={isFav ? '#ffb703' : 'none'}
                              color={isFav ? '#ffb703' : 'var(--tv-text-secondary)'}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="tv-divider-v" />

          {/* Chart Style Selector Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              className="tv-btn"
              onClick={() => setIsChartTypeDropdownOpen(!isChartTypeDropdownOpen)}
              title="Select Chart Style (Candles, Hollow, Heikin Ashi, Line, Area, Bars)"
            >
              {chartType === 'candlestick' && <CandlestickChart size={16} />}
              {chartType === 'heikinAshi' && <CandlestickChart size={16} color="#00e676" />}
              {chartType === 'hollowCandles' && <CandlestickChart size={16} color="#00bcd4" />}
              {chartType === 'line' && <LineChart size={16} />}
              {chartType === 'area' && <AreaChart size={16} />}
              {chartType === 'bar' && <BarChart2 size={16} />}
              {chartType === 'baseline' && <Activity size={16} />}
              {chartType === 'columns' && <BarChart2 size={16} />}
              <span style={{ textTransform: 'capitalize' }}>{chartType}</span>
              <ChevronDown size={12} />
            </button>

            {isChartTypeDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: 4,
                  backgroundColor: 'var(--tv-bg-secondary)',
                  border: '1px solid var(--tv-border)',
                  borderRadius: 6,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
                  zIndex: 100,
                  width: 170,
                  padding: 4,
                }}
              >
                {(
                  [
                    ['candlestick', 'Candles', <CandlestickChart size={15} />],
                    ['heikinAshi', 'Heikin Ashi', <CandlestickChart size={15} color="#00e676" />],
                    ['hollowCandles', 'Hollow Candles', <CandlestickChart size={15} color="#00bcd4" />],
                    ['line', 'Line', <LineChart size={15} />],
                    ['area', 'Area', <AreaChart size={15} />],
                    ['bar', 'Bars', <BarChart2 size={15} />],
                    ['baseline', 'Baseline', <Activity size={15} />],
                    ['columns', 'Columns', <BarChart2 size={15} />],
                  ] as const
                ).map(([type, label, icon]) => (
                  <div
                    key={type}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 10px',
                      borderRadius: 4,
                      cursor: 'pointer',
                      fontSize: 12,
                      backgroundColor: chartType === type ? 'var(--tv-bg-tertiary)' : undefined,
                      color: chartType === type ? 'var(--tv-accent)' : 'var(--tv-text-primary)',
                    }}
                    onClick={() => {
                      onSelectChartType(type as ChartType);
                      setIsChartTypeDropdownOpen(false);
                    }}
                  >
                    {icon}
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="tv-divider-v" />

          {/* Indicators Button */}
          <button
            className={`tv-btn ${activeIndicators.length > 0 ? 'active' : ''}`}
            onClick={() => setIndicatorsOpen(true)}
            title="Technical Indicators (SMA, EMA, RSI, MACD, Bollinger Bands, Supertrend...)"
          >
            <Activity size={16} color="var(--tv-accent)" />
            <span>{t(siteLanguage, 'indicators')}</span>
            {activeIndicators.length > 0 && (
              <span
                style={{
                  backgroundColor: 'var(--tv-accent)',
                  color: 'white',
                  borderRadius: 10,
                  padding: '1px 6px',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {activeIndicators.length}
              </span>
            )}
          </button>

          {/* Bar Replay Mode Toggle */}
          <button
            className={`tv-btn ${replayState.isActive ? 'active' : ''}`}
            style={{
              backgroundColor: replayState.isActive ? 'var(--tv-blue-subtle)' : undefined,
              color: replayState.isActive ? 'var(--tv-accent)' : undefined,
            }}
            onClick={onToggleReplay}
            title="Bar Replay Mode (Jump back in time and step candle by candle)"
          >
            <RotateCcw size={15} />
            <span>{t(siteLanguage, 'replay')}</span>
          </button>

          {replayState.isActive && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                className="tv-btn tv-btn-icon"
                onClick={onPlayReplay}
                title={replayState.isPlaying ? 'Pause Replay' : 'Play Replay'}
              >
                {replayState.isPlaying ? <Pause size={14} /> : <Play size={14} />}
              </button>
              <button
                className="tv-btn tv-btn-icon"
                onClick={onStepReplay}
                title="Forward 1 Bar"
              >
                <FastForward size={14} />
              </button>
            </div>
          )}

          {/* Alerts Button */}
          <button
            className="tv-btn"
            onClick={() => setAlertsOpen(true)}
            title="Create and Manage Price Alerts"
          >
            <Bell size={15} />
            <span>{t(siteLanguage, 'alerts')}</span>
          </button>
        </div>

        {/* Right Section */}
        <div className="tv-header-right">
          {/* Undo / Redo */}
          <button
            className={`tv-btn tv-btn-icon ${!canUndo ? 'disabled' : ''}`}
            onClick={onUndo}
            disabled={!canUndo}
            title={canUndo ? 'Undo (Ctrl+Z)' : 'Nothing to undo (Ctrl+Z)'}
            style={{ opacity: canUndo ? 1 : 0.4, cursor: canUndo ? 'pointer' : 'default' }}
          >
            <Undo2 size={15} />
          </button>
          <button
            className={`tv-btn tv-btn-icon ${!canRedo ? 'disabled' : ''}`}
            onClick={onRedo}
            disabled={!canRedo}
            title={canRedo ? 'Redo (Ctrl+Y / Ctrl+Shift+Z)' : 'Nothing to redo (Ctrl+Y)'}
            style={{ opacity: canRedo ? 1 : 0.4, cursor: canRedo ? 'pointer' : 'default' }}
          >
            <Redo2 size={15} />
          </button>

          {/* Multi-Chart Layout Selector */}
          <div style={{ position: 'relative' }}>
            <button
              className={`tv-btn ${chartLayout !== '1x1' ? 'active' : ''}`}
              onClick={() => setIsLayoutOpen(!isLayoutOpen)}
              title="Select Chart Layout (1x1, 2x1, 1x2, 2x2)"
              style={{ padding: '0 6px', gap: 3 }}
            >
              {chartLayout === '2x1' ? (
                <Columns2 size={15} />
              ) : chartLayout === '1x2' ? (
                <Rows2 size={15} />
              ) : chartLayout === '2x2' ? (
                <Grid2X2 size={15} />
              ) : (
                <LayoutGrid size={15} />
              )}
              <ChevronDown size={11} />
            </button>
            {isLayoutOpen && (
              <div
                className="tv-dropdown"
                style={{ minWidth: 160, right: 0, left: 'auto', zIndex: 100 }}
              >
                <button
                  className={`tv-dropdown-item ${chartLayout === '1x1' ? 'active' : ''}`}
                  onClick={() => {
                    onSelectChartLayout?.('1x1');
                    setIsLayoutOpen(false);
                  }}
                >
                  <LayoutGrid size={14} />
                  <span>Single Chart (1x1)</span>
                </button>
                <button
                  className={`tv-dropdown-item ${chartLayout === '2x1' ? 'active' : ''}`}
                  onClick={() => {
                    onSelectChartLayout?.('2x1');
                    setIsLayoutOpen(false);
                  }}
                >
                  <Columns2 size={14} />
                  <span>2 Charts (Horizontal)</span>
                </button>
                <button
                  className={`tv-dropdown-item ${chartLayout === '1x2' ? 'active' : ''}`}
                  onClick={() => {
                    onSelectChartLayout?.('1x2');
                    setIsLayoutOpen(false);
                  }}
                >
                  <Rows2 size={14} />
                  <span>2 Charts (Vertical)</span>
                </button>
                <button
                  className={`tv-dropdown-item ${chartLayout === '2x2' ? 'active' : ''}`}
                  onClick={() => {
                    onSelectChartLayout?.('2x2');
                    setIsLayoutOpen(false);
                  }}
                >
                  <Grid2X2 size={14} />
                  <span>4 Charts (2x2)</span>
                </button>
              </div>
            )}
          </div>

          <div className="tv-divider-v" />

          {/* Chart Settings Cog */}
          <button
            className="tv-btn tv-btn-icon"
            onClick={() => setSettingsOpen(true)}
            title="Chart Settings (Colors, Grid, Scales, Watermark)"
          >
            <Settings size={15} />
          </button>

          {/* Keyboard Shortcuts */}
          <button
            className="tv-btn tv-btn-icon"
            onClick={() => setIsShortcutsOpen(true)}
            title="Trade Screener Keyboard Shortcuts (?)"
          >
            <Keyboard size={15} />
          </button>

          {/* Snapshot Camera */}
          <button
            className="tv-btn tv-btn-icon"
            onClick={onTakeSnapshot}
            title="Take a quick chart snapshot (Download PNG)"
          >
            <Camera size={16} />
          </button>

          {/* Install Windows App */}
          {!isStandaloneApp && (
            <div style={{ position: 'relative' }}>
              <button
                className="tv-btn"
                style={{
                  height: 28,
                  padding: '0 8px',
                  fontSize: 11,
                  gap: 5,
                  color: deferredInstallPrompt ? '#ffffff' : 'var(--tv-accent)',
                  backgroundColor: deferredInstallPrompt ? 'var(--tv-accent)' : 'rgba(41, 98, 255, 0.12)',
                  borderColor: 'var(--tv-accent)',
                }}
                onClick={handleInstallWindowsApp}
                title="Install Trade Screener as a Windows Desktop App"
              >
                <MonitorDown size={14} />
                <span>Install App</span>
              </button>

              {installHintOpen && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    right: 0,
                    marginTop: 6,
                    width: 280,
                    padding: '10px 12px',
                    backgroundColor: 'var(--tv-bg-secondary)',
                    border: '1px solid var(--tv-accent)',
                    borderRadius: 6,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.65)',
                    zIndex: 1000,
                    fontSize: 11.5,
                    lineHeight: 1.45,
                    color: 'var(--tv-text-primary)',
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: 4, color: 'var(--tv-accent)' }}>
                    Install on Windows
                  </div>
                  <div style={{ color: 'var(--tv-text-secondary)', marginBottom: 6 }}>
                    1. Click the <strong style={{ color: 'var(--tv-text-primary)' }}>Install</strong> icon in your Edge/Chrome address bar (or Menu → Apps → Install Trade Screener).
                  </div>
                  <div style={{ color: 'var(--tv-text-secondary)' }}>
                    2. Or double-click <code style={{ color: 'var(--tv-text-primary)' }}>Launch-TradeScreener-App.bat</code> in <code style={{ color: 'var(--tv-text-primary)' }}>E:\tradingview</code>.
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Language Selector (TradingView-style Globe) */}
          {onOpenLanguageModal && (
            <button
              className="tv-btn"
              onClick={onOpenLanguageModal}
              title={`${t(siteLanguage, 'language')}: ${getLanguageOption(siteLanguage).nativeName}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 8px',
                borderRadius: 6,
                border: '1px solid var(--tv-border)',
                background: 'transparent',
                color: 'var(--tv-text-primary)',
                fontSize: 11.5,
                fontWeight: 600,
              }}
            >
              <Globe size={14} />
              <span>{getLanguageOption(siteLanguage).shortCode}</span>
            </button>
          )}

          {/* Account / Sign In / Cloud Sync */}
          {onOpenAuthModal && (
            <button
              className="tv-btn"
              onClick={onOpenAuthModal}
              title={
                authUser
                  ? `Signed in as ${authUser.email} (${authUser.role})`
                  : 'Sign in with Email or Google to sync chart settings'
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 9px',
                borderRadius: 6,
                border: authUser ? '1px solid rgba(41, 98, 255, 0.45)' : '1px solid var(--tv-border)',
                background: authUser ? 'rgba(41, 98, 255, 0.12)' : 'transparent',
                color: 'var(--tv-text-primary)',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {authUser?.avatarUrl ? (
                <img
                  src={authUser.avatarUrl}
                  alt={authUser.name || authUser.email}
                  style={{ width: 16, height: 16, borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <User size={14} />
              )}
              <span>
                {accountName
                  ? accountName
                  : authUser
                  ? authUser.name || authUser.email.split('@')[0]
                  : t(siteLanguage, 'signIn')}
              </span>
              {authUser?.role === 'admin' && (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    padding: '1px 4px',
                    borderRadius: 4,
                    background: '#f59e0b',
                    color: '#111827',
                    lineHeight: 1.2,
                  }}
                >
                  Admin
                </span>
              )}
            </button>
          )}

          {/* Plans / Upgrade Button */}
          {onOpenSubscriptionModal && (
            <button
              className="tv-btn"
              onClick={onOpenSubscriptionModal}
              title={
                effectivePlan === 'admin'
                  ? 'Admin Plan (Unlimited Access)'
                  : isBirthdayTreatActive
                  ? '1-Week Birthday Treat Active!'
                  : 'View Subscription Plans'
              }
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '0 9px',
                height: 28,
                borderRadius: 6,
                border: '1px solid rgba(255, 183, 3, 0.45)',
                background: 'rgba(255, 183, 3, 0.12)',
                color: '#ffb703',
                fontSize: 11.5,
                fontWeight: 700,
              }}
            >
              <Crown size={13} />
              <span>
                {effectivePlan === 'admin'
                  ? 'Plans'
                  : isBirthdayTreatActive
                  ? 'Birthday Pass'
                  : effectivePlan === 'free'
                  ? 'Upgrade'
                  : effectivePlan.toUpperCase()}
              </span>
            </button>
          )}

          {/* Save */}
          <button
            className="tv-btn tv-btn-icon"
            onClick={onSaveLocalState}
            title="Save"
          >
            <Save size={15} />
          </button>

          {/* Accent Color Picker */}
          {onChangeAccentColor && (
            <div style={{ position: 'relative' }}>
              <button
                className="tv-btn tv-btn-icon"
                onClick={() => setIsAccentOpen((v) => !v)}
                title="Change Accent Color"
                style={{ color: accentColor }}
              >
                <Palette size={15} />
              </button>
              {isAccentOpen && (
                <>
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 140 }}
                    onClick={() => setIsAccentOpen(false)}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      right: 0,
                      marginTop: 6,
                      padding: 10,
                      backgroundColor: 'var(--tv-bg-secondary)',
                      border: '1px solid var(--tv-border)',
                      borderRadius: 8,
                      boxShadow: '0 10px 28px rgba(0, 0, 0, 0.75)',
                      zIndex: 150,
                      width: 204,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--tv-text-secondary)' }}>
                        Accent Color
                      </span>
                      <button
                        onClick={() => {
                          onChangeAccentColor('#2962ff');
                          setIsAccentOpen(false);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#2962ff',
                          fontSize: 10.5,
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        Set to Default
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      {['#2962ff', '#089981', '#8b5cf6', '#f59e0b', '#f43f5e', '#06b6d4', '#eab308'].map((col) => (
                        <button
                          key={col}
                          onClick={() => {
                            onChangeAccentColor(col);
                            setIsAccentOpen(false);
                          }}
                          title={col}
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: '50%',
                            backgroundColor: col,
                            border: accentColor.toLowerCase() === col ? '2px solid #ffffff' : '1px solid var(--tv-border)',
                            cursor: 'pointer',
                          }}
                        />
                      ))}
                      <label
                        title="Custom Accent Color"
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          overflow: 'hidden',
                          border: '1px solid var(--tv-border)',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)',
                        }}
                      >
                        <input
                          type="color"
                          value={accentColor}
                          onChange={(e) => onChangeAccentColor(e.target.value)}
                          style={{ opacity: 0, width: 22, height: 22, cursor: 'pointer' }}
                        />
                      </label>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Theme Toggle */}
          <button
            className="tv-btn tv-btn-icon"
            onClick={onToggleTheme}
            title={isDarkMode ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {/* Fullscreen */}
          <button
            className="tv-btn tv-btn-icon"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen Mode (F)"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      </header>

      {/* Modals */}
      <SymbolSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectSymbol={onSelectSymbol}
        currentSymbol={currentSymbol}
      />

      <IndicatorsModal
        isOpen={indicatorsOpen}
        onClose={() => setIndicatorsOpen(false)}
        activeIndicators={activeIndicators}
        onToggleIndicator={onToggleIndicator}
      />

      <CompareSymbolModal
        isOpen={isCompareOpen}
        onClose={() => setIsCompareOpen(false)}
        onSelectCompare={onCompareSymbol}
        comparedSymbol={comparedSymbol}
        onRemoveCompare={onRemoveCompare}
      />

      <AlertsModal
        isOpen={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        currentSymbol={currentSymbol}
        alerts={alerts}
        onAddAlert={onAddAlert}
        onDeleteAlert={onDeleteAlert}
        prefilledPrice={alertPrefilledPrice}
      />

      <ChartSettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={chartSettings}
        onUpdateSettings={onUpdateChartSettings}
        initialTab={settingsInitialTab}
        accentColor={accentColor}
        onChangeAccentColor={onChangeAccentColor}
      />

      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </>
  );
};
