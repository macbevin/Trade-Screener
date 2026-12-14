export type MarketCategory =
  | 'all'
  | 'crypto'
  | 'perps'
  | 'stocks'
  | 'forex'
  | 'indices'
  | 'futures'
  | 'bonds'
  | 'economy';

export interface MarketSymbol {
  symbol: string;
  name: string;
  category: MarketCategory;
  altCategories?: MarketCategory[];
  exchange: string;
  price: number;
  change24h: number;
  change24hAmount: number;
  high24h: number;
  low24h: number;
  volume24h: string;
  digits: number;
  baseAsset: string;
  quoteAsset: string;
  marketCap?: string;
  peRatio?: number;
  high52w?: number;
  low52w?: number;
  sector?: string;
  marketStatus?: 'open' | 'closed' | 'crypto_live';
}

export type Timeframe =
  | '1s'
  | '1m'
  | '3m'
  | '5m'
  | '15m'
  | '30m'
  | '1h'
  | '2h'
  | '4h'
  | '1D'
  | '1W'
  | '1M';

export type ChartType =
  | 'candlestick'
  | 'heikinAshi'
  | 'hollowCandles'
  | 'line'
  | 'area'
  | 'bar'
  | 'baseline'
  | 'columns';

export type DrawingCategory =
  | 'cursor'
  | 'lines'
  | 'fib'
  | 'shapes'
  | 'text'
  | 'prediction'
  | 'patterns'
  | 'measure';

export type DrawingTool =
  // Cursor
  | 'cursor'
  | 'crosshair'
  | 'dot'
  | 'arrow'
  | 'eraser'
  // Lines
  | 'trendline'
  | 'ray'
  | 'info_line'
  | 'extended_line'
  | 'trend_angle'
  | 'horizontal'
  | 'horizontal_ray'
  | 'vertical'
  | 'cross_line'
  | 'parallel_channel'
  // Fib & Gann
  | 'fibonacci'
  | 'fib_extension'
  | 'fib_channel'
  | 'fib_timezone'
  | 'gann_box'
  | 'pitchfork'
  // Shapes
  | 'brush'
  | 'highlighter'
  | 'rectangle'
  | 'circle'
  | 'triangle'
  | 'path'
  | 'curve'
  // Text & Annotations
  | 'text'
  | 'callout'
  | 'price_label'
  | 'arrow_marker'
  | 'sticky_note'
  // Predictions & Risk
  | 'long_position'
  | 'short_position'
  | 'forecast'
  | 'date_range'
  | 'price_range'
  | 'date_price_range'
  | 'measure'
  | 'fixed_range_volume_profile'
  | 'anchored_vwap'
  // Patterns
  | 'head_and_shoulders'
  | 'double_top'
  | 'xabcd_pattern'
  | 'abcd_pattern'
  | 'elliott_impulse'
  | 'elliott_correction';

export interface Point {
  x: number;
  y: number;
  logical?: number;
  time?: number;
  price?: number;
}

export interface VolumeProfileOptions {
  // Inputs
  rowsLayout: 'Number of Rows' | 'Ticks per Row';
  rowSize: number; // 10 - 200 (default 24)
  volumeType: 'Up/Down' | 'Total' | 'Delta';
  valueAreaVolume: number; // 1 - 100 (default 70%)
  extendRight: boolean;

  // Style
  showVolumeProfile: boolean;
  values: boolean;
  valuesColor: string;
  widthPct: number; // 10 - 100 (default 30)
  placement: 'Left' | 'Right';

  upVolumeColor: string;
  upVolumeOpacity: number; // 0.1 - 1
  downVolumeColor: string;
  downVolumeOpacity: number; // 0.1 - 1

  valueAreaUpColor: string;
  valueAreaUpOpacity: number;
  valueAreaDownColor: string;
  valueAreaDownOpacity: number;

  showPOC: boolean;
  pocColor: string;
  pocLineWidth: number;
  pocLineStyle: 'solid' | 'dashed' | 'dotted';
  extendPocRight: boolean;

  showDevelopingPOC: boolean;
  developingPocColor: string;
  developingPocWidth: number;

  showVA: boolean;
  vahColor: string;
  valColor: string;
  vaLineWidth: number;
  vaLineStyle: 'solid' | 'dashed' | 'dotted';
  extendVaRight: boolean;

  showDevelopingVA: boolean;
  developingVaColor: string;

  showHistogramBox: boolean;
  histogramBoxColor: string;
  showLabels: boolean;
}

export const DEFAULT_FRVP_OPTIONS: VolumeProfileOptions = {
  rowsLayout: 'Number of Rows',
  rowSize: 24,
  volumeType: 'Up/Down',
  valueAreaVolume: 70,
  extendRight: false,

  showVolumeProfile: true,
  values: false,
  valuesColor: '#d1d4dc',
  widthPct: 30,
  placement: 'Left',

  upVolumeColor: '#2962ff',
  upVolumeOpacity: 0.35,
  downVolumeColor: '#ffb703',
  downVolumeOpacity: 0.35,

  valueAreaUpColor: '#2962ff',
  valueAreaUpOpacity: 0.78,
  valueAreaDownColor: '#ffb703',
  valueAreaDownOpacity: 0.78,

  showPOC: true,
  pocColor: '#f23645',
  pocLineWidth: 2,
  pocLineStyle: 'solid',
  extendPocRight: false,

  showDevelopingPOC: false,
  developingPocColor: '#ff9800',
  developingPocWidth: 1.5,

  showVA: true,
  vahColor: '#2962ff',
  valColor: '#2962ff',
  vaLineWidth: 1,
  vaLineStyle: 'dashed',
  extendVaRight: false,

  showDevelopingVA: false,
  developingVaColor: '#00bcd4',

  showHistogramBox: true,
  histogramBoxColor: '#2962ff',
  showLabels: true,
};

export interface DrawingElement {
  id: string;
  tool: DrawingTool;
  points: Point[];
  color: string;
  lineWidth: number;
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  fillOpacity?: number;
  text?: string;
  extraData?: Record<string, any>;
  locked?: boolean;
  paneId?: string;
}

export interface ToolPreferences {
  color: string;
  lineWidth: number;
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  fillOpacity?: number;
}

export type ToolSettingsMap = Record<string, ToolPreferences>;

export const FILL_OPACITY_DEFAULTS: Partial<Record<DrawingTool, number>> = {
  long_position: 0.20,
  short_position: 0.20,
  price_range: 0.20,
  date_price_range: 0.20,
  date_range: 0.15,
  measure: 0.15,
  rectangle: 0.15,
  circle: 0.15,
  parallel_channel: 0.14,
  triangle: 0.16,
  curve: 0.15,
  path: 0,
  pitchfork: 0.08,
  fib_channel: 0.12,
  gann_box: 0.06,
  double_top: 0.12,
};

export function isFillOpacityTool(tool: DrawingTool): boolean {
  return tool in FILL_OPACITY_DEFAULTS;
}

export function getDefaultFillOpacity(tool: DrawingTool): number {
  return FILL_OPACITY_DEFAULTS[tool] ?? 0.15;
}

export interface Candle {
  time: number; // Unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type IndicatorType =
  // Overlays
  | 'SMA'
  | 'EMA'
  | 'WMA'
  | 'DEMA'
  | 'TEMA'
  | 'HMA'
  | 'LSMA'
  | 'MultiMA'
  | 'VWAP'
  | 'BollingerBands'
  | 'ParabolicSAR'
  | 'Supertrend'
  | 'IchimokuCloud'
  | 'DonchianChannels'
  | 'KeltnerChannels'
  | 'ZigZag'
  | 'VolumeProfile'
  | 'PivotPoints'
  // Oscillators
  | 'RSI'
  | 'MACD'
  | 'Stochastic'
  | 'StochRSI'
  | 'CCI'
  | 'WilliamsR'
  | 'ROC'
  | 'Momentum'
  | 'AwesomeOscillator'
  | 'TRIX'
  | 'KST'
  | 'VolumeOscillator'
  | 'CHOP'
  | 'Aroon'
  | 'ATR'
  | 'MFI'
  | 'OBV'
  | 'ADX'
  | 'CMF'
  | 'Volume';

export interface MultiMaLineConfig {
  id: string;
  kind: 'SMA' | 'EMA';
  enabled: boolean;
  period: number;
  source?: 'close' | 'open' | 'high' | 'low' | 'hl2' | 'hlc3' | 'ohlc4';
  offset?: number;
  color: string;
  lineWidth: number;
  lineStyle: 'solid' | 'dashed' | 'dotted';
}

export const DEFAULT_MULTI_MA_LINES: MultiMaLineConfig[] = [
  { id: 'sma1', kind: 'SMA', enabled: true, period: 10, source: 'close', offset: 0, color: '#2962ff', lineWidth: 2, lineStyle: 'solid' },
  { id: 'sma2', kind: 'SMA', enabled: true, period: 20, source: 'close', offset: 0, color: '#ff9800', lineWidth: 2, lineStyle: 'solid' },
  { id: 'sma3', kind: 'SMA', enabled: true, period: 50, source: 'close', offset: 0, color: '#e91e63', lineWidth: 2, lineStyle: 'solid' },
  { id: 'sma4', kind: 'SMA', enabled: true, period: 100, source: 'close', offset: 0, color: '#ab47bc', lineWidth: 2, lineStyle: 'solid' },
  { id: 'sma5', kind: 'SMA', enabled: true, period: 200, source: 'close', offset: 0, color: '#ef5350', lineWidth: 2, lineStyle: 'solid' },
  { id: 'ema1', kind: 'EMA', enabled: true, period: 9, source: 'close', offset: 0, color: '#00bcd4', lineWidth: 2, lineStyle: 'dashed' },
  { id: 'ema2', kind: 'EMA', enabled: true, period: 21, source: 'close', offset: 0, color: '#00e676', lineWidth: 2, lineStyle: 'dashed' },
  { id: 'ema3', kind: 'EMA', enabled: true, period: 50, source: 'close', offset: 0, color: '#ffeb3b', lineWidth: 2, lineStyle: 'dashed' },
  { id: 'ema4', kind: 'EMA', enabled: true, period: 100, source: 'close', offset: 0, color: '#ff6d00', lineWidth: 2, lineStyle: 'dashed' },
  { id: 'ema5', kind: 'EMA', enabled: true, period: 200, source: 'close', offset: 0, color: '#f06292', lineWidth: 2, lineStyle: 'dashed' },
];

export interface IndicatorConfig {
  id: string;
  name: string;
  type: IndicatorType;
  visible: boolean;
  color: string;
  period?: number;
  periodFast?: number;
  periodSlow?: number;
  signalPeriod?: number;
  stdDev?: number;
  multiplier?: number;
  pane: 'main' | 'sub';
  showPriceScaleLabel?: boolean; // Controls whether this indicator's value label is shown on the price scale
  showPriceLine?: boolean; // Controls whether a horizontal price line is drawn across the chart at the indicator's value

  // RSI-specific configurations
  rsiSource?: 'close' | 'open' | 'high' | 'low' | 'hl2' | 'hlc3' | 'ohlc4';
  showRsiLine?: boolean;
  rsiLineWidth?: number;
  rsiLineStyle?: 'solid' | 'dashed' | 'dotted';

  // RSI-based MA
  showRsiMa?: boolean;
  rsiMaColor?: string;
  rsiMaType?: 'SMA' | 'EMA' | 'WMA' | 'BollingerBands';
  rsiMaLength?: number;
  rsiMaLineWidth?: number;
  rsiMaLineStyle?: 'solid' | 'dashed' | 'dotted';
  rsiMaBbStdDev?: number;

  // RSI Horizontal Bands
  showUpperBand?: boolean;
  upperBandValue?: number;
  upperBandColor?: string;
  upperBandLineStyle?: 'solid' | 'dashed' | 'dotted';

  showMiddleBand?: boolean;
  middleBandValue?: number;
  middleBandColor?: string;
  middleBandLineStyle?: 'solid' | 'dashed' | 'dotted';

  showLowerBand?: boolean;
  lowerBandValue?: number;
  lowerBandColor?: string;
  lowerBandLineStyle?: 'solid' | 'dashed' | 'dotted';

  // RSI Background and Gradient Fills
  showBackgroundFill?: boolean;
  backgroundFillColor?: string;
  showOverboughtFill?: boolean;
  overboughtFillColor?: string;
  showOversoldFill?: boolean;
  oversoldFillColor?: string;

  // Output and Status Line Values
  precision?: string;
  showLabelsOnPriceScale?: boolean;
  showValuesInStatusLine?: boolean;
  showInputsInStatusLine?: boolean;

  // Generalized TradingView Inputs & Style (all indicators)
  source?: 'close' | 'open' | 'high' | 'low' | 'hl2' | 'hlc3' | 'ohlc4';
  offset?: number;
  lineWidth?: number;
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  plotStyle?: 'line' | 'area' | 'stepline';
  gradientEnabled?: boolean;
  gradientTopColor?: string;
  gradientBottomColor?: string;
  gradientOpacity?: number;
  upperColor?: string;
  lowerColor?: string;
  signalColor?: string;
  histogramUpColor?: string;
  histogramDownColor?: string;
  showSignalLine?: boolean;
  showHistogram?: boolean;
  showZeroLine?: boolean;
  showBands?: boolean;
  showFill?: boolean;
  bandUpperValue?: number;
  bandMiddleValue?: number;
  bandLowerValue?: number;
  smoothingType?: 'RMA' | 'SMA' | 'EMA' | 'WMA';

  // StochRSI / ADX / Parabolic SAR / Ichimoku specific
  stochLength?: number;
  kPeriod?: number;
  dPeriod?: number;
  sarStart?: number;
  sarIncrement?: number;
  sarMax?: number;
  tenkanPeriod?: number;
  kijunPeriod?: number;
  senkouBPeriod?: number;
  displacement?: number;

  // Visibility per timeframe group
  visibilityTimeframes?: {
    seconds?: boolean;
    minutes?: boolean;
    hours?: boolean;
    days?: boolean;
    weeks?: boolean;
    months?: boolean;
  };

  // MultiMA (5 SMA + 5 EMA bundle)
  maLines?: MultiMaLineConfig[];
}

export interface OrderBookEntry {
  price: number;
  amount: number;
  total: number;
  percent: number;
}

export interface TradeTick {
  id: string;
  price: number;
  amount: number;
  time: number;
  side: 'buy' | 'sell';
}

export interface StrategyTrade {
  id: string;
  type: 'Long' | 'Short';
  entryTime: number;
  entryPrice: number;
  exitTime: number;
  exitPrice: number;
  pnl: number;
  pnlPercent: number;
  contracts?: number;
}

export interface StrategyPerformance {
  netProfit: number;
  netProfitPercent: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  profitFactor: number;
  maxDrawdown: number;
  sharpeRatio: number;
  trades: StrategyTrade[];
}

export interface PriceAlert {
  id: string;
  symbol: string;
  targetPrice: number;
  condition: 'crossing_up' | 'crossing_down' | 'greater_than' | 'less_than';
  note: string;
  triggered: boolean;
  sound: boolean;
  createdAt: number;
}

export interface PaperOrder {
  id: string;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'market' | 'limit' | 'stop';
  amount: number;
  price?: number;
  stopPrice?: number;
  takeProfit?: number;
  stopLoss?: number;
  status: 'filled' | 'working' | 'cancelled';
  time: number;
}

export interface PaperPosition {
  symbol: string;
  side: 'long' | 'short';
  amount: number;
  entryPrice: number;
  currentPrice: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  liquidationPrice?: number;
  time: number;
}

export interface PaperAccount {
  balance: number;
  equity: number;
  unrealizedPnL: number;
  realizedPnL: number;
  marginUsed: number;
  freeMargin: number;
}

export interface EconomicEvent {
  id: string;
  time: string;
  country: string;
  currency: string;
  title: string;
  impact: 'high' | 'medium' | 'low';
  actual?: string;
  forecast?: string;
  previous?: string;
}

export interface CompareConfig {
  symbol: string;
  name: string;
  color: string;
  candles: Candle[];
}

export interface BarReplayState {
  isActive: boolean;
  isSelectingCut?: boolean;
  isPlaying: boolean;
  speedMs: number;
  originalCandles: Candle[];
  currentIndex: number;
}

export interface ChartSettings {
  // Symbol / Candlestick
  candleUpColor: string;
  candleDownColor: string;
  showBorders: boolean;
  borderUpColor: string;
  borderDownColor: string;
  showWicks: boolean;
  wickUpColor: string;
  wickDownColor: string;
  showLastPriceLine: boolean;
  lastPriceLineColor: string;
  showHighLowPriceLines: boolean;
  showBidAskLines: boolean;
  bidLineColor: string;
  askLineColor: string;
  precision: 'auto' | number;
  timezone: string;

  // Status line
  showOHLC: boolean;
  showBarChange: boolean;
  showIndicatorTitles: boolean;
  showVolume: boolean;

  // Scales
  priceScaleMode: 'normal' | 'logarithmic' | 'percentage';
  invertScale: boolean;
  showCountdownTimer: boolean;
  showSymbolLabel: boolean;
  showLastPriceLabel: boolean;
  showIndicatorLastValueLabels: boolean; // Option to show/hide indicator (e.g. SMA) values on price scale
  showBidAskPriceLabels: boolean; // Option to show/hide Bid and Ask tags on price scale

  // Canvas / Appearance
  backgroundType: 'solid' | 'gradient';
  backgroundColor: string;
  backgroundColor2: string;
  showGridLines: boolean;
  vertGridColor: string;
  horzGridColor: string;
  gridLineStyle: 'solid' | 'dashed' | 'dotted';
  crosshairColor: string;
  crosshairStyle: 'solid' | 'dashed' | 'dotted';
  showWatermark: boolean;
  watermarkOpacity: number;
  showCustomWatermark?: boolean;
  customWatermarkText?: string;
  customWatermarkOpacity?: number;
  topMarginPercent: number;
  bottomMarginPercent: number;
  fontFamily?: string;
  showSessionBreaks?: boolean;

  // Trading
  showPositionsOnChart: boolean;
  showOrdersOnChart: boolean;
  soundEnabled: boolean;
}

export const DEFAULT_CHART_SETTINGS: ChartSettings = {
  // Symbol
  candleUpColor: '#089981',
  candleDownColor: '#f23645',
  showBorders: true,
  borderUpColor: '#089981',
  borderDownColor: '#f23645',
  showWicks: true,
  wickUpColor: '#089981',
  wickDownColor: '#f23645',
  showLastPriceLine: true,
  lastPriceLineColor: '#089981',
  showHighLowPriceLines: false,
  showBidAskLines: true,
  bidLineColor: '#f23645',
  askLineColor: '#089981',
  precision: 'auto',
  timezone: 'UTC',

  // Status Line
  showOHLC: true,
  showBarChange: true,
  showIndicatorTitles: true,
  showVolume: true,

  // Scales
  priceScaleMode: 'normal',
  invertScale: false,
  showCountdownTimer: true,
  showSymbolLabel: true,
  showLastPriceLabel: true,
  showIndicatorLastValueLabels: true,
  showBidAskPriceLabels: true,

  // Canvas
  backgroundType: 'solid',
  backgroundColor: '#000000',
  backgroundColor2: '#07080a',
  showGridLines: true,
  vertGridColor: '#12141a',
  horzGridColor: '#12141a',
  gridLineStyle: 'dashed',
  crosshairColor: '#787b86',
  crosshairStyle: 'dashed',
  showWatermark: true,
  watermarkOpacity: 0.05,
  showCustomWatermark: false,
  customWatermarkText: '',
  customWatermarkOpacity: 0.12,
  topMarginPercent: 10,
  bottomMarginPercent: 20,
  fontFamily: 'default',

  // Trading
  showPositionsOnChart: true,
  showOrdersOnChart: true,
  soundEnabled: true,
};
