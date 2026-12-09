import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronUp,
  ChevronDown,
  FileCode,
  PlayCircle,
  BarChart4,
  Wallet,
  Clock,
  Search,
  Check,
  X,
  Globe,
} from 'lucide-react';
import { StrategyPerformance, MarketSymbol, PaperAccount, PaperPosition, PaperOrder, ChartSettings } from '../../types';
import { PineEditor } from './PineEditor';
import { StrategyTester } from './StrategyTester';
import { MarketScreener } from './MarketScreener';
import { PaperTradingPanel } from './PaperTradingPanel';
import {
  TIMEZONE_LIST,
  TimezoneItem,
  getCleanIanaTimezone,
  formatLiveTime,
} from '../../services/timezone';

interface BottomPanelProps {
  pineCode: string;
  onChangePineCode: (code: string) => void;
  onRunStrategy: () => void;
  strategyPerformance: StrategyPerformance | null;
  onSelectSymbol: (symbol: MarketSymbol) => void;
  paperAccount: PaperAccount;
  paperPositions: PaperPosition[];
  paperOrders: PaperOrder[];
  onClosePosition: (symbol: string) => void;
  onResetAccount: () => void;
  chartSettings: ChartSettings;
  onUpdateChartSettings: (settings: ChartSettings) => void;
  activeDateRange?: string;
  onSelectDateRange?: (range: string) => void;
  onResetScale?: () => void;
}

type BottomTab = 'pine' | 'tester' | 'paper' | 'screener';

export const BottomPanel: React.FC<BottomPanelProps> = ({
  pineCode,
  onChangePineCode,
  onRunStrategy,
  strategyPerformance,
  onSelectSymbol,
  paperAccount,
  paperPositions,
  paperOrders,
  onClosePosition,
  onResetAccount,
  chartSettings,
  onUpdateChartSettings,
  activeDateRange = 'ALL',
  onSelectDateRange,
  onResetScale,
}) => {
  const [activeTab, setActiveTab] = useState<BottomTab>('pine');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAutoScale, setIsAutoScale] = useState<boolean>(false);

  // Timezone State & Selector
  const [isTimezoneOpen, setIsTimezoneOpen] = useState(false);
  const [tzSearch, setTzSearch] = useState('');
  const timezoneRef = useRef<HTMLDivElement>(null);

  const currentTzId = chartSettings.timezone || 'UTC';
  const cleanIana = getCleanIanaTimezone(currentTzId);
  const [liveClock, setLiveClock] = useState(() => formatLiveTime(cleanIana));

  useEffect(() => {
    setLiveClock(formatLiveTime(cleanIana));
    const timer = setInterval(() => {
      setLiveClock(formatLiveTime(cleanIana));
    }, 1000);
    return () => clearInterval(timer);
  }, [cleanIana]);

  // Close timezone dropdown on outside click
  useEffect(() => {
    if (!isTimezoneOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (timezoneRef.current && !timezoneRef.current.contains(e.target as Node)) {
        setIsTimezoneOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isTimezoneOpen]);

  const handleSelectTimezone = (tzId: string) => {
    onUpdateChartSettings({
      ...chartSettings,
      timezone: tzId,
    });
    try {
      localStorage.setItem('tv_chart_timezone', tzId);
    } catch {}
    window.dispatchEvent(new CustomEvent('tv_timezone_changed', { detail: tzId }));
    setIsTimezoneOpen(false);
  };

  const filteredTimezones = TIMEZONE_LIST.filter((tz) => {
    if (!tzSearch.trim()) return true;
    const q = tzSearch.toLowerCase();
    return (
      tz.city.toLowerCase().includes(q) ||
      tz.label.toLowerCase().includes(q) ||
      tz.region.toLowerCase().includes(q) ||
      tz.keywords.toLowerCase().includes(q) ||
      tz.id.toLowerCase().includes(q)
    );
  });
  const activeTzItem = TIMEZONE_LIST.find((t) => t.id === currentTzId || t.iana === currentTzId);

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<boolean>;
      if (typeof customEvent.detail === 'boolean') {
        setIsAutoScale(customEvent.detail);
      }
    };
    window.addEventListener('tv_autoscale_changed', handler);
    return () => window.removeEventListener('tv_autoscale_changed', handler);
  }, []);

  return (
    <div className="tv-bottom-panel">
      {/* Header Tabs */}
      <div className="tv-bottom-tabs">
        <div className="tv-bottom-tab-group">
          <button
            className={`tv-bottom-tab-btn ${activeTab === 'pine' && isExpanded ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('pine');
              setIsExpanded(true);
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <FileCode size={13} /> Pine Editor
            </span>
          </button>

          <button
            className={`tv-bottom-tab-btn ${activeTab === 'tester' && isExpanded ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('tester');
              setIsExpanded(true);
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <PlayCircle size={13} /> Strategy Tester
            </span>
          </button>

          <button
            className={`tv-bottom-tab-btn ${activeTab === 'paper' && isExpanded ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('paper');
              setIsExpanded(true);
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Wallet size={13} color="var(--tv-green)" /> Paper Trading
              {paperPositions.length > 0 && (
                <span
                  style={{
                    backgroundColor: 'var(--tv-green)',
                    color: 'white',
                    borderRadius: 8,
                    padding: '0 4px',
                    fontSize: 9,
                    fontWeight: 700,
                  }}
                >
                  {paperPositions.length}
                </span>
              )}
            </span>
          </button>

          <button
            className={`tv-bottom-tab-btn ${activeTab === 'screener' && isExpanded ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('screener');
              setIsExpanded(true);
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <BarChart4 size={13} /> Market Screener
            </span>
          </button>
        </div>

        {/* Quick Range Selector & Scale Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
          <div style={{ display: 'flex', gap: 2, marginRight: 8 }}>
            {(['1D', '5D', '1M', '3M', '6M', 'YTD', '1Y', 'ALL'] as const).map((r) => (
              <button
                key={r}
                className={`tv-btn ${activeDateRange === r ? 'active' : ''}`}
                style={{
                  height: 22,
                  padding: '0 5px',
                  fontSize: 10,
                  color: activeDateRange === r ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                  fontWeight: activeDateRange === r ? 700 : 500,
                }}
                onClick={() => onSelectDateRange?.(r)}
                title={`Set date range to ${r}`}
              >
                {r}
              </button>
            ))}
          </div>

          <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 4px' }} />

          {/* Scale toggles */}
          <button
            className={`tv-btn ${chartSettings.priceScaleMode === 'percentage' ? 'active' : ''}`}
            style={{ height: 22, padding: '0 6px', fontSize: 10 }}
            onClick={() =>
              onUpdateChartSettings({
                ...chartSettings,
                priceScaleMode: chartSettings.priceScaleMode === 'percentage' ? 'normal' : 'percentage',
              })
            }
            title="Percentage Scale (%)"
          >
            %
          </button>

          <button
            className={`tv-btn ${chartSettings.priceScaleMode === 'logarithmic' ? 'active' : ''}`}
            style={{ height: 22, padding: '0 6px', fontSize: 10 }}
            onClick={() =>
              onUpdateChartSettings({
                ...chartSettings,
                priceScaleMode: chartSettings.priceScaleMode === 'logarithmic' ? 'normal' : 'logarithmic',
              })
            }
            title="Logarithmic Scale (log)"
          >
            log
          </button>

          <button
            className={`tv-btn ${isAutoScale ? 'active' : ''}`}
            style={{ height: 22, padding: '0 6px', fontSize: 10 }}
            onClick={() => {
              const nextAuto = !isAutoScale;
              setIsAutoScale(nextAuto);
              window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: nextAuto }));
              if (nextAuto) {
                onUpdateChartSettings({
                  ...chartSettings,
                  priceScaleMode: 'normal',
                });
                onResetScale?.();
              }
            }}
            title="Toggle Auto Scale (off by default)"
          >
            auto
          </button>

          <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 4px' }} />

          {/* Interactive Timezone and Live Clock Picker */}
          <div style={{ position: 'relative' }} ref={timezoneRef}>
            <button
              className="tv-btn"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '2px 8px',
                fontSize: 10,
                fontFamily: 'monospace',
                height: 22,
                backgroundColor: isTimezoneOpen ? 'var(--tv-bg-hover)' : 'transparent',
                border: isTimezoneOpen ? '1px solid var(--tv-accent)' : '1px solid transparent',
                color: isTimezoneOpen ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                cursor: 'pointer',
                borderRadius: 4,
                userSelect: 'none',
              }}
              onClick={() => setIsTimezoneOpen(!isTimezoneOpen)}
              title={`Active Timezone: ${activeTzItem?.label || currentTzId}. Click to change timezone.`}
            >
              <Clock size={11} style={{ opacity: 0.8 }} />
              <span style={{ fontWeight: 600, color: 'var(--tv-text-primary)' }}>{liveClock.timeStr}</span>
              <span style={{ opacity: 0.75 }}>({liveClock.offsetStr})</span>
            </button>

            {/* Floating Dropdown Popover */}
            {isTimezoneOpen && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '100%',
                  right: 0,
                  marginBottom: 8,
                  width: 320,
                  maxHeight: 420,
                  backgroundColor: 'var(--tv-bg-secondary)',
                  border: '1px solid var(--tv-border)',
                  borderRadius: 8,
                  boxShadow: '0 8px 30px rgba(0, 0, 0, 0.55)',
                  display: 'flex',
                  flexDirection: 'column',
                  zIndex: 10000,
                  overflow: 'hidden',
                }}
              >
                {/* Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderBottom: '1px solid var(--tv-border)',
                    backgroundColor: 'var(--tv-bg-primary)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 12, color: 'var(--tv-text-primary)' }}>
                    <Globe size={14} color="var(--tv-accent)" />
                    <span>Time Zone</span>
                  </div>
                  <button
                    onClick={() => setIsTimezoneOpen(false)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--tv-text-secondary)',
                      cursor: 'pointer',
                      padding: 2,
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Search Bar */}
                <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--tv-border)' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: 'var(--tv-bg-primary)',
                      border: '1px solid var(--tv-border)',
                      borderRadius: 4,
                      padding: '4px 8px',
                    }}
                  >
                    <Search size={13} style={{ opacity: 0.6 }} />
                    <input
                      type="text"
                      placeholder="Search city, timezone, offset..."
                      value={tzSearch}
                      onChange={(e) => setTzSearch(e.target.value)}
                      autoFocus
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--tv-text-primary)',
                        fontSize: 11,
                        outline: 'none',
                        width: '100%',
                      }}
                    />
                    {tzSearch && (
                      <button
                        onClick={() => setTzSearch('')}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--tv-text-secondary)',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Presets */}
                {!tzSearch && (
                  <div style={{ display: 'flex', gap: 6, padding: '6px 12px', borderBottom: '1px solid var(--tv-border)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                    <button
                      className="tv-btn"
                      style={{
                        flex: 1,
                        fontSize: 10,
                        padding: '3px 6px',
                        justifyContent: 'center',
                        backgroundColor: currentTzId === 'UTC' ? 'var(--tv-accent)' : 'transparent',
                        color: currentTzId === 'UTC' ? '#ffffff' : 'var(--tv-text-primary)',
                      }}
                      onClick={() => handleSelectTimezone('UTC')}
                    >
                      UTC (UTC+0)
                    </button>
                    <button
                      className="tv-btn"
                      style={{
                        flex: 1,
                        fontSize: 10,
                        padding: '3px 6px',
                        justifyContent: 'center',
                        backgroundColor: currentTzId === 'Local' ? 'var(--tv-accent)' : 'transparent',
                        color: currentTzId === 'Local' ? '#ffffff' : 'var(--tv-text-primary)',
                      }}
                      onClick={() => handleSelectTimezone('Local')}
                    >
                      Local Device Time
                    </button>
                  </div>
                )}

                {/* Scrollable Timezone List */}
                <div style={{ flex: 1, overflowY: 'auto', maxHeight: 280, padding: '4px 0' }}>
                  {filteredTimezones.length === 0 ? (
                    <div style={{ padding: '16px 12px', textAlign: 'center', color: 'var(--tv-text-secondary)', fontSize: 11 }}>
                      No timezones found matching "{tzSearch}"
                    </div>
                  ) : (
                    filteredTimezones.map((tz) => {
                      const isSelected = tz.id === currentTzId || (currentTzId === 'UTC' && tz.id === 'UTC');
                      const tzLive = formatLiveTime(tz.iana);
                      return (
                        <div
                          key={tz.id}
                          onClick={() => handleSelectTimezone(tz.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 12px',
                            cursor: 'pointer',
                            backgroundColor: isSelected ? 'rgba(41, 98, 255, 0.15)' : 'transparent',
                            color: isSelected ? 'var(--tv-accent)' : 'var(--tv-text-primary)',
                            fontSize: 11,
                            transition: 'background-color 0.1s ease',
                          }}
                          onMouseEnter={(e) => {
                            if (!isSelected) e.currentTarget.style.backgroundColor = 'var(--tv-bg-hover)';
                          }}
                          onMouseLeave={(e) => {
                            if (!isSelected) e.currentTarget.style.backgroundColor = 'transparent';
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span style={{ fontWeight: isSelected ? 700 : 500 }}>{tz.city}</span>
                              <span style={{ fontSize: 9, opacity: 0.6, color: 'var(--tv-text-secondary)' }}>
                                {tz.region}
                              </span>
                            </div>
                            <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)', opacity: 0.85 }}>
                              {tz.label}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontFamily: 'monospace', fontSize: 10, opacity: 0.85 }}>
                              {tzLive.timeStr.slice(0, 5)}
                            </span>
                            <span
                              style={{
                                fontSize: 9,
                                padding: '1px 5px',
                                borderRadius: 3,
                                backgroundColor: isSelected ? 'var(--tv-accent)' : 'var(--tv-border)',
                                color: isSelected ? '#ffffff' : 'var(--tv-text-secondary)',
                                fontWeight: 600,
                                minWidth: 48,
                                textAlign: 'center',
                              }}
                            >
                              {tzLive.offsetStr}
                            </span>
                            {isSelected && <Check size={14} color="var(--tv-accent)" strokeWidth={2.5} />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 4px' }} />

          {/* Expand / Collapse bottom panel */}
          <button
            className="tv-btn tv-btn-icon"
            style={{ width: 24, height: 24 }}
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse Bottom Panel' : 'Expand Bottom Panel'}
          >
            {isExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* Expandable Content Area */}
      {isExpanded && (
        <div className="tv-bottom-content">
          {activeTab === 'pine' && (
            <PineEditor
              code={pineCode}
              onChangeCode={onChangePineCode}
              onRunStrategy={() => {
                onRunStrategy();
                setActiveTab('tester');
              }}
            />
          )}

          {activeTab === 'tester' && (
            <StrategyTester performance={strategyPerformance} />
          )}

          {activeTab === 'paper' && (
            <PaperTradingPanel
              account={paperAccount}
              positions={paperPositions}
              orders={paperOrders}
              onClosePosition={onClosePosition}
              onResetAccount={onResetAccount}
            />
          )}

          {activeTab === 'screener' && (
            <MarketScreener onSelectSymbol={onSelectSymbol} />
          )}
        </div>
      )}
    </div>
  );
};
