import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CandlestickChart,
  SlidersHorizontal,
  Maximize2,
  Palette,
  ShoppingBag,
  RotateCcw,
  Clock,
  Check,
} from 'lucide-react';
import { ChartSettings, DEFAULT_CHART_SETTINGS } from '../../types';
import { TIMEZONE_LIST } from '../../services/timezone';
import { useLanguage } from '../../i18n/LanguageContext';

interface ChartSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: ChartSettings;
  onUpdateSettings: (newSettings: ChartSettings) => void;
  initialTab?: TabKey;
  accentColor?: string;
  onChangeAccentColor?: (color: string) => void;
}

type TabKey = 'symbol' | 'status_line' | 'scales' | 'canvas' | 'trading';

export const ChartSettingsModal: React.FC<ChartSettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  initialTab,
  accentColor = '#2962ff',
  onChangeAccentColor,
}) => {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab || 'symbol');
  const [draft, setDraft] = useState<ChartSettings>(settings);
  const prevIsOpenRef = useRef(false);

  // Sync draft and tab only when freshly opened
  useEffect(() => {
    if (isOpen && !prevIsOpenRef.current) {
      setDraft(settings);
      if (initialTab) {
        setActiveTab(initialTab);
      }
    }
    prevIsOpenRef.current = isOpen;
  }, [isOpen, initialTab, settings]);

  if (!isOpen) return null;

  const handleSave = () => {
    onUpdateSettings(draft);
    onClose();
  };

  const handleResetDefaults = () => {
    setDraft({ ...DEFAULT_CHART_SETTINGS });
    onUpdateSettings({ ...DEFAULT_CHART_SETTINGS });
  };

  const updateDraft = (updates: Partial<ChartSettings>) => {
    const updated = { ...draft, ...updates };
    setDraft(updated);
    // Live preview update
    onUpdateSettings(updated);
  };

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div
        className="tv-settings-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>{tr('chartSettings')}</span>
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        {/* Modal Body: Left Sidebar Tabs + Right Content */}
        <div className="tv-settings-body">
          {/* Sidebar Tabs */}
          <div className="tv-settings-sidebar">
            <button
              className={`tv-settings-tab-btn ${activeTab === 'symbol' ? 'active' : ''}`}
              onClick={() => setActiveTab('symbol')}
            >
              <CandlestickChart size={16} />
              <span>{tr('symbol')}</span>
            </button>

            <button
              className={`tv-settings-tab-btn ${activeTab === 'status_line' ? 'active' : ''}`}
              onClick={() => setActiveTab('status_line')}
            >
              <SlidersHorizontal size={16} />
              <span>{tr('statusLine')}</span>
            </button>

            <button
              className={`tv-settings-tab-btn ${activeTab === 'scales' ? 'active' : ''}`}
              onClick={() => setActiveTab('scales')}
            >
              <Maximize2 size={16} />
              <span>{tr('scales')}</span>
            </button>

            <button
              className={`tv-settings-tab-btn ${activeTab === 'canvas' ? 'active' : ''}`}
              onClick={() => setActiveTab('canvas')}
            >
              <Palette size={16} />
              <span>{tr('canvas')}</span>
            </button>

            <button
              className={`tv-settings-tab-btn ${activeTab === 'trading' ? 'active' : ''}`}
              onClick={() => setActiveTab('trading')}
            >
              <ShoppingBag size={16} />
              <span>{tr('trading')}</span>
            </button>
          </div>

          {/* Tab Content Panel */}
          <div className="tv-settings-content">
            {/* TAB 1: SYMBOL */}
            {activeTab === 'symbol' && (
              <>
                <div>
                  <div className="tv-settings-section-title">Candles</div>

                  {/* Body Colors */}
                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Body</span>
                    <div className="tv-settings-control">
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.candleUpColor}
                          onChange={(e) => updateDraft({ candleUpColor: e.target.value })}
                          title="Bullish candle body"
                        />
                      </div>
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.candleDownColor}
                          onChange={(e) => updateDraft({ candleDownColor: e.target.value })}
                          title="Bearish candle body"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Borders */}
                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showBorders}
                        onChange={(e) => updateDraft({ showBorders: e.target.checked })}
                      />
                      <span>Borders</span>
                    </label>
                    <div className="tv-settings-control">
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.borderUpColor || draft.candleUpColor}
                          disabled={!draft.showBorders}
                          onChange={(e) => updateDraft({ borderUpColor: e.target.value })}
                          title="Bullish border color"
                        />
                      </div>
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.borderDownColor || draft.candleDownColor}
                          disabled={!draft.showBorders}
                          onChange={(e) => updateDraft({ borderDownColor: e.target.value })}
                          title="Bearish border color"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Wick */}
                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showWicks}
                        onChange={(e) => updateDraft({ showWicks: e.target.checked })}
                      />
                      <span>Wick</span>
                    </label>
                    <div className="tv-settings-control">
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.wickUpColor || draft.candleUpColor}
                          disabled={!draft.showWicks}
                          onChange={(e) => updateDraft({ wickUpColor: e.target.value })}
                          title="Bullish wick color"
                        />
                      </div>
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.wickDownColor || draft.candleDownColor}
                          disabled={!draft.showWicks}
                          onChange={(e) => updateDraft({ wickDownColor: e.target.value })}
                          title="Bearish wick color"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="tv-settings-section-title">Price Lines</div>

                  {/* Last Price Line */}
                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showLastPriceLine}
                        onChange={(e) => updateDraft({ showLastPriceLine: e.target.checked })}
                      />
                      <span>Last price line</span>
                    </label>
                    <div className="tv-settings-control">
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.lastPriceLineColor}
                          disabled={!draft.showLastPriceLine}
                          onChange={(e) => updateDraft({ lastPriceLineColor: e.target.value })}
                          title="Last price line color"
                        />
                      </div>
                    </div>
                  </div>

                  {/* High and Low Price Lines */}
                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showHighLowPriceLines}
                        onChange={(e) => updateDraft({ showHighLowPriceLines: e.target.checked })}
                      />
                      <span>High and low price lines</span>
                    </label>
                  </div>

                  {/* Session Breaks */}
                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showSessionBreaks === true}
                        onChange={(e) => updateDraft({ showSessionBreaks: e.target.checked })}
                      />
                      <span>Session breaks (Market Open/Close)</span>
                    </label>
                  </div>

                  {/* Bid and Ask Price Lines */}
                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showBidAskLines}
                        onChange={(e) => updateDraft({ showBidAskLines: e.target.checked })}
                      />
                      <span>Bid and Ask price lines</span>
                    </label>
                    <div className="tv-settings-control" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)' }}>Bid:</span>
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.bidLineColor || '#f23645'}
                          disabled={!draft.showBidAskLines}
                          onChange={(e) => updateDraft({ bidLineColor: e.target.value })}
                          title="Bid line color"
                        />
                      </div>
                      <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>Ask:</span>
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.askLineColor || '#089981'}
                          disabled={!draft.showBidAskLines}
                          onChange={(e) => updateDraft({ askLineColor: e.target.value })}
                          title="Ask line color (Green)"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="tv-settings-section-title">Formatting</div>

                  {/* Precision */}
                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Precision</span>
                    <select
                      className="tv-input"
                      style={{ width: 140, height: 32 }}
                      value={draft.precision}
                      onChange={(e) =>
                        updateDraft({
                          precision: e.target.value === 'auto' ? 'auto' : Number(e.target.value),
                        })
                      }
                    >
                      <option value="auto">Default (Auto)</option>
                      <option value="0">0 (1)</option>
                      <option value="1">1 (0.1)</option>
                      <option value="2">2 (0.01)</option>
                      <option value="3">3 (0.001)</option>
                      <option value="4">4 (0.0001)</option>
                      <option value="6">6 (0.000001)</option>
                      <option value="8">8 (0.00000001)</option>
                    </select>
                  </div>

                  {/* Timezone */}
                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Time Zone</span>
                    <select
                      className="tv-input"
                      style={{ width: 240, height: 32 }}
                      value={draft.timezone}
                      onChange={(e) => updateDraft({ timezone: e.target.value })}
                    >
                      {TIMEZONE_LIST.map((tz) => (
                        <option key={tz.id} value={tz.id}>
                          {tz.city} ({tz.label})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* TAB 2: STATUS LINE */}
            {activeTab === 'status_line' && (
              <>
                <div>
                  <div className="tv-settings-section-title">Symbol Header</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showSymbolLabel}
                        onChange={(e) => updateDraft({ showSymbolLabel: e.target.checked })}
                      />
                      <span>Symbol title and timeframe in legend</span>
                    </label>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showOHLC}
                        onChange={(e) => updateDraft({ showOHLC: e.target.checked })}
                      />
                      <span>Open, high, low, close (OHLC) values</span>
                    </label>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showBarChange}
                        onChange={(e) => updateDraft({ showBarChange: e.target.checked })}
                      />
                      <span>Bar change values (absolute and percentage)</span>
                    </label>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showVolume}
                        onChange={(e) => updateDraft({ showVolume: e.target.checked })}
                      />
                      <span>Volume overlay & legend value</span>
                    </label>
                  </div>
                </div>

                <div>
                  <div className="tv-settings-section-title">Indicators</div>
                  <label className="tv-settings-label">
                    <input
                      type="checkbox"
                      checked={draft.showIndicatorTitles}
                      onChange={(e) => updateDraft({ showIndicatorTitles: e.target.checked })}
                    />
                    <span>Indicator titles and parameters</span>
                  </label>
                </div>
              </>
            )}

            {/* TAB 3: SCALES */}
            {activeTab === 'scales' && (
              <>
                <div>
                  <div className="tv-settings-section-title">Labels on Price Scale</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showSymbolLabel}
                        onChange={(e) => updateDraft({ showSymbolLabel: e.target.checked })}
                      />
                      <span>Symbol name label</span>
                    </label>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showLastPriceLabel}
                        onChange={(e) => updateDraft({ showLastPriceLabel: e.target.checked })}
                      />
                      <span>Symbol last value label</span>
                    </label>

                    {/* Indicator Values on Price Scale (SMA, EMA, etc.) */}
                    <div style={{ padding: '8px 12px', background: 'var(--tv-bg-primary)', borderRadius: 6, border: '1px solid var(--tv-border)' }}>
                      <label className="tv-settings-label" style={{ fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={draft.showIndicatorLastValueLabels !== false}
                          onChange={(e) => updateDraft({ showIndicatorLastValueLabels: e.target.checked })}
                        />
                        <span>Indicators last value labels (SMA, EMA, etc.)</span>
                      </label>
                      <p style={{ fontSize: 11, color: 'var(--tv-text-secondary)', margin: '4px 0 0 24px' }}>
                        Toggles visibility of all indicator value badges (e.g. SMA, EMA, VWAP, Bollinger Bands) on the price scale.
                      </p>
                    </div>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showBidAskPriceLabels !== false}
                        onChange={(e) => updateDraft({ showBidAskPriceLabels: e.target.checked })}
                      />
                      <span>Bid and ask labels (Buy / Sell price tags)</span>
                    </label>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showHighLowPriceLines}
                        onChange={(e) => updateDraft({ showHighLowPriceLines: e.target.checked })}
                      />
                      <span>High and low price labels (H / L tags)</span>
                    </label>

                    {/* Countdown To Bar Close */}
                    <div style={{ padding: '8px 12px', background: 'var(--tv-bg-primary)', borderRadius: 6, border: '1px solid var(--tv-border)' }}>
                      <label className="tv-settings-label" style={{ fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={draft.showCountdownTimer}
                          onChange={(e) => updateDraft({ showCountdownTimer: e.target.checked })}
                        />
                        <Clock size={15} color="var(--tv-accent)" />
                        <span>Countdown to bar close</span>
                      </label>
                      <p style={{ fontSize: 11, color: 'var(--tv-text-secondary)', margin: '4px 0 0 24px' }}>
                        Displays real-time countdown timer directly in the price scale column until the current candle closes.
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="tv-settings-section-title">Price Scale Mode</div>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                    {(['normal', 'logarithmic', 'percentage'] as const).map((mode) => (
                      <button
                        key={mode}
                        className={`tv-btn ${draft.priceScaleMode === mode ? 'active' : ''}`}
                        style={{
                          textTransform: 'capitalize',
                          flex: 1,
                          justifyContent: 'center',
                          borderColor: draft.priceScaleMode === mode ? 'var(--tv-accent)' : undefined,
                        }}
                        onClick={() => updateDraft({ priceScaleMode: mode })}
                      >
                        {mode === 'normal' ? 'Regular' : mode}
                      </button>
                    ))}
                  </div>

                  <label className="tv-settings-label">
                    <input
                      type="checkbox"
                      checked={draft.invertScale}
                      onChange={(e) => updateDraft({ invertScale: e.target.checked })}
                    />
                    <span>Invert scale</span>
                  </label>
                </div>
              </>
            )}

            {/* TAB 4: CANVAS */}
            {activeTab === 'canvas' && (
              <>
                <div>
                  <div className="tv-settings-section-title">Site Typography & Font</div>
                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Font Family</span>
                    <div className="tv-settings-control">
                      <select
                        className="tv-input"
                        style={{ width: 230, height: 32 }}
                        value={draft.fontFamily || 'default'}
                        onChange={(e) => updateDraft({ fontFamily: e.target.value })}
                      >
                        <option value="default">Trebuchet MS (Default)</option>
                        <option value="inter">Inter (Modern & Clean)</option>
                        <option value="roboto">Roboto (Google / Android)</option>
                        <option value="jetbrains">JetBrains Mono (Developer / Monospace)</option>
                        <option value="sf_pro">SF Pro / Segoe UI (System Native)</option>
                        <option value="poppins">Poppins (Geometric & Rounded)</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="tv-settings-section-title">Background</div>
                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Type</span>
                    <div className="tv-settings-control">
                      <select
                        className="tv-input"
                        style={{ width: 110, height: 32 }}
                        value={draft.backgroundType}
                        onChange={(e) =>
                          updateDraft({ backgroundType: e.target.value as 'solid' | 'gradient' })
                        }
                      >
                        <option value="solid">Solid</option>
                        <option value="gradient">Gradient</option>
                      </select>

                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.backgroundColor}
                          onChange={(e) => updateDraft({ backgroundColor: e.target.value })}
                          title="Background color 1"
                        />
                      </div>

                      {draft.backgroundType === 'gradient' && (
                        <div className="tv-color-box">
                          <input
                            type="color"
                            className="tv-color-input"
                            value={draft.backgroundColor2}
                            onChange={(e) => updateDraft({ backgroundColor2: e.target.value })}
                            title="Background color 2 (Gradient bottom)"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {[
                      { label: 'Obsidian', type: 'solid' as const, c1: '#0b0e14', c2: '#131a29' },
                      { label: 'Midnight Gradient', type: 'gradient' as const, c1: '#090d16', c2: '#162447' },
                      { label: 'Emerald Depth', type: 'gradient' as const, c1: '#071312', c2: '#0d2b26' },
                      { label: 'Royal Indigo', type: 'gradient' as const, c1: '#0e0b1a', c2: '#241b4b' },
                      { label: 'Carbon Slate', type: 'gradient' as const, c1: '#131722', c2: '#222838' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          updateDraft({
                            backgroundType: preset.type,
                            backgroundColor: preset.c1,
                            backgroundColor2: preset.c2,
                          })
                        }
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '4px 8px',
                          borderRadius: 6,
                          border: '1px solid var(--tv-border)',
                          background: 'var(--tv-bg-tertiary)',
                          color: 'var(--tv-text-primary)',
                          fontSize: 11,
                          cursor: 'pointer',
                        }}
                      >
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: 3,
                            background:
                              preset.type === 'gradient'
                                ? `linear-gradient(180deg, ${preset.c1}, ${preset.c2})`
                                : preset.c1,
                            border: '1px solid rgba(255,255,255,0.2)',
                          }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="tv-settings-section-title">Grid lines</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showGridLines}
                        onChange={(e) => updateDraft({ showGridLines: e.target.checked })}
                      />
                      <span>Show grid lines</span>
                    </label>

                    {draft.showGridLines && (
                      <>
                        <div className="tv-settings-row">
                          <span className="tv-settings-label" style={{ paddingLeft: 24 }}>
                            Vertical grid lines
                          </span>
                          <div className="tv-settings-control">
                            <div className="tv-color-box">
                              <input
                                type="color"
                                className="tv-color-input"
                                value={draft.vertGridColor}
                                onChange={(e) => updateDraft({ vertGridColor: e.target.value })}
                              />
                            </div>
                            <select
                              className="tv-input"
                              style={{ width: 95, height: 32 }}
                              value={draft.gridLineStyle}
                              onChange={(e) =>
                                updateDraft({
                                  gridLineStyle: e.target.value as 'solid' | 'dashed' | 'dotted',
                                })
                              }
                            >
                              <option value="solid">Solid</option>
                              <option value="dashed">Dashed</option>
                              <option value="dotted">Dotted</option>
                            </select>
                          </div>
                        </div>

                        <div className="tv-settings-row">
                          <span className="tv-settings-label" style={{ paddingLeft: 24 }}>
                            Horizontal grid lines
                          </span>
                          <div className="tv-settings-control">
                            <div className="tv-color-box">
                              <input
                                type="color"
                                className="tv-color-input"
                                value={draft.horzGridColor}
                                onChange={(e) => updateDraft({ horzGridColor: e.target.value })}
                              />
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <div className="tv-settings-section-title">Crosshair</div>
                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Crosshair color & style</span>
                    <div className="tv-settings-control">
                      <div className="tv-color-box">
                        <input
                          type="color"
                          className="tv-color-input"
                          value={draft.crosshairColor}
                          onChange={(e) => updateDraft({ crosshairColor: e.target.value })}
                        />
                      </div>
                      <select
                        className="tv-input"
                        style={{ width: 95, height: 32 }}
                        value={draft.crosshairStyle}
                        onChange={(e) =>
                          updateDraft({
                            crosshairStyle: e.target.value as 'solid' | 'dashed' | 'dotted',
                          })
                        }
                      >
                        <option value="solid">Solid</option>
                        <option value="dashed">Dashed</option>
                        <option value="dotted">Dotted</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  {onChangeAccentColor && (
                    <div style={{ marginBottom: 14 }}>
                      <div className="tv-settings-section-title">UI Accent Color</div>
                      <div className="tv-settings-row">
                        <span className="tv-settings-label">Accent</span>
                        <div className="tv-settings-control" style={{ gap: 6, flexWrap: 'wrap' }}>
                          {['#2962ff', '#089981', '#8b5cf6', '#f59e0b', '#f43f5e', '#06b6d4', '#eab308'].map((col) => (
                            <button
                              key={col}
                              type="button"
                              onClick={() => onChangeAccentColor(col)}
                              style={{
                                width: 18,
                                height: 18,
                                borderRadius: '50%',
                                backgroundColor: col,
                                border: accentColor.toLowerCase() === col ? '2px solid #ffffff' : '1px solid var(--tv-border)',
                                cursor: 'pointer',
                              }}
                            />
                          ))}
                          <div className="tv-color-box">
                            <input
                              type="color"
                              className="tv-color-input"
                              value={accentColor}
                              onChange={(e) => onChangeAccentColor(e.target.value)}
                            />
                          </div>
                          <button
                            type="button"
                            className="tv-btn"
                            onClick={() => onChangeAccentColor('#2962ff')}
                            style={{ fontSize: 11, padding: '2px 8px', height: 24 }}
                          >
                            Set to Default
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="tv-settings-section-title">Watermark</div>
                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showWatermark}
                        onChange={(e) => updateDraft({ showWatermark: e.target.checked })}
                      />
                      <span>Symbol watermark</span>
                    </label>
                    {draft.showWatermark && (
                      <div className="tv-settings-control" style={{ width: 140 }}>
                        <input
                          type="range"
                          min="0.01"
                          max="0.30"
                          step="0.01"
                          value={draft.watermarkOpacity}
                          onChange={(e) =>
                            updateDraft({ watermarkOpacity: parseFloat(e.target.value) })
                          }
                          style={{ width: '100%' }}
                        />
                        <span style={{ fontSize: 11, minWidth: 32, fontFamily: 'var(--tv-mono-font)' }}>
                          {Math.round(draft.watermarkOpacity * 100)}%
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="tv-settings-row">
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={Boolean(draft.showCustomWatermark)}
                        onChange={(e) => updateDraft({ showCustomWatermark: e.target.checked })}
                      />
                      <span>Custom watermark</span>
                    </label>
                    {draft.showCustomWatermark && (
                      <div className="tv-settings-control" style={{ width: 140 }}>
                        <input
                          type="range"
                          min="0.02"
                          max="0.50"
                          step="0.01"
                          value={draft.customWatermarkOpacity ?? 0.12}
                          onChange={(e) =>
                            updateDraft({ customWatermarkOpacity: parseFloat(e.target.value) })
                          }
                          style={{ width: '100%' }}
                        />
                        <span style={{ fontSize: 11, minWidth: 32, fontFamily: 'var(--tv-mono-font)' }}>
                          {Math.round((draft.customWatermarkOpacity ?? 0.12) * 100)}%
                        </span>
                      </div>
                    )}
                  </div>

                  {draft.showCustomWatermark && (
                    <div className="tv-settings-row" style={{ marginTop: 4 }}>
                      <span className="tv-settings-label">Custom text</span>
                      <div className="tv-settings-control" style={{ width: 200 }}>
                        <input
                          type="text"
                          className="tv-input"
                          placeholder="Enter custom watermark..."
                          value={draft.customWatermarkText || ''}
                          onChange={(e) => updateDraft({ customWatermarkText: e.target.value })}
                          style={{ height: 28, fontSize: 12 }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <div className="tv-settings-section-title">Scales Margins</div>
                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Top margin</span>
                    <div className="tv-settings-control" style={{ width: 140 }}>
                      <input
                        type="range"
                        min="5"
                        max="40"
                        step="1"
                        value={draft.topMarginPercent}
                        onChange={(e) =>
                          updateDraft({ topMarginPercent: parseInt(e.target.value, 10) })
                        }
                        style={{ width: '100%' }}
                      />
                      <span style={{ fontSize: 11, minWidth: 32, fontFamily: 'var(--tv-mono-font)' }}>
                        {draft.topMarginPercent}%
                      </span>
                    </div>
                  </div>

                  <div className="tv-settings-row">
                    <span className="tv-settings-label">Bottom margin</span>
                    <div className="tv-settings-control" style={{ width: 140 }}>
                      <input
                        type="range"
                        min="5"
                        max="40"
                        step="1"
                        value={draft.bottomMarginPercent}
                        onChange={(e) =>
                          updateDraft({ bottomMarginPercent: parseInt(e.target.value, 10) })
                        }
                        style={{ width: '100%' }}
                      />
                      <span style={{ fontSize: 11, minWidth: 32, fontFamily: 'var(--tv-mono-font)' }}>
                        {draft.bottomMarginPercent}%
                      </span>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* TAB 5: TRADING */}
            {activeTab === 'trading' && (
              <>
                <div>
                  <div className="tv-settings-section-title">Execution & Chart Visuals</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showPositionsOnChart}
                        onChange={(e) => updateDraft({ showPositionsOnChart: e.target.checked })}
                      />
                      <span>Show open positions on chart</span>
                    </label>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.showOrdersOnChart}
                        onChange={(e) => updateDraft({ showOrdersOnChart: e.target.checked })}
                      />
                      <span>Show working limit / stop orders on chart</span>
                    </label>

                    <label className="tv-settings-label">
                      <input
                        type="checkbox"
                        checked={draft.soundEnabled}
                        onChange={(e) => updateDraft({ soundEnabled: e.target.checked })}
                      />
                      <span>Play sound on orders execution and alerts</span>
                    </label>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="tv-settings-footer">
          <button
            className="tv-btn"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={handleResetDefaults}
          >
            <RotateCcw size={14} />
            <span>Apply Defaults</span>
          </button>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="tv-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              className="tv-btn"
              style={{
                backgroundColor: 'var(--tv-accent)',
                color: '#ffffff',
                borderColor: 'var(--tv-accent)',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontWeight: 600,
              }}
              onClick={handleSave}
            >
              <Check size={15} />
              <span>Ok</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};