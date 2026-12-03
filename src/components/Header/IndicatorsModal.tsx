import React, { useState, useRef } from 'react';
import { X, Search, Check, Activity, TrendingUp, BarChart3, Upload, Code2, Trash2 } from 'lucide-react';
import { DEFAULT_MULTI_MA_LINES, IndicatorConfig, IndicatorType } from '../../types';

interface IndicatorsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeIndicators: IndicatorConfig[];
  onToggleIndicator: (indicator: IndicatorConfig) => void;
}

const AVAILABLE_INDICATORS: Omit<IndicatorConfig, 'id'>[] = [
  // Overlays
  {
    name: '5 SMA & 5 EMA (10 Moving Averages)',
    type: 'MultiMA',
    visible: true,
    color: '#2962ff',
    pane: 'main',
    maLines: DEFAULT_MULTI_MA_LINES.map((l) => ({ ...l })),
  },
  {
    name: 'Moving Average (SMA 20)',
    type: 'SMA',
    visible: true,
    color: '#2962ff',
    period: 20,
    pane: 'main',
  },
  {
    name: 'Moving Average (SMA 50)',
    type: 'SMA',
    visible: true,
    color: '#ff9800',
    period: 50,
    pane: 'main',
  },
  {
    name: 'Moving Average (SMA 200)',
    type: 'SMA',
    visible: true,
    color: '#e91e63',
    period: 200,
    pane: 'main',
  },
  {
    name: 'Exponential Moving Average (EMA 9)',
    type: 'EMA',
    visible: true,
    color: '#00bcd4',
    period: 9,
    pane: 'main',
  },
  {
    name: 'Exponential Moving Average (EMA 21)',
    type: 'EMA',
    visible: true,
    color: '#f06292',
    period: 21,
    pane: 'main',
  },
  {
    name: 'Weighted Moving Average (WMA 20)',
    type: 'WMA',
    visible: true,
    color: '#26a69a',
    period: 20,
    pane: 'main',
  },
  {
    name: 'Double EMA (DEMA 9)',
    type: 'DEMA',
    visible: true,
    color: '#2962ff',
    period: 9,
    source: 'close',
    pane: 'main',
  },
  {
    name: 'Triple EMA (TEMA 9)',
    type: 'TEMA',
    visible: true,
    color: '#ab47bc',
    period: 9,
    source: 'close',
    pane: 'main',
  },
  {
    name: 'Hull Moving Average (HMA 9)',
    type: 'HMA',
    visible: true,
    color: '#00e676',
    period: 9,
    source: 'close',
    pane: 'main',
  },
  {
    name: 'Linear Regression Curve (LSMA 25)',
    type: 'LSMA',
    visible: true,
    color: '#ff9800',
    period: 25,
    source: 'close',
    pane: 'main',
  },
  {
    name: 'Volume Weighted Average Price (VWAP)',
    type: 'VWAP',
    visible: true,
    color: '#ffeb3b',
    pane: 'main',
  },
  {
    name: 'Bollinger Bands (20, 2)',
    type: 'BollingerBands',
    visible: true,
    color: '#ab47bc',
    period: 20,
    stdDev: 2,
    pane: 'main',
  },
  {
    name: 'Supertrend (10, 3)',
    type: 'Supertrend',
    visible: true,
    color: '#00e676',
    period: 10,
    multiplier: 3,
    pane: 'main',
  },
  {
    name: 'Donchian Channels (20)',
    type: 'DonchianChannels',
    visible: true,
    color: '#00bcd4',
    period: 20,
    pane: 'main',
  },
  {
    name: 'Keltner Channels (20, 2)',
    type: 'KeltnerChannels',
    visible: true,
    color: '#ffa726',
    period: 20,
    multiplier: 2,
    pane: 'main',
  },
  {
    name: 'Parabolic SAR (0.02, 0.2)',
    type: 'ParabolicSAR',
    visible: true,
    color: '#2962ff',
    sarStart: 0.02,
    sarIncrement: 0.02,
    sarMax: 0.2,
    pane: 'main',
  },
  {
    name: 'Ichimoku Cloud (9, 26, 52, 26)',
    type: 'IchimokuCloud',
    visible: true,
    color: '#2962ff',
    upperColor: '#26a69a',
    lowerColor: '#ef5350',
    signalColor: '#b71c1c',
    tenkanPeriod: 9,
    kijunPeriod: 26,
    senkouBPeriod: 52,
    displacement: 26,
    pane: 'main',
  },
  {
    name: 'Pivot Points Standard (Traditional)',
    type: 'PivotPoints',
    visible: true,
    color: '#ff9800',
    upperColor: '#26a69a',
    lowerColor: '#ef5350',
    period: 24,
    pane: 'main',
  },
  {
    name: 'Zig Zag (5%, 10)',
    type: 'ZigZag',
    visible: true,
    color: '#2962ff',
    multiplier: 5,
    period: 10,
    pane: 'main',
  },

  // Oscillators (Lower Sub-Panes)
  {
    name: 'Relative Strength Index (RSI 14)',
    type: 'RSI',
    visible: true,
    color: '#7e57c2',
    period: 14,
    pane: 'sub',
    rsiSource: 'close',
    showRsiLine: true,
    rsiLineWidth: 2,
    rsiLineStyle: 'solid',
    showRsiMa: true,
    rsiMaColor: '#ffeb3b',
    rsiMaType: 'SMA',
    rsiMaLength: 14,
    rsiMaLineWidth: 1,
    rsiMaLineStyle: 'solid',
    showUpperBand: true,
    upperBandValue: 70,
    upperBandColor: '#787b86',
    upperBandLineStyle: 'dashed',
    showMiddleBand: true,
    middleBandValue: 50,
    middleBandColor: '#787b86',
    middleBandLineStyle: 'dashed',
    showLowerBand: true,
    lowerBandValue: 30,
    lowerBandColor: '#787b86',
    lowerBandLineStyle: 'dashed',
    showBackgroundFill: true,
    backgroundFillColor: '#7e57c2',
    showOverboughtFill: true,
    overboughtFillColor: '#26a69a',
    showOversoldFill: true,
    oversoldFillColor: '#ef5350',
    precision: 'default',
    showLabelsOnPriceScale: true,
    showValuesInStatusLine: true,
    showInputsInStatusLine: true,
  },
  {
    name: 'MACD (12, 26, 9)',
    type: 'MACD',
    visible: true,
    color: '#2962ff',
    signalColor: '#ff6d00',
    histogramUpColor: '#26a69a',
    histogramDownColor: '#ef5350',
    periodFast: 12,
    periodSlow: 26,
    signalPeriod: 9,
    source: 'close',
    pane: 'sub',
  },
  {
    name: 'Stochastic (14, 1, 3)',
    type: 'Stochastic',
    visible: true,
    color: '#2962ff',
    signalColor: '#ff6d00',
    period: 14,
    kPeriod: 1,
    dPeriod: 3,
    bandUpperValue: 80,
    bandLowerValue: 20,
    pane: 'sub',
  },
  {
    name: 'Stochastic RSI (14, 14, 3, 3)',
    type: 'StochRSI',
    visible: true,
    color: '#2962ff',
    signalColor: '#ff6d00',
    period: 14,
    stochLength: 14,
    kPeriod: 3,
    dPeriod: 3,
    source: 'close',
    bandUpperValue: 80,
    bandLowerValue: 20,
    pane: 'sub',
  },
  {
    name: 'Commodity Channel Index (CCI 20)',
    type: 'CCI',
    visible: true,
    color: '#2962ff',
    period: 20,
    source: 'hlc3',
    bandUpperValue: 100,
    bandMiddleValue: 0,
    bandLowerValue: -100,
    pane: 'sub',
  },
  {
    name: 'Williams %R (14)',
    type: 'WilliamsR',
    visible: true,
    color: '#7e57c2',
    period: 14,
    bandUpperValue: -20,
    bandMiddleValue: -50,
    bandLowerValue: -80,
    pane: 'sub',
  },
  {
    name: 'Average True Range (ATR 14)',
    type: 'ATR',
    visible: true,
    color: '#b71c1c',
    period: 14,
    smoothingType: 'RMA',
    pane: 'sub',
  },
  {
    name: 'Money Flow Index (MFI 14)',
    type: 'MFI',
    visible: true,
    color: '#7e57c2',
    period: 14,
    bandUpperValue: 80,
    bandLowerValue: 20,
    pane: 'sub',
  },
  {
    name: 'Average Directional Index (ADX 14)',
    type: 'ADX',
    visible: true,
    color: '#f23645',
    upperColor: '#2962ff',
    lowerColor: '#ff9800',
    period: 14,
    signalPeriod: 14,
    pane: 'sub',
  },
  {
    name: 'Chaikin Money Flow (CMF 20)',
    type: 'CMF',
    visible: true,
    color: '#43a047',
    period: 20,
    showZeroLine: true,
    pane: 'sub',
  },
  {
    name: 'Rate of Change (ROC 9)',
    type: 'ROC',
    visible: true,
    color: '#2962ff',
    period: 9,
    source: 'close',
    showZeroLine: true,
    pane: 'sub',
  },
  {
    name: 'Momentum (MOM 10)',
    type: 'Momentum',
    visible: true,
    color: '#2962ff',
    period: 10,
    source: 'close',
    showZeroLine: true,
    pane: 'sub',
  },
  {
    name: 'Awesome Oscillator (AO)',
    type: 'AwesomeOscillator',
    visible: true,
    color: '#26a69a',
    histogramUpColor: '#26a69a',
    histogramDownColor: '#ef5350',
    showZeroLine: true,
    pane: 'sub',
  },
  {
    name: 'TRIX (18)',
    type: 'TRIX',
    visible: true,
    color: '#b71c1c',
    period: 18,
    showZeroLine: true,
    pane: 'sub',
  },
  {
    name: 'Know Sure Thing (KST)',
    type: 'KST',
    visible: true,
    color: '#43a047',
    signalColor: '#f23645',
    showZeroLine: true,
    pane: 'sub',
  },
  {
    name: 'Volume Oscillator (5, 10)',
    type: 'VolumeOscillator',
    visible: true,
    color: '#2962ff',
    periodFast: 5,
    periodSlow: 10,
    showZeroLine: true,
    pane: 'sub',
  },
  {
    name: 'Choppiness Index (CHOP 14)',
    type: 'CHOP',
    visible: true,
    color: '#2962ff',
    period: 14,
    bandUpperValue: 61.8,
    bandLowerValue: 38.2,
    pane: 'sub',
  },
  {
    name: 'Aroon (14)',
    type: 'Aroon',
    visible: true,
    color: '#ff6d00',
    signalColor: '#2962ff',
    period: 14,
    pane: 'sub',
  },
  {
    name: 'On-Balance Volume (OBV)',
    type: 'OBV',
    visible: true,
    color: '#42a5f5',
    pane: 'sub',
  },
  {
    name: 'Volume (Integrated)',
    type: 'Volume',
    visible: true,
    color: '#26a69a',
    pane: 'main',
  },
];

const IMPORTED_STORAGE_KEY = 'tv_imported_indicators_v1';

function loadImportedIndicators(): Omit<IndicatorConfig, 'id'>[] {
  try {
    const raw = localStorage.getItem(IMPORTED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveImportedIndicators(list: Omit<IndicatorConfig, 'id'>[]) {
  try {
    localStorage.setItem(IMPORTED_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

function parseImportedIndicatorScript(rawInput: string): Omit<IndicatorConfig, 'id'> | null {
  const text = rawInput.trim();
  if (!text) return null;

  // 1. Try JSON format
  if (text.startsWith('{')) {
    try {
      const obj = JSON.parse(text);
      if (obj && obj.type) {
        return {
          name: obj.name || `Imported ${obj.type}`,
          type: obj.type as IndicatorType,
          visible: true,
          color: obj.color || '#2962ff',
          period: typeof obj.period === 'number' ? obj.period : 20,
          periodFast: obj.periodFast,
          periodSlow: obj.periodSlow,
          signalPeriod: obj.signalPeriod,
          stdDev: obj.stdDev,
          multiplier: obj.multiplier,
          source: obj.source || 'close',
          pane: obj.pane === 'sub' ? 'sub' : 'main',
        };
      }
    } catch {
      return null;
    }
  }

  // 2. Parse Pine Script indicator(...)
  const titleMatch = text.match(/indicator\s*\(\s*["']([^"']+)["']/i) || text.match(/study\s*\(\s*["']([^"']+)["']/i);
  const overlayMatch = text.match(/overlay\s*=\s*(true|false)/i);
  const lenMatch =
    text.match(/input(?:\.int)?\s*\(\s*(\d+)/i) ||
    text.match(/(?:length|len|period)\s*=\s*(\d+)/i) ||
    text.match(/ta\.[a-z]+\s*\([^,]+,\s*(\d+)/i);
  const colorMatch = text.match(/#(#[0-9a-fA-F]{6}|[0-9a-fA-F]{6})/);

  const lower = text.toLowerCase();
  let detectedType: IndicatorType = 'EMA';
  let defaultPane: 'main' | 'sub' = 'main';

  if (lower.includes('ta.rsi') || lower.includes('rsi(')) { detectedType = 'RSI'; defaultPane = 'sub'; }
  else if (lower.includes('ta.macd') || lower.includes('macd(')) { detectedType = 'MACD'; defaultPane = 'sub'; }
  else if (lower.includes('ta.stoch') || lower.includes('stoch(')) { detectedType = 'Stochastic'; defaultPane = 'sub'; }
  else if (lower.includes('ta.cci') || lower.includes('cci(')) { detectedType = 'CCI'; defaultPane = 'sub'; }
  else if (lower.includes('ta.atr') || lower.includes('atr(')) { detectedType = 'ATR'; defaultPane = 'sub'; }
  else if (lower.includes('ta.mfi') || lower.includes('mfi(')) { detectedType = 'MFI'; defaultPane = 'sub'; }
  else if (lower.includes('ta.obv') || lower.includes('obv')) { detectedType = 'OBV'; defaultPane = 'sub'; }
  else if (lower.includes('ta.adx') || lower.includes('dmi(')) { detectedType = 'ADX'; defaultPane = 'sub'; }
  else if (lower.includes('ta.cmf') || lower.includes('cmf(')) { detectedType = 'CMF'; defaultPane = 'sub'; }
  else if (lower.includes('ta.roc') || lower.includes('roc(')) { detectedType = 'ROC'; defaultPane = 'sub'; }
  else if (lower.includes('ta.mom') || lower.includes('mom(')) { detectedType = 'Momentum'; defaultPane = 'sub'; }
  else if (lower.includes('ta.aroon')) { detectedType = 'Aroon'; defaultPane = 'sub'; }
  else if (lower.includes('ta.bb') || lower.includes('bollinger')) { detectedType = 'BollingerBands'; defaultPane = 'main'; }
  else if (lower.includes('ta.supertrend') || lower.includes('supertrend')) { detectedType = 'Supertrend'; defaultPane = 'main'; }
  else if (lower.includes('ta.vwap') || lower.includes('vwap')) { detectedType = 'VWAP'; defaultPane = 'main'; }
  else if (lower.includes('ta.hma') || lower.includes('hma(')) { detectedType = 'HMA'; defaultPane = 'main'; }
  else if (lower.includes('ta.dema') || lower.includes('dema(')) { detectedType = 'DEMA'; defaultPane = 'main'; }
  else if (lower.includes('ta.tema') || lower.includes('tema(')) { detectedType = 'TEMA'; defaultPane = 'main'; }
  else if (lower.includes('ta.wma') || lower.includes('wma(')) { detectedType = 'WMA'; defaultPane = 'main'; }
  else if (lower.includes('ta.sma') || lower.includes('sma(')) { detectedType = 'SMA'; defaultPane = 'main'; }
  else if (lower.includes('ta.ema') || lower.includes('ema(')) { detectedType = 'EMA'; defaultPane = 'main'; }

  const pane: 'main' | 'sub' = overlayMatch
    ? overlayMatch[1].toLowerCase() === 'true'
      ? 'main'
      : 'sub'
    : defaultPane;

  const period = lenMatch ? Math.max(1, parseInt(lenMatch[1], 10)) : 20;
  const color = colorMatch ? (colorMatch[0].startsWith('#') ? colorMatch[0] : `#${colorMatch[0]}`) : '#00e676';
  const name = titleMatch ? titleMatch[1] : `Imported ${detectedType} (${period})`;

  return {
    name,
    type: detectedType,
    visible: true,
    color,
    period,
    source: 'close',
    pane,
  };
}

export const IndicatorsModal: React.FC<IndicatorsModalProps> = ({
  isOpen,
  onClose,
  activeIndicators,
  onToggleIndicator,
}) => {
  const [search, setSearch] = useState('');
  const [filterPane, setFilterPane] = useState<'all' | 'main' | 'sub' | 'import'>('all');
  const [importedList, setImportedList] = useState<Omit<IndicatorConfig, 'id'>[]>(() => loadImportedIndicators());
  const [importCode, setImportCode] = useState(
    '//@version=5\nindicator("Custom EMA 55", overlay=true)\nlen = input.int(55, "Length")\nplot(ta.ema(close, len), color=#00e676)'
  );
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const allCombined = [...importedList, ...AVAILABLE_INDICATORS];
  const mainCount = allCombined.filter((i) => i.pane === 'main').length;
  const subCount = allCombined.filter((i) => i.pane === 'sub').length;

  const filtered = allCombined.filter((ind) => {
    const matchesPane = filterPane === 'all' || ind.pane === filterPane;
    const matchesSearch = ind.name.toLowerCase().includes(search.toLowerCase());
    return matchesPane && matchesSearch;
  });

  const handleImportSubmit = (rawText?: string) => {
    const parsed = parseImportedIndicatorScript(rawText ?? importCode);
    if (!parsed) {
      setImportError('Could not parse script. Provide Pine Script (e.g. indicator("My EMA", overlay=true)) or valid JSON.');
      return;
    }
    setImportError('');
    const nextList = [parsed, ...importedList.filter((i) => i.name !== parsed.name)];
    setImportedList(nextList);
    saveImportedIndicators(nextList);
    onToggleIndicator({
      ...parsed,
      id: `imported-${parsed.type}-${Date.now()}`,
    });
    setFilterPane('all');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      setImportCode(content);
      handleImportSubmit(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRemoveImported = (name: string) => {
    const nextList = importedList.filter((i) => i.name !== name);
    setImportedList(nextList);
    saveImportedIndicators(nextList);
  };

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div className="tv-modal" onClick={(e) => e.stopPropagation()} style={{ width: 620 }}>
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Activity size={18} color="var(--tv-accent)" />
            Indicators, Metrics & Strategies ({AVAILABLE_INDICATORS.length})
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="tv-modal-search">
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
              placeholder="Search SMA, EMA, RSI, MACD, Bollinger Bands, Supertrend..."
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: 6, padding: '8px 18px', borderBottom: '1px solid var(--tv-border)', flexWrap: 'wrap' }}>
          <button
            className={`tv-btn ${filterPane === 'all' ? 'active' : ''}`}
            onClick={() => setFilterPane('all')}
          >
            All Indicators ({allCombined.length})
          </button>
          <button
            className={`tv-btn ${filterPane === 'main' ? 'active' : ''}`}
            onClick={() => setFilterPane('main')}
          >
            Price Overlays ({mainCount})
          </button>
          <button
            className={`tv-btn ${filterPane === 'sub' ? 'active' : ''}`}
            onClick={() => setFilterPane('sub')}
          >
            Oscillators & Panes ({subCount})
          </button>
          <button
            className={`tv-btn ${filterPane === 'import' ? 'active' : ''}`}
            onClick={() => setFilterPane('import')}
            style={{
              marginLeft: 'auto',
              borderColor: filterPane === 'import' ? 'var(--tv-accent)' : undefined,
              color: filterPane === 'import' ? 'var(--tv-accent)' : undefined,
            }}
          >
            <Upload size={13} />
            <span>Import Indicator</span>
          </button>
        </div>

        {filterPane === 'import' ? (
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--tv-text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Code2 size={15} color="var(--tv-accent)" />
                <span>Import Pine Script or JSON Indicator</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pine,.txt,.json"
                style={{ display: 'none' }}
                onChange={handleFileUpload}
              />
              <button className="tv-btn" onClick={() => fileInputRef.current?.click()} style={{ fontSize: 11 }}>
                <Upload size={13} />
                <span>Upload File (.pine / .json)</span>
              </button>
            </div>

            <textarea
              className="tv-input"
              rows={6}
              value={importCode}
              onChange={(e) => setImportCode(e.target.value)}
              placeholder='Paste Pine Script (e.g. //@version=5 indicator("Custom EMA", overlay=true) ta.ema(close, 55)) or JSON...'
              style={{
                width: '100%',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 11.5,
                padding: 10,
                resize: 'vertical',
                minHeight: 110,
              }}
            />

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                className="tv-btn"
                style={{ fontSize: 11 }}
                onClick={() =>
                  setImportCode(
                    '//@version=5\nindicator("Custom EMA 55", overlay=true)\nlen = input.int(55, "Length")\nplot(ta.ema(close, len), color=#00e676)'
                  )
                }
              >
                Sample: Pine EMA 55
              </button>
              <button
                className="tv-btn"
                style={{ fontSize: 11 }}
                onClick={() =>
                  setImportCode(
                    '//@version=5\nindicator("Fast RSI 9", overlay=false)\nlen = input.int(9, "Length")\nplot(ta.rsi(close, len), color=#ab47bc)'
                  )
                }
              >
                Sample: Pine RSI 9
              </button>
              <button
                className="tv-btn"
                style={{ fontSize: 11 }}
                onClick={() =>
                  setImportCode(
                    JSON.stringify({ name: 'Hull MA 21 (Imported)', type: 'HMA', period: 21, color: '#ffb703', pane: 'main' }, null, 2)
                  )
                }
              >
                Sample: JSON HMA 21
              </button>
            </div>

            {importError && (
              <div style={{ fontSize: 11.5, color: '#f23645', fontWeight: 500 }}>{importError}</div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                className="tv-btn tv-btn-primary"
                onClick={() => handleImportSubmit()}
                style={{ padding: '6px 16px', fontWeight: 600 }}
              >
                Import & Add to Chart
              </button>
            </div>

            {importedList.length > 0 && (
              <div style={{ borderTop: '1px solid var(--tv-border)', paddingTop: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--tv-text-secondary)', marginBottom: 6 }}>
                  IMPORTED SCRIPTS ({importedList.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 120, overflowY: 'auto' }}>
                  {importedList.map((imp) => (
                    <div
                      key={imp.name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '4px 8px',
                        borderRadius: 4,
                        backgroundColor: 'var(--tv-bg-tertiary)',
                        fontSize: 12,
                      }}
                    >
                      <span>{imp.name} ({imp.type})</span>
                      <button
                        className="tv-btn tv-btn-icon"
                        onClick={() => handleRemoveImported(imp.name)}
                        title="Remove imported script"
                      >
                        <Trash2 size={13} color="#f23645" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
        <div className="tv-modal-list" style={{ maxHeight: 380 }}>
          {filtered.map((item) => {
            const isInstalled = activeIndicators.some(
              (a) => a.type === item.type && a.period === item.period
            );

            return (
              <div
                key={`${item.type}-${item.period ?? item.name}`}
                className="tv-modal-item"
                onClick={() => {
                  onToggleIndicator({
                    ...item,
                    id: `${item.type}-${item.period ?? 'default'}`,
                  });
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 6,
                      backgroundColor: 'var(--tv-bg-tertiary)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: item.color,
                      border: '1px solid var(--tv-border)',
                    }}
                  >
                    {item.pane === 'sub' ? <BarChart3 size={16} /> : <TrendingUp size={16} />}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{item.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>
                      {item.pane === 'main' ? 'Overlay on Price Chart' : 'Lower Separate Oscillator Pane'}
                    </div>
                  </div>
                </div>

                <div>
                  <button
                    className={`tv-btn ${isInstalled ? 'active' : ''}`}
                    style={{
                      backgroundColor: isInstalled ? 'var(--tv-blue-subtle)' : 'var(--tv-bg-tertiary)',
                      color: isInstalled ? 'var(--tv-accent)' : 'var(--tv-text-primary)',
                      padding: '4px 10px',
                      fontSize: 12,
                    }}
                  >
                    {isInstalled ? (
                      <>
                        <Check size={14} /> Active
                      </>
                    ) : (
                      '+ Add'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        )}
      </div>
    </div>
  );
};
