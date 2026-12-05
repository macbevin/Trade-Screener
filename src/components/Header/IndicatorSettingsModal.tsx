import React, { useState, useEffect, useRef } from 'react';
import { X, Pin, ChevronDown } from 'lucide-react';
import { DEFAULT_MULTI_MA_LINES, IndicatorConfig, MultiMaLineConfig } from '../../types';

const toHexColor = (col?: string, defaultHex = '#7e57c2'): string => {
  if (!col) return defaultHex;
  if (/^#[0-9a-fA-F]{6}$/.test(col)) return col;
  if (/^#[0-9a-fA-F]{8}$/.test(col)) return col.substring(0, 7);
  if (/^#[0-9a-fA-F]{3}$/.test(col)) {
    return `#${col[1]}${col[1]}${col[2]}${col[2]}${col[3]}${col[3]}`;
  }
  return defaultHex;
};

const ColorPickerItem: React.FC<{
  color?: string;
  defaultColor?: string;
  onChange: (hex: string) => void;
  title?: string;
}> = ({ color, defaultColor = '#7e57c2', onChange, title }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const safeHex = toHexColor(color, defaultColor);

  return (
    <div
      className="tv-ind-color-box"
      style={{ backgroundColor: safeHex }}
      title={title || 'Select color'}
      onClick={(e) => {
        e.stopPropagation();
        inputRef.current?.click();
      }}
    >
      <input
        ref={inputRef}
        type="color"
        className="tv-ind-color-input"
        value={safeHex}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
};

interface IndicatorSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  indicator: IndicatorConfig | null;
  onSave: (updated: IndicatorConfig) => void;
}

const SOURCE_OPTIONS = [
  { value: 'close', label: 'Close' },
  { value: 'open', label: 'Open' },
  { value: 'high', label: 'High' },
  { value: 'low', label: 'Low' },
  { value: 'hl2', label: 'HL2' },
  { value: 'hlc3', label: 'HLC3' },
  { value: 'ohlc4', label: 'OHLC4' },
] as const;

const getIndicatorDefaults = (ind: IndicatorConfig): Partial<IndicatorConfig> => {
  switch (ind.type) {
    case 'RSI':
      return {
        period: 14, rsiSource: 'close', color: '#7e57c2', showRsiLine: true, rsiLineWidth: 2, rsiLineStyle: 'solid',
        showRsiMa: true, rsiMaColor: '#ffeb3b', rsiMaType: 'SMA', rsiMaLength: 14, rsiMaLineWidth: 1, rsiMaLineStyle: 'solid',
        showUpperBand: true, upperBandValue: 70, upperBandColor: '#787b86', upperBandLineStyle: 'dashed',
        showMiddleBand: true, middleBandValue: 50, middleBandColor: '#787b86', middleBandLineStyle: 'dashed',
        showLowerBand: true, lowerBandValue: 30, lowerBandColor: '#787b86', lowerBandLineStyle: 'dashed',
        showBackgroundFill: true, backgroundFillColor: '#7e57c2', showOverboughtFill: true, overboughtFillColor: '#26a69a',
        showOversoldFill: true, oversoldFillColor: '#ef5350',
      };
    case 'SMA':
    case 'EMA':
    case 'WMA':
    case 'DEMA':
    case 'TEMA':
    case 'HMA':
    case 'LSMA':
      return { period: ind.period ?? 25, source: 'close', offset: 0, lineWidth: 2, lineStyle: 'solid' };
    case 'MultiMA':
      return { maLines: DEFAULT_MULTI_MA_LINES.map((l) => ({ ...l })) };
    case 'PivotPoints':
      return { period: 24, color: '#ff9800', upperColor: '#26a69a', lowerColor: '#ef5350', lineWidth: 1 };
    case 'ZigZag':
      return { multiplier: 5, period: 10, color: '#2962ff', lineWidth: 2, lineStyle: 'solid' };
    case 'Stochastic':
      return { period: 14, kPeriod: 1, dPeriod: 3, color: '#2962ff', signalColor: '#ff6d00', showBands: true, bandUpperValue: 80, bandLowerValue: 20, lineWidth: 2 };
    case 'ROC':
    case 'Momentum':
      return { period: ind.period ?? 10, source: 'close', color: '#2962ff', showZeroLine: true, lineWidth: 2 };
    case 'AwesomeOscillator':
      return { histogramUpColor: '#26a69a', histogramDownColor: '#ef5350', showZeroLine: true };
    case 'TRIX':
      return { period: 18, color: '#b71c1c', showZeroLine: true, lineWidth: 2 };
    case 'KST':
      return { color: '#43a047', signalColor: '#f23645', showSignalLine: true, showZeroLine: true, lineWidth: 2 };
    case 'VolumeOscillator':
      return { periodFast: 5, periodSlow: 10, color: '#2962ff', showZeroLine: true, lineWidth: 2 };
    case 'CHOP':
      return { period: 14, color: '#2962ff', showBands: true, bandUpperValue: 61.8, bandLowerValue: 38.2, lineWidth: 2 };
    case 'Aroon':
      return { period: 14, color: '#ff6d00', signalColor: '#2962ff', showSignalLine: true, lineWidth: 2 };
    case 'VWAP':
      return { source: 'hlc3', color: '#2962ff', lineWidth: 2, lineStyle: 'solid' };
    case 'BollingerBands':
      return { period: 20, stdDev: 2, source: 'close', offset: 0, color: '#2962ff', upperColor: '#2962ff', lowerColor: '#2962ff', showFill: true, lineWidth: 1, lineStyle: 'solid' };
    case 'Supertrend':
      return { period: 10, multiplier: 3, upperColor: '#089981', lowerColor: '#f23645', lineWidth: 2, lineStyle: 'solid' };
    case 'DonchianChannels':
      return { period: 20, offset: 0, color: '#2962ff', upperColor: '#2962ff', lowerColor: '#2962ff', showFill: true, lineWidth: 1 };
    case 'KeltnerChannels':
      return { period: 20, multiplier: 2, source: 'close', color: '#2962ff', upperColor: '#2962ff', lowerColor: '#2962ff', showFill: true, lineWidth: 1 };
    case 'ParabolicSAR':
      return { sarStart: 0.02, sarIncrement: 0.02, sarMax: 0.2, color: '#2962ff', lineWidth: 2 };
    case 'IchimokuCloud':
      return { tenkanPeriod: 9, kijunPeriod: 26, senkouBPeriod: 52, displacement: 26, color: '#2962ff', signalColor: '#b71c1c', upperColor: '#26a69a', lowerColor: '#ef5350', lineWidth: 1 };
    case 'MACD':
      return { periodFast: 12, periodSlow: 26, signalPeriod: 9, source: 'close', color: '#2962ff', signalColor: '#ff6d00', histogramUpColor: '#26a69a', histogramDownColor: '#ef5350', showSignalLine: true, showHistogram: true, showZeroLine: true, lineWidth: 2, lineStyle: 'solid' };
    case 'StochRSI':
      return { period: 14, stochLength: 14, kPeriod: 3, dPeriod: 3, source: 'close', color: '#2962ff', signalColor: '#ff6d00', showBands: true, bandUpperValue: 80, bandLowerValue: 20, lineWidth: 2 };
    case 'CCI':
      return { period: 20, source: 'hlc3', color: '#2962ff', showBands: true, bandUpperValue: 100, bandMiddleValue: 0, bandLowerValue: -100, lineWidth: 2 };
    case 'WilliamsR':
      return { period: 14, color: '#7e57c2', showBands: true, bandUpperValue: -20, bandMiddleValue: -50, bandLowerValue: -80, lineWidth: 2 };
    case 'ATR':
      return { period: 14, smoothingType: 'RMA', color: '#b71c1c', lineWidth: 2, lineStyle: 'solid' };
    case 'MFI':
      return { period: 14, color: '#7e57c2', showBands: true, bandUpperValue: 80, bandLowerValue: 20, lineWidth: 2 };
    case 'ADX':
      return { period: 14, signalPeriod: 14, color: '#f23645', upperColor: '#2962ff', lowerColor: '#ff9800', lineWidth: 2 };
    case 'CMF':
      return { period: 20, color: '#43a047', showZeroLine: true, lineWidth: 2 };
    case 'OBV':
      return { color: '#2962ff', lineWidth: 2, lineStyle: 'solid' };
    case 'Volume':
      return { histogramUpColor: '#26a69a', histogramDownColor: '#ef5350', period: 20, showSignalLine: false, signalColor: '#ff9800' };
    default:
      return { lineWidth: 2, lineStyle: 'solid' };
  }
};

export const IndicatorSettingsModal: React.FC<IndicatorSettingsModalProps> = ({
  isOpen,
  onClose,
  indicator,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<'inputs' | 'style' | 'visibility'>('style');
  const [draft, setDraft] = useState<IndicatorConfig | null>(indicator);
  const [showDefaultsMenu, setShowDefaultsMenu] = useState(false);

  useEffect(() => {
    if (indicator) {
      const defaults = getIndicatorDefaults(indicator);
      setDraft({
        ...defaults,
        ...indicator,
        color: indicator.color || defaults.color || '#7e57c2',
        lineWidth: indicator.lineWidth ?? defaults.lineWidth ?? 2,
        lineStyle: indicator.lineStyle || defaults.lineStyle || 'solid',
        source: indicator.source || defaults.source || 'close',
        precision: indicator.precision || 'default',
        showLabelsOnPriceScale: indicator.showLabelsOnPriceScale !== false,
        showValuesInStatusLine: indicator.showValuesInStatusLine !== false,
        showInputsInStatusLine: indicator.showInputsInStatusLine !== false,
        showRsiLine: indicator.showRsiLine !== false,
        rsiLineWidth: indicator.rsiLineWidth ?? 2,
        rsiLineStyle: indicator.rsiLineStyle || 'solid',
        showRsiMa: indicator.showRsiMa !== false,
        rsiMaColor: indicator.rsiMaColor || '#ffeb3b',
        rsiMaType: indicator.rsiMaType || 'SMA',
        rsiMaLength: indicator.rsiMaLength ?? 14,
        rsiMaLineWidth: indicator.rsiMaLineWidth ?? 1,
        rsiMaLineStyle: indicator.rsiMaLineStyle || 'solid',
        rsiMaBbStdDev: indicator.rsiMaBbStdDev ?? 2,
        showUpperBand: indicator.showUpperBand !== false,
        upperBandValue: indicator.upperBandValue ?? 70,
        upperBandColor: indicator.upperBandColor || '#787b86',
        upperBandLineStyle: indicator.upperBandLineStyle || 'dashed',
        showMiddleBand: indicator.showMiddleBand !== false,
        middleBandValue: indicator.middleBandValue ?? 50,
        middleBandColor: indicator.middleBandColor || '#787b86',
        middleBandLineStyle: indicator.middleBandLineStyle || 'dashed',
        showLowerBand: indicator.showLowerBand !== false,
        lowerBandValue: indicator.lowerBandValue ?? 30,
        lowerBandColor: indicator.lowerBandColor || '#787b86',
        lowerBandLineStyle: indicator.lowerBandLineStyle || 'dashed',
        showBackgroundFill: indicator.showBackgroundFill !== false,
        backgroundFillColor: indicator.backgroundFillColor || '#7e57c2',
        showOverboughtFill: indicator.showOverboughtFill !== false,
        overboughtFillColor: indicator.overboughtFillColor || '#26a69a',
        showOversoldFill: indicator.showOversoldFill !== false,
        oversoldFillColor: indicator.oversoldFillColor || '#ef5350',
        rsiSource: indicator.rsiSource || 'close',
        visibilityTimeframes: indicator.visibilityTimeframes || {
          seconds: true,
          minutes: true,
          hours: true,
          days: true,
          weeks: true,
          months: true,
        },
      });
    }
  }, [indicator, isOpen]);

  if (!isOpen || !draft) return null;

  const handleApply = () => {
    if (draft) {
      onSave(draft);
      onClose();
    }
  };

  const handleResetDefaults = () => {
    const defaults = getIndicatorDefaults(draft);
    setDraft({
      ...draft,
      ...defaults,
      visible: true,
      precision: 'default',
      showLabelsOnPriceScale: true,
      showPriceScaleLabel: true,
      showValuesInStatusLine: true,
      showInputsInStatusLine: true,
      visibilityTimeframes: {
        seconds: true,
        minutes: true,
        hours: true,
        days: true,
        weeks: true,
        months: true,
      },
    });
    setShowDefaultsMenu(false);
  };

  const isRSI = draft.type === 'RSI';

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div
        className="tv-ind-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: isRSI ? 380 : draft.type === 'MultiMA' ? 500 : 440 }}
      >
        {/* Header */}
        <div className="tv-ind-header">
          <div className="tv-ind-title">{draft.type === 'RSI' ? 'RSI' : draft.name}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button className="tv-btn tv-btn-icon" style={{ width: 24, height: 24 }} title="Pin">
              <Pin size={13} color="#787b86" />
            </button>
            <button className="tv-btn tv-btn-icon" style={{ width: 24, height: 24 }} onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="tv-ind-tabs">
          <button
            className={`tv-ind-tab ${activeTab === 'inputs' ? 'active' : ''}`}
            onClick={() => setActiveTab('inputs')}
          >
            Inputs
          </button>
          <button
            className={`tv-ind-tab ${activeTab === 'style' ? 'active' : ''}`}
            onClick={() => setActiveTab('style')}
          >
            Style
          </button>
          <button
            className={`tv-ind-tab ${activeTab === 'visibility' ? 'active' : ''}`}
            onClick={() => setActiveTab('visibility')}
          >
            Visibility
          </button>
        </div>

        {/* Tab Content */}
        <div className="tv-ind-body">
          {activeTab === 'inputs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {isRSI ? (
                <>
                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">RSI Length</span>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      className="tv-ind-num-input"
                      style={{ width: 80 }}
                      value={draft.period ?? 14}
                      onChange={(e) =>
                        setDraft({ ...draft, period: Math.max(1, parseInt(e.target.value, 10) || 14) })
                      }
                    />
                  </div>

                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">Source</span>
                    <select
                      className="tv-ind-select"
                      style={{ width: 110 }}
                      value={draft.rsiSource || 'close'}
                      onChange={(e) => setDraft({ ...draft, rsiSource: e.target.value as any })}
                    >
                      <option value="close">Close</option>
                      <option value="open">Open</option>
                      <option value="high">High</option>
                      <option value="low">Low</option>
                      <option value="hl2">HL2</option>
                      <option value="hlc3">HLC3</option>
                      <option value="ohlc4">OHLC4</option>
                    </select>
                  </div>

                  <div className="tv-ind-section-label" style={{ marginTop: 12 }}>RSI-BASED MA</div>

                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">MA Type</span>
                    <select
                      className="tv-ind-select"
                      style={{ width: 110 }}
                      value={draft.rsiMaType || 'SMA'}
                      onChange={(e) => setDraft({ ...draft, rsiMaType: e.target.value as any })}
                    >
                      <option value="SMA">SMA</option>
                      <option value="EMA">EMA</option>
                      <option value="WMA">WMA</option>
                      <option value="BollingerBands">Bollinger Bands</option>
                    </select>
                  </div>

                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">MA Length</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      className="tv-ind-num-input"
                      style={{ width: 80 }}
                      value={draft.rsiMaLength ?? 14}
                      onChange={(e) =>
                        setDraft({ ...draft, rsiMaLength: Math.max(1, parseInt(e.target.value, 10) || 14) })
                      }
                    />
                  </div>

                  {draft.rsiMaType === 'BollingerBands' && (
                    <div className="tv-ind-row">
                      <span className="tv-ind-row-left">BB StdDev</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0.1}
                        max={10}
                        className="tv-ind-num-input"
                        style={{ width: 80 }}
                        value={draft.rsiMaBbStdDev ?? 2}
                        onChange={(e) =>
                          setDraft({ ...draft, rsiMaBbStdDev: parseFloat(e.target.value) || 2 })
                        }
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* MultiMA (5 SMA + 5 EMA) Inputs */}
                  {draft.type === 'MultiMA' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {(['SMA', 'EMA'] as const).map((groupKind) => {
                        const lines = (draft.maLines || DEFAULT_MULTI_MA_LINES).filter((l) => l.kind === groupKind);
                        return (
                          <div key={groupKind} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            <div className="tv-ind-section-label" style={{ marginTop: 4 }}>
                              {groupKind === 'SMA' ? '5 SIMPLE MOVING AVERAGES (SMA)' : '5 EXPONENTIAL MOVING AVERAGES (EMA)'}
                            </div>
                            {lines.map((line, idx) => {
                              const updateLine = (patch: Partial<MultiMaLineConfig>) => {
                                const all = (draft.maLines || DEFAULT_MULTI_MA_LINES).map((item) =>
                                  item.id === line.id ? { ...item, ...patch } : item
                                );
                                setDraft({ ...draft, maLines: all });
                              };
                              return (
                                <div key={line.id} className="tv-ind-row" style={{ gap: 6 }}>
                                  <span className="tv-ind-row-left" style={{ minWidth: 56, fontWeight: 600 }}>
                                    {groupKind} {idx + 1}
                                  </span>
                                  <div className="tv-ind-row-right" style={{ gap: 6 }}>
                                    <input
                                      type="number"
                                      min={1}
                                      max={500}
                                      className="tv-ind-num-input"
                                      style={{ width: 62 }}
                                      title="Length"
                                      value={line.period}
                                      onChange={(e) =>
                                        updateLine({ period: Math.max(1, parseInt(e.target.value, 10) || 1) })
                                      }
                                    />
                                    <select
                                      className="tv-ind-select"
                                      style={{ width: 84 }}
                                      title="Source"
                                      value={line.source || 'close'}
                                      onChange={(e) => updateLine({ source: e.target.value as any })}
                                    >
                                      {SOURCE_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                    <input
                                      type="number"
                                      min={-100}
                                      max={100}
                                      className="tv-ind-num-input"
                                      style={{ width: 52 }}
                                      title="Offset"
                                      value={line.offset ?? 0}
                                      onChange={(e) => updateLine({ offset: parseInt(e.target.value, 10) || 0 })}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Length / Period (for single-period indicators) */}
                  {draft.period !== undefined &&
                    !['ADX', 'StochRSI', 'Stochastic'].includes(draft.type) && (
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">
                          {draft.type === 'Supertrend'
                            ? 'ATR Length'
                            : draft.type === 'Volume'
                            ? 'Volume MA Length'
                            : draft.type === 'PivotPoints'
                            ? 'Lookback Bars'
                            : draft.type === 'ZigZag'
                            ? 'Depth'
                            : 'Length'}
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.period}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              period: Math.max(1, parseInt(e.target.value, 10) || 1),
                            })
                          }
                        />
                      </div>
                    )}

                  {/* Source (for price-based indicators) */}
                  {[
                    'SMA', 'EMA', 'WMA', 'DEMA', 'TEMA', 'HMA', 'LSMA',
                    'VWAP', 'BollingerBands', 'KeltnerChannels', 'MACD', 'CCI', 'ROC', 'Momentum',
                  ].includes(draft.type) && (
                    <div className="tv-ind-row">
                      <span className="tv-ind-row-left">Source</span>
                      <select
                        className="tv-ind-select"
                        style={{ width: 110 }}
                        value={draft.source || 'close'}
                        onChange={(e) => setDraft({ ...draft, source: e.target.value as any })}
                      >
                        {SOURCE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* StdDev / Multiplier */}
                  {draft.stdDev !== undefined && (
                    <div className="tv-ind-row">
                      <span className="tv-ind-row-left">StdDev</span>
                      <input
                        type="number"
                        step={0.1}
                        min={0.1}
                        max={10}
                        className="tv-ind-num-input"
                        style={{ width: 80 }}
                        value={draft.stdDev}
                        onChange={(e) =>
                          setDraft({ ...draft, stdDev: parseFloat(e.target.value) || 2 })
                        }
                      />
                    </div>
                  )}
                  {draft.multiplier !== undefined && (
                    <div className="tv-ind-row">
                      <span className="tv-ind-row-left">
                        {draft.type === 'Supertrend'
                          ? 'Factor'
                          : draft.type === 'ZigZag'
                          ? 'Price Deviation (%)'
                          : 'Multiplier'}
                      </span>
                      <input
                        type="number"
                        step={0.1}
                        min={0.1}
                        max={20}
                        className="tv-ind-num-input"
                        style={{ width: 80 }}
                        value={draft.multiplier}
                        onChange={(e) =>
                          setDraft({ ...draft, multiplier: parseFloat(e.target.value) || 1 })
                        }
                      />
                    </div>
                  )}

                  {/* Offset */}
                  {['SMA', 'EMA', 'WMA', 'BollingerBands', 'DonchianChannels'].includes(draft.type) && (
                    <div className="tv-ind-row">
                      <span className="tv-ind-row-left">Offset</span>
                      <input
                        type="number"
                        min={-100}
                        max={100}
                        className="tv-ind-num-input"
                        style={{ width: 80 }}
                        value={draft.offset ?? 0}
                        onChange={(e) =>
                          setDraft({ ...draft, offset: parseInt(e.target.value, 10) || 0 })
                        }
                      />
                    </div>
                  )}

                  {/* MACD Fast / Slow / Signal */}
                  {draft.type === 'MACD' && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Fast Length</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.periodFast ?? 12}
                          onChange={(e) =>
                            setDraft({ ...draft, periodFast: Math.max(1, parseInt(e.target.value, 10) || 12) })
                          }
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Slow Length</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.periodSlow ?? 26}
                          onChange={(e) =>
                            setDraft({ ...draft, periodSlow: Math.max(1, parseInt(e.target.value, 10) || 26) })
                          }
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Signal Smoothing</span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.signalPeriod ?? 9}
                          onChange={(e) =>
                            setDraft({ ...draft, signalPeriod: Math.max(1, parseInt(e.target.value, 10) || 9) })
                          }
                        />
                      </div>
                    </>
                  )}

                  {/* Stochastic / VolumeOscillator */}
                  {draft.type === 'Stochastic' && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">%K Length</span>
                        <input type="number" min={1} max={200} className="tv-ind-num-input" style={{ width: 80 }} value={draft.period ?? 14} onChange={(e) => setDraft({ ...draft, period: Math.max(1, parseInt(e.target.value, 10) || 14) })} />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">%K Smoothing</span>
                        <input type="number" min={1} max={50} className="tv-ind-num-input" style={{ width: 80 }} value={draft.kPeriod ?? 1} onChange={(e) => setDraft({ ...draft, kPeriod: Math.max(1, parseInt(e.target.value, 10) || 1) })} />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">%D Smoothing</span>
                        <input type="number" min={1} max={50} className="tv-ind-num-input" style={{ width: 80 }} value={draft.dPeriod ?? 3} onChange={(e) => setDraft({ ...draft, dPeriod: Math.max(1, parseInt(e.target.value, 10) || 3) })} />
                      </div>
                    </>
                  )}
                  {draft.type === 'VolumeOscillator' && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Short Length</span>
                        <input type="number" min={1} max={200} className="tv-ind-num-input" style={{ width: 80 }} value={draft.periodFast ?? 5} onChange={(e) => setDraft({ ...draft, periodFast: Math.max(1, parseInt(e.target.value, 10) || 5) })} />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Long Length</span>
                        <input type="number" min={1} max={200} className="tv-ind-num-input" style={{ width: 80 }} value={draft.periodSlow ?? 10} onChange={(e) => setDraft({ ...draft, periodSlow: Math.max(1, parseInt(e.target.value, 10) || 10) })} />
                      </div>
                    </>
                  )}

                  {/* StochRSI */}
                  {draft.type === 'StochRSI' && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">K</span>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.kPeriod ?? 3}
                          onChange={(e) =>
                            setDraft({ ...draft, kPeriod: Math.max(1, parseInt(e.target.value, 10) || 3) })
                          }
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">D</span>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.dPeriod ?? 3}
                          onChange={(e) =>
                            setDraft({ ...draft, dPeriod: Math.max(1, parseInt(e.target.value, 10) || 3) })
                          }
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">RSI Length</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.period ?? 14}
                          onChange={(e) =>
                            setDraft({ ...draft, period: Math.max(1, parseInt(e.target.value, 10) || 14) })
                          }
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Stochastic Length</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.stochLength ?? 14}
                          onChange={(e) =>
                            setDraft({ ...draft, stochLength: Math.max(1, parseInt(e.target.value, 10) || 14) })
                          }
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">RSI Source</span>
                        <select
                          className="tv-ind-select"
                          style={{ width: 110 }}
                          value={draft.source || 'close'}
                          onChange={(e) => setDraft({ ...draft, source: e.target.value as any })}
                        >
                          {SOURCE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}

                  {/* Parabolic SAR */}
                  {draft.type === 'ParabolicSAR' && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Start</span>
                        <input
                          type="number"
                          step={0.01}
                          min={0.001}
                          max={1}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.sarStart ?? 0.02}
                          onChange={(e) => setDraft({ ...draft, sarStart: parseFloat(e.target.value) || 0.02 })}
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Increment</span>
                        <input
                          type="number"
                          step={0.01}
                          min={0.001}
                          max={1}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.sarIncrement ?? 0.02}
                          onChange={(e) => setDraft({ ...draft, sarIncrement: parseFloat(e.target.value) || 0.02 })}
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Max Value</span>
                        <input
                          type="number"
                          step={0.01}
                          min={0.01}
                          max={2}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.sarMax ?? 0.2}
                          onChange={(e) => setDraft({ ...draft, sarMax: parseFloat(e.target.value) || 0.2 })}
                        />
                      </div>
                    </>
                  )}

                  {/* Ichimoku Cloud */}
                  {draft.type === 'IchimokuCloud' && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Conversion Line Length</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.tenkanPeriod ?? 9}
                          onChange={(e) => setDraft({ ...draft, tenkanPeriod: Math.max(1, parseInt(e.target.value, 10) || 9) })}
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Base Line Length</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.kijunPeriod ?? 26}
                          onChange={(e) => setDraft({ ...draft, kijunPeriod: Math.max(1, parseInt(e.target.value, 10) || 26) })}
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Leading Span B Length</span>
                        <input
                          type="number"
                          min={1}
                          max={300}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.senkouBPeriod ?? 52}
                          onChange={(e) => setDraft({ ...draft, senkouBPeriod: Math.max(1, parseInt(e.target.value, 10) || 52) })}
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">Lagging Span</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.displacement ?? 26}
                          onChange={(e) => setDraft({ ...draft, displacement: Math.max(1, parseInt(e.target.value, 10) || 26) })}
                        />
                      </div>
                    </>
                  )}

                  {/* ATR Smoothing */}
                  {draft.type === 'ATR' && (
                    <div className="tv-ind-row">
                      <span className="tv-ind-row-left">Smoothing</span>
                      <select
                        className="tv-ind-select"
                        style={{ width: 110 }}
                        value={draft.smoothingType || 'RMA'}
                        onChange={(e) => setDraft({ ...draft, smoothingType: e.target.value as any })}
                      >
                        <option value="RMA">RMA</option>
                        <option value="SMA">SMA</option>
                        <option value="EMA">EMA</option>
                        <option value="WMA">WMA</option>
                      </select>
                    </div>
                  )}

                  {/* ADX */}
                  {draft.type === 'ADX' && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">ADX Smoothing</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.signalPeriod ?? 14}
                          onChange={(e) => setDraft({ ...draft, signalPeriod: Math.max(1, parseInt(e.target.value, 10) || 14) })}
                        />
                      </div>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">DI Length</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          className="tv-ind-num-input"
                          style={{ width: 80 }}
                          value={draft.period ?? 14}
                          onChange={(e) => setDraft({ ...draft, period: Math.max(1, parseInt(e.target.value, 10) || 14) })}
                        />
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'style' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
              {isRSI ? (
                <>
                  {/* 1. RSI Line */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showRsiLine !== false}
                        onChange={(e) => setDraft({ ...draft, showRsiLine: e.target.checked })}
                      />
                      <span>RSI</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.color}
                        defaultColor="#7e57c2"
                        title="Change RSI Line Color"
                        onChange={(col) => setDraft({ ...draft, color: col })}
                      />
                      <select
                        className="tv-ind-line-btn"
                        value={draft.rsiLineWidth ?? 2}
                        onChange={(e) => setDraft({ ...draft, rsiLineWidth: parseInt(e.target.value, 10) })}
                      >
                        <option value={1}>1px</option>
                        <option value={2}>2px</option>
                        <option value={3}>3px</option>
                        <option value={4}>4px</option>
                      </select>
                      <select
                        className="tv-ind-line-btn"
                        value={draft.rsiLineStyle || 'solid'}
                        onChange={(e) => setDraft({ ...draft, rsiLineStyle: e.target.value as any })}
                      >
                        <option value="solid">—</option>
                        <option value="dashed">--</option>
                        <option value="dotted">···</option>
                      </select>
                    </div>
                  </div>

                  {/* 2. RSI-based MA */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showRsiMa !== false}
                        onChange={(e) => setDraft({ ...draft, showRsiMa: e.target.checked })}
                      />
                      <span>RSI-based MA</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.rsiMaColor}
                        defaultColor="#ffeb3b"
                        title="Change RSI-based MA Color"
                        onChange={(col) => setDraft({ ...draft, rsiMaColor: col })}
                      />
                      <select
                        className="tv-ind-line-btn"
                        value={draft.rsiMaLineWidth ?? 1}
                        onChange={(e) => setDraft({ ...draft, rsiMaLineWidth: parseInt(e.target.value, 10) })}
                      >
                        <option value={1}>1px</option>
                        <option value={2}>2px</option>
                        <option value={3}>3px</option>
                      </select>
                      <select
                        className="tv-ind-line-btn"
                        value={draft.rsiMaLineStyle || 'solid'}
                        onChange={(e) => setDraft({ ...draft, rsiMaLineStyle: e.target.value as any })}
                      >
                        <option value="solid">—</option>
                        <option value="dashed">--</option>
                        <option value="dotted">···</option>
                      </select>
                    </div>
                  </div>

                  {/* 3. RSI Upper Band */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showUpperBand !== false}
                        onChange={(e) => setDraft({ ...draft, showUpperBand: e.target.checked })}
                      />
                      <span>RSI Upper Band</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.upperBandColor}
                        defaultColor="#787b86"
                        title="Change Upper Band Color"
                        onChange={(col) => setDraft({ ...draft, upperBandColor: col })}
                      />
                      <select
                        className="tv-ind-line-btn"
                        value={draft.upperBandLineStyle || 'dashed'}
                        onChange={(e) => setDraft({ ...draft, upperBandLineStyle: e.target.value as any })}
                      >
                        <option value="dashed">--</option>
                        <option value="solid">—</option>
                        <option value="dotted">···</option>
                      </select>
                      <input
                        type="number"
                        className="tv-ind-num-input"
                        value={draft.upperBandValue ?? 70}
                        onChange={(e) =>
                          setDraft({ ...draft, upperBandValue: parseFloat(e.target.value) || 70 })
                        }
                      />
                    </div>
                  </div>

                  {/* 4. RSI Middle Band */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showMiddleBand !== false}
                        onChange={(e) => setDraft({ ...draft, showMiddleBand: e.target.checked })}
                      />
                      <span>RSI Middle Band</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.middleBandColor}
                        defaultColor="#787b86"
                        title="Change Middle Band Color"
                        onChange={(col) => setDraft({ ...draft, middleBandColor: col })}
                      />
                      <select
                        className="tv-ind-line-btn"
                        value={draft.middleBandLineStyle || 'dashed'}
                        onChange={(e) => setDraft({ ...draft, middleBandLineStyle: e.target.value as any })}
                      >
                        <option value="dashed">--</option>
                        <option value="solid">—</option>
                        <option value="dotted">···</option>
                      </select>
                      <input
                        type="number"
                        className="tv-ind-num-input"
                        value={draft.middleBandValue ?? 50}
                        onChange={(e) =>
                          setDraft({ ...draft, middleBandValue: parseFloat(e.target.value) || 50 })
                        }
                      />
                    </div>
                  </div>

                  {/* 5. RSI Lower Band */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showLowerBand !== false}
                        onChange={(e) => setDraft({ ...draft, showLowerBand: e.target.checked })}
                      />
                      <span>RSI Lower Band</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.lowerBandColor}
                        defaultColor="#787b86"
                        title="Change Lower Band Color"
                        onChange={(col) => setDraft({ ...draft, lowerBandColor: col })}
                      />
                      <select
                        className="tv-ind-line-btn"
                        value={draft.lowerBandLineStyle || 'dashed'}
                        onChange={(e) => setDraft({ ...draft, lowerBandLineStyle: e.target.value as any })}
                      >
                        <option value="dashed">--</option>
                        <option value="solid">—</option>
                        <option value="dotted">···</option>
                      </select>
                      <input
                        type="number"
                        className="tv-ind-num-input"
                        value={draft.lowerBandValue ?? 30}
                        onChange={(e) =>
                          setDraft({ ...draft, lowerBandValue: parseFloat(e.target.value) || 30 })
                        }
                      />
                    </div>
                  </div>

                  {/* 6. RSI Background Fill */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showBackgroundFill !== false}
                        onChange={(e) => setDraft({ ...draft, showBackgroundFill: e.target.checked })}
                      />
                      <span>RSI Background Fill</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.backgroundFillColor}
                        defaultColor="#7e57c2"
                        title="Change Background Fill Color"
                        onChange={(col) => setDraft({ ...draft, backgroundFillColor: col })}
                      />
                    </div>
                  </div>

                  {/* 7. Overbought Gradient Fill */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showOverboughtFill !== false}
                        onChange={(e) => setDraft({ ...draft, showOverboughtFill: e.target.checked })}
                      />
                      <span>Overbought Gradient Fill</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.overboughtFillColor}
                        defaultColor="#26a69a"
                        title="Change Overbought Fill Color"
                        onChange={(col) => setDraft({ ...draft, overboughtFillColor: col })}
                      />
                    </div>
                  </div>

                  {/* 8. Oversold Gradient Fill */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showOversoldFill !== false}
                        onChange={(e) => setDraft({ ...draft, showOversoldFill: e.target.checked })}
                      />
                      <span>Oversold Gradient Fill</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.oversoldFillColor}
                        defaultColor="#ef5350"
                        title="Change Oversold Fill Color"
                        onChange={(col) => setDraft({ ...draft, oversoldFillColor: col })}
                      />
                    </div>
                  </div>

                  {/* OUTPUT VALUES */}
                  <div className="tv-ind-section-label">OUTPUT VALUES</div>

                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">Precision</span>
                    <select
                      className="tv-ind-select"
                      style={{ width: 110 }}
                      value={draft.precision || 'default'}
                      onChange={(e) => setDraft({ ...draft, precision: e.target.value })}
                    >
                      <option value="default">Default</option>
                      <option value="0">0</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                    </select>
                  </div>

                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showLabelsOnPriceScale !== false}
                        onChange={(e) => setDraft({ ...draft, showLabelsOnPriceScale: e.target.checked })}
                      />
                      <span>Labels on price scale</span>
                    </label>
                  </div>

                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showValuesInStatusLine !== false}
                        onChange={(e) => setDraft({ ...draft, showValuesInStatusLine: e.target.checked })}
                      />
                      <span>Values in status line</span>
                    </label>
                  </div>

                  {/* INPUT VALUES */}
                  <div className="tv-ind-section-label">INPUT VALUES</div>

                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showInputsInStatusLine !== false}
                        onChange={(e) => setDraft({ ...draft, showInputsInStatusLine: e.target.checked })}
                      />
                      <span>Inputs in status line</span>
                    </label>
                  </div>
                </>
              ) : draft.type === 'MultiMA' ? (
                <>
                  {(['SMA', 'EMA'] as const).map((groupKind) => {
                    const lines = (draft.maLines || DEFAULT_MULTI_MA_LINES).filter((l) => l.kind === groupKind);
                    return (
                      <div key={groupKind} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div className="tv-ind-section-label" style={{ marginTop: 4 }}>
                          {groupKind === 'SMA' ? 'SMA LINES (1–5)' : 'EMA LINES (1–5)'}
                        </div>
                        {lines.map((line, idx) => {
                          const updateLine = (patch: Partial<MultiMaLineConfig>) => {
                            const all = (draft.maLines || DEFAULT_MULTI_MA_LINES).map((item) =>
                              item.id === line.id ? { ...item, ...patch } : item
                            );
                            setDraft({ ...draft, maLines: all });
                          };
                          return (
                            <div key={line.id} className="tv-ind-row">
                              <label className="tv-ind-row-left">
                                <input
                                  type="checkbox"
                                  checked={line.enabled}
                                  onChange={(e) => updateLine({ enabled: e.target.checked })}
                                />
                                <span>
                                  {groupKind} {idx + 1} ({line.period})
                                </span>
                              </label>
                              <div className="tv-ind-row-right">
                                <ColorPickerItem
                                  color={line.color}
                                  defaultColor="#2962ff"
                                  title={`Change ${groupKind} ${idx + 1} Color`}
                                  onChange={(col) => updateLine({ color: col })}
                                />
                                <select
                                  className="tv-ind-line-btn"
                                  value={line.lineWidth}
                                  onChange={(e) => updateLine({ lineWidth: parseInt(e.target.value, 10) })}
                                >
                                  <option value={1}>1px</option>
                                  <option value={2}>2px</option>
                                  <option value={3}>3px</option>
                                  <option value={4}>4px</option>
                                </select>
                                <select
                                  className="tv-ind-line-btn"
                                  value={line.lineStyle}
                                  onChange={(e) => updateLine({ lineStyle: e.target.value as any })}
                                >
                                  <option value="solid">───</option>
                                  <option value="dashed">- - -</option>
                                  <option value="dotted">····</option>
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}

                  <div className="tv-ind-section-label">OUTPUT VALUES</div>
                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">Precision</span>
                    <select
                      className="tv-ind-select"
                      style={{ width: 110 }}
                      value={draft.precision || 'default'}
                      onChange={(e) => setDraft({ ...draft, precision: e.target.value })}
                    >
                      <option value="default">Default</option>
                      <option value="0">0</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                    </select>
                  </div>
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showLabelsOnPriceScale !== false && draft.showPriceScaleLabel !== false}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            showLabelsOnPriceScale: e.target.checked,
                            showPriceScaleLabel: e.target.checked,
                          })
                        }
                      />
                      <span>Labels on price scale</span>
                    </label>
                  </div>
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showValuesInStatusLine !== false}
                        onChange={(e) => setDraft({ ...draft, showValuesInStatusLine: e.target.checked })}
                      />
                      <span>Values in status line</span>
                    </label>
                  </div>
                  <div className="tv-ind-section-label">INPUT VALUES</div>
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showInputsInStatusLine !== false}
                        onChange={(e) => setDraft({ ...draft, showInputsInStatusLine: e.target.checked })}
                      />
                      <span>Inputs in status line</span>
                    </label>
                  </div>
                </>
              ) : (
                <>
                  {/* Primary Plot Row */}
                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.visible}
                        onChange={(e) => setDraft({ ...draft, visible: e.target.checked })}
                      />
                      <span>
                        {draft.type === 'MACD'
                          ? 'MACD'
                          : draft.type === 'StochRSI' || draft.type === 'Stochastic'
                          ? '%K'
                          : draft.type === 'Aroon'
                          ? 'Aroon Up'
                          : draft.type === 'KST'
                          ? 'KST'
                          : draft.type === 'BollingerBands' || draft.type === 'DonchianChannels' || draft.type === 'KeltnerChannels'
                          ? 'Basis / Median'
                          : draft.type === 'IchimokuCloud'
                          ? 'Conversion Line'
                          : draft.type === 'Supertrend'
                          ? 'Up Trend'
                          : draft.type === 'Volume' || draft.type === 'AwesomeOscillator'
                          ? 'Growing / Up'
                          : draft.type}
                      </span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={
                          draft.type === 'Supertrend'
                            ? draft.upperColor || '#089981'
                            : draft.type === 'Volume'
                            ? draft.histogramUpColor || '#26a69a'
                            : draft.color
                        }
                        defaultColor="#2962ff"
                        title="Change Color"
                        onChange={(col) =>
                          draft.type === 'Supertrend'
                            ? setDraft({ ...draft, upperColor: col })
                            : draft.type === 'Volume'
                            ? setDraft({ ...draft, histogramUpColor: col })
                            : setDraft({ ...draft, color: col })
                        }
                      />
                      {draft.type !== 'Volume' && (
                        <>
                          <select
                            className="tv-ind-line-btn"
                            value={draft.lineWidth ?? 2}
                            onChange={(e) => setDraft({ ...draft, lineWidth: parseInt(e.target.value, 10) })}
                          >
                            <option value={1}>1px</option>
                            <option value={2}>2px</option>
                            <option value={3}>3px</option>
                            <option value={4}>4px</option>
                          </select>
                          <select
                            className="tv-ind-line-btn"
                            value={draft.lineStyle || 'solid'}
                            onChange={(e) => setDraft({ ...draft, lineStyle: e.target.value as any })}
                          >
                            <option value="solid">───</option>
                            <option value="dashed">- - -</option>
                            <option value="dotted">····</option>
                          </select>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Secondary / Signal / Down Plot */}
                  {['MACD', 'StochRSI', 'Stochastic', 'IchimokuCloud', 'KST', 'Aroon'].includes(draft.type) && (
                    <div className="tv-ind-row">
                      <label className="tv-ind-row-left">
                        <input
                          type="checkbox"
                          checked={draft.showSignalLine !== false}
                          onChange={(e) => setDraft({ ...draft, showSignalLine: e.target.checked })}
                        />
                        <span>
                          {draft.type === 'MACD' || draft.type === 'KST'
                            ? 'Signal'
                            : draft.type === 'StochRSI' || draft.type === 'Stochastic'
                            ? '%D'
                            : draft.type === 'Aroon'
                            ? 'Aroon Down'
                            : 'Base Line'}
                        </span>
                      </label>
                      <div className="tv-ind-row-right">
                        <ColorPickerItem
                          color={draft.signalColor}
                          defaultColor="#ff6d00"
                          title="Change Signal Color"
                          onChange={(col) => setDraft({ ...draft, signalColor: col })}
                        />
                      </div>
                    </div>
                  )}

                  {/* MACD Histogram */}
                  {draft.type === 'MACD' && (
                    <>
                      <div className="tv-ind-row">
                        <label className="tv-ind-row-left">
                          <input
                            type="checkbox"
                            checked={draft.showHistogram !== false}
                            onChange={(e) => setDraft({ ...draft, showHistogram: e.target.checked })}
                          />
                          <span>Histogram (Growing / Falling)</span>
                        </label>
                        <div className="tv-ind-row-right">
                          <ColorPickerItem
                            color={draft.histogramUpColor}
                            defaultColor="#26a69a"
                            title="Growing Color"
                            onChange={(col) => setDraft({ ...draft, histogramUpColor: col })}
                          />
                          <ColorPickerItem
                            color={draft.histogramDownColor}
                            defaultColor="#ef5350"
                            title="Falling Color"
                            onChange={(col) => setDraft({ ...draft, histogramDownColor: col })}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Channel / Band / Supertrend / ADX Upper & Lower Colors */}
                  {['BollingerBands', 'DonchianChannels', 'KeltnerChannels', 'Supertrend', 'ADX', 'IchimokuCloud'].includes(
                    draft.type
                  ) && (
                    <>
                      <div className="tv-ind-row">
                        <span className="tv-ind-row-left">
                          {draft.type === 'Supertrend'
                            ? 'Down Trend'
                            : draft.type === 'ADX'
                            ? '+DI / -DI'
                            : draft.type === 'IchimokuCloud'
                            ? 'Leading Span A / B'
                            : 'Upper / Lower Bands'}
                        </span>
                        <div className="tv-ind-row-right">
                          {draft.type !== 'Supertrend' && (
                            <ColorPickerItem
                              color={draft.upperColor}
                              defaultColor="#2962ff"
                              title="Upper / +DI Color"
                              onChange={(col) => setDraft({ ...draft, upperColor: col })}
                            />
                          )}
                          <ColorPickerItem
                            color={draft.lowerColor}
                            defaultColor="#ef5350"
                            title="Lower / Down / -DI Color"
                            onChange={(col) => setDraft({ ...draft, lowerColor: col })}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Volume Falling + MA */}
                  {draft.type === 'Volume' && (
                    <div className="tv-ind-row">
                      <span className="tv-ind-row-left">Falling</span>
                      <div className="tv-ind-row-right">
                        <ColorPickerItem
                          color={draft.histogramDownColor}
                          defaultColor="#ef5350"
                          title="Falling Volume Color"
                          onChange={(col) => setDraft({ ...draft, histogramDownColor: col })}
                        />
                      </div>
                    </div>
                  )}

                  {/* Horizontal Band Levels for Oscillators (StochRSI, Stochastic, CCI, WilliamsR, MFI, CHOP) */}
                  {['StochRSI', 'Stochastic', 'CCI', 'WilliamsR', 'MFI', 'CHOP'].includes(draft.type) && (
                    <>
                      <div className="tv-ind-row">
                        <label className="tv-ind-row-left">
                          <input
                            type="checkbox"
                            checked={draft.showBands !== false}
                            onChange={(e) => setDraft({ ...draft, showBands: e.target.checked })}
                          />
                          <span>Upper / Lower Bands</span>
                        </label>
                        <div className="tv-ind-row-right">
                          <input
                            type="number"
                            className="tv-ind-num-input"
                            style={{ width: 52 }}
                            value={draft.bandUpperValue ?? 80}
                            onChange={(e) => setDraft({ ...draft, bandUpperValue: parseFloat(e.target.value) || 0 })}
                          />
                          <input
                            type="number"
                            className="tv-ind-num-input"
                            style={{ width: 52 }}
                            value={draft.bandLowerValue ?? 20}
                            onChange={(e) => setDraft({ ...draft, bandLowerValue: parseFloat(e.target.value) || 0 })}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Plot Style & Gradient Fill (TradingView-style for all indicators) */}
                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">Plot Style</span>
                    <select
                      className="tv-ind-select"
                      style={{ width: 130 }}
                      value={draft.plotStyle || 'line'}
                      onChange={(e) => setDraft({ ...draft, plotStyle: e.target.value as any })}
                    >
                      <option value="line">Line</option>
                      <option value="area">Area (Gradient)</option>
                      <option value="stepline">Step Line</option>
                    </select>
                  </div>

                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={!!draft.gradientEnabled || draft.plotStyle === 'area'}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            gradientEnabled: e.target.checked,
                            plotStyle: e.target.checked ? 'area' : 'line',
                          })
                        }
                      />
                      <span>Gradient Fill</span>
                    </label>
                    <div className="tv-ind-row-right">
                      <ColorPickerItem
                        color={draft.gradientTopColor || draft.color}
                        defaultColor={draft.color || '#2962ff'}
                        title="Gradient Top Color"
                        onChange={(col) =>
                          setDraft({ ...draft, gradientTopColor: col, gradientEnabled: true, plotStyle: 'area' })
                        }
                      />
                      <ColorPickerItem
                        color={draft.gradientBottomColor || draft.color}
                        defaultColor={draft.color || '#2962ff'}
                        title="Gradient Bottom Color"
                        onChange={(col) =>
                          setDraft({ ...draft, gradientBottomColor: col, gradientEnabled: true, plotStyle: 'area' })
                        }
                      />
                      <input
                        type="range"
                        min={5}
                        max={80}
                        value={Math.round((draft.gradientOpacity ?? 0.35) * 100)}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            gradientOpacity: parseInt(e.target.value, 10) / 100,
                            gradientEnabled: true,
                          })
                        }
                        title="Gradient Opacity"
                        style={{ width: 64 }}
                      />
                    </div>
                  </div>

                  {/* OUTPUT VALUES (all indicators) */}
                  <div className="tv-ind-section-label">OUTPUT VALUES</div>

                  <div className="tv-ind-row">
                    <span className="tv-ind-row-left">Precision</span>
                    <select
                      className="tv-ind-select"
                      style={{ width: 110 }}
                      value={draft.precision || 'default'}
                      onChange={(e) => setDraft({ ...draft, precision: e.target.value })}
                    >
                      <option value="default">Default</option>
                      <option value="0">0</option>
                      <option value="1">1</option>
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5">5</option>
                      <option value="6">6</option>
                      <option value="8">8</option>
                    </select>
                  </div>

                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showLabelsOnPriceScale !== false && draft.showPriceScaleLabel !== false}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            showLabelsOnPriceScale: e.target.checked,
                            showPriceScaleLabel: e.target.checked,
                          })
                        }
                      />
                      <span>Labels on price scale</span>
                    </label>
                  </div>

                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showValuesInStatusLine !== false}
                        onChange={(e) => setDraft({ ...draft, showValuesInStatusLine: e.target.checked })}
                      />
                      <span>Values in status line</span>
                    </label>
                  </div>

                  {/* INPUT VALUES */}
                  <div className="tv-ind-section-label">INPUT VALUES</div>

                  <div className="tv-ind-row">
                    <label className="tv-ind-row-left">
                      <input
                        type="checkbox"
                        checked={draft.showInputsInStatusLine !== false}
                        onChange={(e) => setDraft({ ...draft, showInputsInStatusLine: e.target.checked })}
                      />
                      <span>Inputs in status line</span>
                    </label>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'visibility' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ fontSize: 12, color: '#787b86', marginBottom: 4 }}>
                Show indicator on specific chart resolutions:
              </div>
              {(
                [
                  ['seconds', 'Seconds'],
                  ['minutes', 'Minutes'],
                  ['hours', 'Hours'],
                  ['days', 'Days'],
                  ['weeks', 'Weeks'],
                  ['months', 'Months'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="tv-ind-row">
                  <label className="tv-ind-row-left">
                    <input
                      type="checkbox"
                      checked={draft.visibilityTimeframes?.[key] !== false}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          visibilityTimeframes: {
                            ...(draft.visibilityTimeframes || {}),
                            [key]: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>{label}</span>
                  </label>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="tv-ind-footer">
          <div style={{ position: 'relative' }}>
            <button
              className="tv-ind-footer-btn cancel"
              style={{ display: 'flex', alignItems: 'center', gap: 4 }}
              onClick={() => setShowDefaultsMenu(!showDefaultsMenu)}
            >
              <span>Defaults</span>
              <ChevronDown size={14} />
            </button>
            {showDefaultsMenu && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '100%',
                  left: 0,
                  marginBottom: 6,
                  background: '#1e222d',
                  border: '1px solid #363c4e',
                  borderRadius: 4,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                  minWidth: 150,
                  zIndex: 20,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{ padding: '8px 12px', fontSize: 12, cursor: 'pointer', color: '#d1d4dc' }}
                  onClick={handleResetDefaults}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#2a2e39')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  Reset to default
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="tv-ind-footer-btn cancel" onClick={onClose}>
              Cancel
            </button>
            <button className="tv-ind-footer-btn ok" onClick={handleApply}>
              Ok
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
