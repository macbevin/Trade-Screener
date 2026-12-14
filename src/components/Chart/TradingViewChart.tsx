import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  IPriceLine,
  createSeriesMarkers,
  CandlestickSeries,
  LineSeries,
  AreaSeries,
  BarSeries,
  BaselineSeries,
  HistogramSeries,
  ColorType,
  CrosshairMode,
  TrackingModeExitMode,
  LineStyle,
  PriceScaleMode,
  UTCTimestamp,
} from 'lightweight-charts';
import { Clock, Plus, Eye, EyeOff, Settings, X as LucideX, ChevronDown, ChevronUp, Minus, Zap, Scissors, Play, Pause, SkipForward } from 'lucide-react';
import { useDoubleTap } from '../../utils/doubleTap';
import { SymbolLogo, ExchangeLogo } from '../Common/SymbolLogo';
import {
  BarReplayState,
  Candle,
  ChartSettings,
  ChartType,
  DEFAULT_MULTI_MA_LINES,
  DrawingElement,
  DrawingTool,
  IndicatorConfig,
  MarketSymbol,
  PaperOrder,
  Point,
  Timeframe,
} from '../../types';
import {
  calculateATR,
  calculateBollingerBands,
  calculateCCI,
  calculateDEMA,
  calculateDonchianChannels,
  calculateEMA,
  calculateHMA,
  calculateIchimokuCloud,
  calculateKeltnerChannels,
  calculateLSMA,
  calculateMACD,
  calculateOBV,
  calculateParabolicSAR,
  calculatePivotPoints,
  calculateRSI,
  calculateRsiMa,
  calculateSMA,
  calculateSupertrend,
  calculateTEMA,
  calculateVWAP,
  calculateWilliamsR,
  calculateWMA,
  calculateZigZag,
  convertToHeikinAshi,
  IndicatorPoint,
} from '../../services/indicators';
import {
  calculateFixedRangeVolumeProfile,
  mergeFrvpOptions,
} from '../../services/volumeProfile';
import { DrawingOverlay, timeToScreenCoordinate, safeLogicalToCoordinate } from './DrawingOverlay';
import { ChartContextMenu } from './ChartContextMenu';
import { SubIndicatorPane } from './SubIndicatorPane';
import {
  getCleanIanaTimezone,
  formatChartTickMark,
  formatChartCrosshairTime,
} from '../../services/timezone';
import { getMarketSessionStatus, getSessionDayKey } from '../../services/marketHours';

interface TradingViewChartProps {
  currentSymbol: MarketSymbol;
  timeframe: Timeframe;
  candles: Candle[];
  chartType: ChartType;
  activeIndicators: IndicatorConfig[];
  activeDrawingTool: DrawingTool;
  drawings: DrawingElement[];
  onAddDrawing: (drawing: DrawingElement) => void;
  onUpdateDrawing: (drawing: DrawingElement, options?: { skipHistory?: boolean; prevOverride?: DrawingElement }) => void;
  onDeleteDrawing?: (id: string) => void;
  drawingsHidden: boolean;
  drawingsLocked: boolean;
  isDarkMode: boolean;
  chartSettings: ChartSettings;
  onUpdateChartSettings: (settings: ChartSettings) => void;
  compareCandles?: Candle[];
  compareSymbolName?: string | null;
  compareColor?: string;
  onChartReady?: (api: IChartApi) => void;
  onResetTool?: () => void;
  onToggleTheme?: () => void;
  onOpenSettings?: (tab?: 'symbol' | 'status_line' | 'scales' | 'canvas' | 'trading') => void;
  onOpenAlertModal?: (price?: number) => void;
  onOpenIndicatorsModal?: () => void;
  onPlaceTrade?: (side: 'buy' | 'sell', price: number, type: 'limit' | 'stop') => void;
  onToggleHideDrawings?: () => void;
  onToggleLockDrawings?: () => void;
  onClearAllDrawings?: () => void;
  onClearAllIndicators?: () => void;
  onBringToFront?: (id: string) => void;
  onSendToBack?: (id: string) => void;
  onConfigureIndicator?: (indicator: IndicatorConfig) => void;
  onToggleIndicatorVisibility?: (id: string) => void;
  onRemoveIndicator?: (id: string) => void;
  onOpenSymbolSearch?: () => void;
  magnetMode?: boolean;
  bidPrice?: number;
  askPrice?: number;
  onExecutePaperOrder?: (order: PaperOrder) => void;
  onOpenDrawingSettings?: (drawing: DrawingElement) => void;
  replayState?: BarReplayState;
  onSelectReplayCut?: (cutIndex: number) => void;
  onJumpToReplay?: () => void;
  onPlayReplay?: () => void;
  onStepReplay?: () => void;
  onReplaySpeedChange?: (speedMs: number) => void;
  onExitReplay?: () => void;
}

export function getBarCloseCountdown(timeframe: Timeframe): string {
  const now = Math.floor(Date.now() / 1000);

  let intervalSeconds = 60;
  if (timeframe === '1s') intervalSeconds = 1;
  else if (timeframe === '1m') intervalSeconds = 60;
  else if (timeframe === '3m') intervalSeconds = 180;
  else if (timeframe === '5m') intervalSeconds = 300;
  else if (timeframe === '15m') intervalSeconds = 900;
  else if (timeframe === '30m') intervalSeconds = 1800;
  else if (timeframe === '1h') intervalSeconds = 3600;
  else if (timeframe === '2h') intervalSeconds = 7200;
  else if (timeframe === '4h') intervalSeconds = 14400;
  else if (timeframe === '1D') intervalSeconds = 86400;
  else if (timeframe === '1W') intervalSeconds = 604800;
  else if (timeframe === '1M') intervalSeconds = 2592000;

  let remaining = 0;

  if (timeframe === '1D') {
    const nextUtcMidnight = (Math.floor(now / 86400) + 1) * 86400;
    remaining = Math.max(0, nextUtcMidnight - now);
  } else if (timeframe === '1W') {
    const dayOfWeek = (Math.floor(now / 86400) + 4) % 7;
    const daysUntilMonday = (8 - dayOfWeek) % 7 || 7;
    const nextMonday = (Math.floor(now / 86400) + daysUntilMonday) * 86400;
    remaining = Math.max(0, nextMonday - now);
  } else if (timeframe === '1M') {
    const d = new Date(now * 1000);
    const nextMonth = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 0, 0, 0));
    remaining = Math.max(0, Math.floor(nextMonth.getTime() / 1000) - now);
  } else {
    const nextBoundary = (Math.floor(now / intervalSeconds) + 1) * intervalSeconds;
    remaining = Math.max(0, nextBoundary - now);
  }

  if (remaining >= 86400) {
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const mins = Math.floor((remaining % 3600) / 60);
    const secs = remaining % 60;
    return `${days}D ${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else if (remaining >= 3600) {
    const hours = Math.floor(remaining / 3600);
    const mins = Math.floor((remaining % 3600) / 60);
    const secs = remaining % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  } else {
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
}

export const getEffectivePrecision = (
  symbol: MarketSymbol,
  precisionSetting?: any,
  samplePrice?: number,
  sampleCandles?: Candle[]
): number => {
  if (precisionSetting !== undefined && precisionSetting !== 'auto' && typeof precisionSetting === 'number') {
    return precisionSetting;
  }
  let digits = symbol.digits ?? 2;
  const price = samplePrice ?? symbol.price;
  if (price < 0.00001) digits = Math.max(digits, 8);
  else if (price < 0.001) digits = Math.max(digits, 6);
  else if (price < 0.05) digits = Math.max(digits, 5);
  else if (price < 1.0) digits = Math.max(digits, 4);
  else if (price < 10.0) digits = Math.max(digits, 3);
  else if (symbol.category === 'forex') digits = Math.max(digits, 5);

  if (sampleCandles && sampleCandles.length > 0) {
    const last = sampleCandles[sampleCandles.length - 1];
    [last.close, last.high, last.low].forEach((val) => {
      if (val !== undefined && isFinite(val)) {
        const s = val.toString();
        if (s.includes('.')) {
          const decs = s.split('.')[1].replace(/0+$/, '').length;
          if (decs > digits) digits = decs;
        }
      }
    });
  }

  return Math.min(Math.max(digits, 2), 8);
};

const getLineStyle = (style?: 'solid' | 'dashed' | 'dotted') => {
  if (style === 'dashed') return LineStyle.Dashed;
  if (style === 'dotted') return LineStyle.Dotted;
  return LineStyle.Solid;
};

const hexToRgba = (hex?: string, alpha: number = 0.12): string => {
  if (!hex) return `rgba(126, 87, 194, ${alpha})`;
  if (hex.startsWith('rgba')) return hex;
  if (hex.startsWith('rgb')) {
    return hex.replace('rgb', 'rgba').replace(')', `, ${alpha})`);
  }
  let c = hex.replace('#', '');
  if (c.length === 3) {
    c = c.split('').map((char) => char + char).join('');
  }
  const num = parseInt(c, 16);
  if (isNaN(num)) return `rgba(126, 87, 194, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const formatIndValue = (val: number | undefined, precision?: string) => {
  if (val === undefined || isNaN(val)) return '—';
  if (precision === '0') return val.toFixed(0);
  if (precision === '1') return val.toFixed(1);
  if (precision === '2') return val.toFixed(2);
  if (precision === '3') return val.toFixed(3);
  if (precision === '4') return val.toFixed(4);
  return val.toFixed(2);
};

export const TradingViewChart: React.FC<TradingViewChartProps> = ({
  currentSymbol,
  timeframe,
  candles,
  chartType,
  activeIndicators,
  activeDrawingTool,
  drawings,
  onAddDrawing,
  onUpdateDrawing,
  onDeleteDrawing,
  drawingsHidden,
  drawingsLocked,
  isDarkMode,
  chartSettings,
  onUpdateChartSettings,
  compareCandles,
  compareSymbolName,
  compareColor = '#ff9800',
  onChartReady,
  onResetTool,
  onToggleTheme,
  onOpenSettings,
  onOpenAlertModal,
  onOpenIndicatorsModal,
  onPlaceTrade,
  onToggleHideDrawings,
  onToggleLockDrawings,
  onClearAllDrawings,
  onClearAllIndicators,
  onBringToFront,
  onSendToBack,
  onConfigureIndicator,
  onToggleIndicatorVisibility,
  onRemoveIndicator,
  onOpenSymbolSearch,
  magnetMode = false,
  bidPrice,
  askPrice,
  onExecutePaperOrder,
  onOpenDrawingSettings,
  replayState,
  onSelectReplayCut,
  onJumpToReplay,
  onPlayReplay,
  onStepReplay,
  onReplaySpeedChange,
  onExitReplay,
}) => {
  const chartContainerRef = useRef<HTMLDivElement | null>(null);

  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const compareSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const indicatorSeriesMap = useRef<Map<string, ISeriesApi<any>[]>>(new Map());

  const currentChartTypeRef = useRef<ChartType | null>(null);
  const prevTimeframeRef = useRef<Timeframe>(timeframe);
  const prevSymbolRef = useRef<string>('');

  const markersPluginRef = useRef<any>(null);
  const highPriceLineRef = useRef<IPriceLine | null>(null);
  const lowPriceLineRef = useRef<IPriceLine | null>(null);
  const bidPriceLineRef = useRef<IPriceLine | null>(null);
  const askPriceLineRef = useRef<IPriceLine | null>(null);
  const lastFullDatasetKeyRef = useRef<string>('');
  const prevCandlesLengthRef = useRef<number>(0);
  const prevIndKeyRef = useRef<string>('');
  const prevIndCandlesLenRef = useRef<number>(0);
  const prevIndFirstTimeRef = useRef<any>(null);
  const drawingsCountRef = useRef<number>(drawings.length);
  drawingsCountRef.current = drawings.length;
  const isNonTradableIndex =
    currentSymbol.exchange === 'CRYPTOCAP' ||
    currentSymbol.symbol.endsWith('.D') ||
    currentSymbol.symbol.startsWith('TOTAL') ||
    currentSymbol.category === 'indices' ||
    currentSymbol.category === 'bonds' ||
    currentSymbol.category === 'economy';
  const hasBidAskRef = useRef<boolean>(
    Boolean(!isNonTradableIndex && chartSettings.showBidAskLines && chartSettings.showBidAskPriceLabels !== false)
  );
  hasBidAskRef.current = Boolean(
    !isNonTradableIndex && chartSettings.showBidAskLines && chartSettings.showBidAskPriceLabels !== false
  );
  const [sessionHighLow, setSessionHighLow] = useState<{ high: number; low: number } | null>(null);
  const [isMobileView, setIsMobileView] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  useEffect(() => {
    const onResize = () => setIsMobileView(window.innerWidth <= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [isIndicatorsCollapsed, setIsIndicatorsCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  // Sub-indicator panes state (supports multiple sub-panes: RSI, MACD, CCI, etc.)
  const subIndicators = activeIndicators.filter((ind) => ind.pane === 'sub');

  // Sub-indicator heights map (persisted in localStorage)
  const [subPaneHeights, setSubPaneHeights] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('tv_subpane_heights_map');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  // Per-indicator collapsed state (persisted in localStorage)
  const [collapsedPanes, setCollapsedPanes] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('tv_collapsed_subpanes');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {};
  });

  // Global toggle hiding all subpanes (persisted across all timeframes & reloads)
  const [areSubPanesHidden, setAreSubPanesHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tv_subpanes_hidden') === 'true';
    } catch {
      return false;
    }
  });

  const containerWrapperRef = useRef<HTMLDivElement | null>(null);

  const handleResizeSubPaneHeight = (id: string, newHeight: number) => {
    setSubPaneHeights((prev) => {
      const updated = { ...prev, [id]: newHeight };
      try {
        localStorage.setItem('tv_subpane_heights_map', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleToggleSubPaneCollapse = (id: string) => {
    setCollapsedPanes((prev) => {
      const updated = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem('tv_collapsed_subpanes', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleToggleSubPanesHidden = () => {
    setAreSubPanesHidden((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tv_subpanes_hidden', String(next));
      } catch {}
      return next;
    });
  };

  const effectiveDigits = getEffectivePrecision(currentSymbol, chartSettings.precision, currentSymbol.price, candles);

  // Quick Trade Floating Widget State
  const [isQuickTradeOpen, setIsQuickTradeOpen] = useState<boolean>(() =>
    typeof window === 'undefined' ? true : window.innerWidth > 768
  );
  const [quickTradeQty, setQuickTradeQty] = useState<number>(() =>
    currentSymbol.category === 'crypto' || currentSymbol.category === 'perps' ? 0.1 : 1
  );
  const [tradeFlashMsg, setTradeFlashMsg] = useState<string | null>(null);

  const handleQuickTrade = (side: 'buy' | 'sell') => {
    const orderPrice = currentSymbol.price;
    if (onExecutePaperOrder) {
      onExecutePaperOrder({
        id: Math.random().toString(36).substring(7),
        symbol: currentSymbol.symbol,
        side,
        type: 'market',
        amount: quickTradeQty,
        price: orderPrice,
        status: 'filled',
        time: Date.now(),
      });
    } else if (onPlaceTrade) {
      onPlaceTrade(side, orderPrice, 'limit');
    }
    setTradeFlashMsg(`${side.toUpperCase()} ${quickTradeQty} @ ${orderPrice.toFixed(effectiveDigits)} filled`);
    setTimeout(() => setTradeFlashMsg(null), 3000);
  };

  // Price scale hover (+) button state
  const [isScrolledBack, setIsScrolledBack] = useState(false);
  const candlesLengthRef = useRef(candles.length);
  candlesLengthRef.current = candles.length;
  const activeRangeKeyRef = useRef<string>(`${currentSymbol.symbol}_${timeframe}`);
  activeRangeKeyRef.current = `${currentSymbol.symbol}_${timeframe}`;
  const committedRangeKeyRef = useRef<string>(`${currentSymbol.symbol}_${timeframe}`);
  const restoringRangeRef = useRef<boolean>(false);
  const savedRangesRef = useRef<
    Record<string, { from: number; to: number; priceFrom?: number; priceTo?: number; autoScale?: boolean }>
  >(
    (() => {
      try {
        const raw = localStorage.getItem('tv_chart_visible_ranges_v1');
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    })()
  );
  const saveRangeTimerRef = useRef<number | null>(null);

  const captureCurrentViewportState = () => {
    const chart = chartRef.current;
    if (!chart || restoringRangeRef.current || candlesLengthRef.current === 0) return;
    const key = committedRangeKeyRef.current;
    if (!key) return;
    try {
      const logical = chart.timeScale().getVisibleLogicalRange();
      if (!logical || !isFinite(logical.from) || !isFinite(logical.to)) return;
      const ps = chart.priceScale('right');
      const psOpts = ps.options();
      const psRange = ps.getVisibleRange();
      savedRangesRef.current[key] = {
        from: logical.from,
        to: logical.to,
        autoScale: psOpts.autoScale,
        priceFrom: psRange && isFinite(psRange.from) ? psRange.from : undefined,
        priceTo: psRange && isFinite(psRange.to) ? psRange.to : undefined,
      };
      if (saveRangeTimerRef.current) window.clearTimeout(saveRangeTimerRef.current);
      saveRangeTimerRef.current = window.setTimeout(() => {
        try {
          localStorage.setItem('tv_chart_visible_ranges_v1', JSON.stringify(savedRangesRef.current));
        } catch {}
      }, 200);
    } catch {}
  };
  const [scaleAddBtn, setScaleAddBtn] = useState<{
    visible: boolean;
    y: number;
    price: number;
  }>({
    visible: false,
    y: 0,
    price: 0,
  });
  const [scaleQuickMenu, setScaleQuickMenu] = useState<{
    y: number;
    price: number;
  } | null>(null);
  const scaleQuickMenuRef = useRef<HTMLDivElement | null>(null);
  const scaleAddBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!scaleQuickMenu) return;
    const handleOutside = (e: Event) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (scaleQuickMenuRef.current?.contains(target)) return;
      if (scaleAddBtnRef.current?.contains(target)) return;
      setScaleQuickMenu(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setScaleQuickMenu(null);
    };
    document.addEventListener('pointerdown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [scaleQuickMenu]);

  const handleViewportMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isMobileView) {
      if (scaleAddBtn.visible) setScaleAddBtn((prev) => ({ ...prev, visible: false }));
      return;
    }
    const rect = chartContainerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const scaleWidth = chartRef.current ? chartRef.current.priceScale('right').width() : 68;
    const distFromRight = rect.width - x;

    // Trigger when cursor is to the left of the price scale boundary on the canvas (between scaleWidth-5 and scaleWidth+120)
    if (distFromRight >= scaleWidth - 5 && distFromRight <= scaleWidth + 120 && y >= 15 && y <= rect.height - 25) {
      const price = mainSeriesRef.current?.coordinateToPrice(y);
      if (price !== null && price !== undefined && !isNaN(price)) {
        setScaleAddBtn({
          visible: true,
          y,
          price,
        });
        return;
      }
    }
    if (scaleAddBtn.visible) {
      setScaleAddBtn((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleAddHorizontalLineAtPrice = (price: number) => {
    const y = mainSeriesRef.current ? mainSeriesRef.current.priceToCoordinate(price) ?? 200 : 200;
    const newDrawing: DrawingElement = {
      id: `dw_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      tool: 'horizontal',
      points: [
        { x: 0, y, price, logical: 0 },
        { x: 2000, y, price, logical: 100 },
      ],
      color: '#ffffff',
      lineWidth: 2,
      lineStyle: 'solid',
      locked: false,
    };
    onAddDrawing(newDrawing);
    setScaleAddBtn((prev) => ({ ...prev, visible: false }));
  };

  // Right click Context Menu state
  const [contextMenu, setContextMenu] = useState<{
    isOpen: boolean;
    x: number;
    y: number;
    price: number;
    targetDrawing: DrawingElement | null;
  }>({
    isOpen: false,
    x: 0,
    y: 0,
    price: 0,
    targetDrawing: null,
  });

  const [selectedDrawingId, setSelectedDrawingId] = useState<string | null>(null);
  const [selectedIndicatorId, setSelectedIndicatorId] = useState<string | null>(null);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const [replayHover, setReplayHover] = useState<{ x: number; index: number } | null>(null);
  const [isAutoScale, setIsAutoScale] = useState<boolean>(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const ce = e as CustomEvent<boolean>;
      if (typeof ce.detail === 'boolean') {
        setIsAutoScale(ce.detail);
        try {
          chartRef.current?.priceScale('right').applyOptions({ autoScale: ce.detail });
        } catch {}
      }
    };
    window.addEventListener('tv_autoscale_changed', handler);
    return () => window.removeEventListener('tv_autoscale_changed', handler);
  }, []);

  useEffect(() => {
    if (!replayState?.isActive || !replayState.isSelectingCut) {
      setReplayHover(null);
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onExitReplay?.();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [replayState?.isActive, replayState?.isSelectingCut, onExitReplay]);

  const findLockedDrawingNearClient = (clientX: number, clientY: number, maxDist = 16): DrawingElement | null => {
    if (drawingsHidden || drawingsLocked) return null;
    const rect = chartContainerRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    for (let i = drawings.length - 1; i >= 0; i--) {
      const d = drawings[i];
      if (!d.locked || (d.paneId && d.paneId !== 'main')) continue;
      if (getDrawingDistance(d, localX, localY) <= maxDist) return d;
    }
    return null;
  };

  const handleViewportContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    const rect = chartContainerRef.current?.getBoundingClientRect();
    const y = rect ? e.clientY - rect.top : 0;
    const price =
      (mainSeriesRef.current && mainSeriesRef.current.coordinateToPrice(y)) ||
      (candles.length > 0 ? candles[candles.length - 1].close : currentSymbol.price);
    const lockedHit = findLockedDrawingNearClient(e.clientX, e.clientY, 18);
    if (lockedHit) {
      setSelectedDrawingId(lockedHit.id);
    }

    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      price: price || currentSymbol.price,
      targetDrawing: lockedHit,
    });
  };

  const handleDrawingContextMenu = (e: React.MouseEvent, drawing: DrawingElement) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedDrawingId(drawing.id);
    const rect = chartContainerRef.current?.getBoundingClientRect();
    const y = rect ? e.clientY - rect.top : 0;
    const price =
      (mainSeriesRef.current && mainSeriesRef.current.coordinateToPrice(y)) ||
      (candles.length > 0 ? candles[candles.length - 1].close : currentSymbol.price);

    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      price: price || currentSymbol.price,
      targetDrawing: drawing,
    });
  };

  const handleCloneDrawing = (id: string) => {
    const source = drawings.find((d) => d.id === id);
    if (!source) return;
    const cloned: DrawingElement = {
      ...source,
      id: Math.random().toString(36).substring(7),
      points: source.points.map((p) => ({
        ...p,
        logical: p.logical !== undefined ? p.logical + 2 : undefined,
        price: p.price !== undefined ? p.price * 1.002 : undefined,
        x: p.x + 15,
        y: p.y + 15,
      })),
    };
    onAddDrawing(cloned);
    setSelectedDrawingId(cloned.id);
  };

  const centerPriceScaleOnRange = useCallback((fromIdx: number, toIdx: number, keepAuto = false) => {
    if (!chartRef.current || candles.length === 0) return;
    const start = Math.max(0, Math.floor(fromIdx));
    const end = Math.min(candles.length - 1, Math.ceil(toIdx));
    let minLow = Infinity;
    let maxHigh = -Infinity;
    for (let i = start; i <= end; i++) {
      const c = candles[i];
      if (!c) continue;
      if (c.low < minLow) minLow = c.low;
      if (c.high > maxHigh) maxHigh = c.high;
    }
    if (!isFinite(minLow) || !isFinite(maxHigh) || maxHigh <= minLow) return;
    const span = maxHigh - minLow;
    const padTop = span * ((chartSettings.topMarginPercent || 12) / 100 + 0.06);
    const padBottom = span * ((chartSettings.bottomMarginPercent || 20) / 100 + 0.08);
    try {
      chartRef.current.priceScale('right').applyOptions({ autoScale: keepAuto });
      if (!keepAuto) {
        chartRef.current.priceScale('right').setVisibleRange({
          from: minLow - padBottom,
          to: maxHigh + padTop,
        });
      }
    } catch {}
  }, [candles, chartSettings.topMarginPercent, chartSettings.bottomMarginPercent]);

  const handleResetChart = () => {
    delete savedRangesRef.current[activeRangeKeyRef.current];
    try { localStorage.setItem('tv_chart_visible_ranges_v1', JSON.stringify(savedRangesRef.current)); } catch {}
    if (candles.length > 0) {
      const total = candles.length;
      const visibleCount = Math.min(120, Math.max(40, total));
      const from = Math.max(0, total - visibleCount);
      const to = total + Math.max(10, Math.round(visibleCount * 0.25));
      chartRef.current?.timeScale().setVisibleLogicalRange({ from, to });
      centerPriceScaleOnRange(from, total - 1, false);
    } else {
      chartRef.current?.timeScale().fitContent();
      chartRef.current?.priceScale('right').applyOptions({ autoScale: false });
    }
    window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: false }));
  };

  // Crosshair legend OHLC state
  const [legendOHLC, setLegendOHLC] = useState<{
    open: number;
    high: number;
    low: number;
    close: number;
    change: number;
    changePct: number;
    volume: number;
  } | null>(null);

  const [rangeRevision, setRangeRevision] = useState(0);

  // Real-time candle closing countdown
  const [countdown, setCountdown] = useState<string>('');
  const [countdownY, setCountdownY] = useState<number | null>(null);
  const candlesRef = useRef<Candle[]>(candles);
  candlesRef.current = candles;
  const lastPriceLineColorRef = useRef<string | null>(null);

  const updateCountdownY = useCallback(() => {
    if (mainSeriesRef.current && candlesRef.current.length > 0) {
      const last = candlesRef.current[candlesRef.current.length - 1];
      try {
        const y = mainSeriesRef.current.priceToCoordinate(last.close);
        if (y !== null && !isNaN(y)) {
          const rounded = Math.round(y);
          setCountdownY((prev) => (prev === rounded ? prev : rounded));
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    const updateCountdown = () => {
      setCountdown(getBarCloseCountdown(timeframe));
      updateCountdownY();
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);
    return () => clearInterval(interval);
  }, [timeframe, updateCountdownY]);

  useEffect(() => {
    updateCountdownY();
  }, [rangeRevision, currentSymbol.price, candles, updateCountdownY]);

  // Initialize main chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const text = isDarkMode ? '#787b86' : '#131722';
    const border = isDarkMode ? '#1d1f27' : '#e0e3eb';

    const bgOptions =
      chartSettings.backgroundType === 'gradient'
        ? {
            type: ColorType.VerticalGradient,
            topColor:
              isDarkMode && (!chartSettings.backgroundColor || chartSettings.backgroundColor === '#131722')
                ? '#000000'
                : chartSettings.backgroundColor || (isDarkMode ? '#000000' : '#ffffff'),
            bottomColor:
              isDarkMode && (!chartSettings.backgroundColor2 || chartSettings.backgroundColor2 === '#1e222d')
                ? '#07080a'
                : chartSettings.backgroundColor2 || (isDarkMode ? '#07080a' : '#f0f3fa'),
          }
        : {
            type: ColorType.Solid,
            color:
              isDarkMode && (!chartSettings.backgroundColor || chartSettings.backgroundColor === '#131722')
                ? '#000000'
                : chartSettings.backgroundColor || (isDarkMode ? '#000000' : '#ffffff'),
          };

    const vertLineStyle =
      chartSettings.gridLineStyle === 'solid'
        ? LineStyle.Solid
        : chartSettings.gridLineStyle === 'dotted'
        ? LineStyle.Dotted
        : LineStyle.Dashed;

    const crossStyle =
      chartSettings.crosshairStyle === 'solid'
        ? LineStyle.Solid
        : chartSettings.crosshairStyle === 'dotted'
        ? LineStyle.Dotted
        : LineStyle.Dashed;

    let priceMode = PriceScaleMode.Normal;
    if (chartSettings.priceScaleMode === 'logarithmic') priceMode = PriceScaleMode.Logarithmic;
    if (chartSettings.priceScaleMode === 'percentage') priceMode = PriceScaleMode.Percentage;

    const ianaTz = getCleanIanaTimezone(chartSettings.timezone);

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: text,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, sans-serif",
        attributionLogo: false,
      },
      localization: {
        locale: 'en-US',
        dateFormat: "dd MMM 'yy",
        timeFormatter: (time: any) => formatChartCrosshairTime(time, ianaTz, timeframe),
      },
      grid: {
        vertLines: {
          color: chartSettings.showGridLines
            ? (isDarkMode && (!chartSettings.vertGridColor || chartSettings.vertGridColor === '#1e222d')
                ? '#12141a'
                : chartSettings.vertGridColor || (isDarkMode ? '#12141a' : '#f0f3fa'))
            : 'transparent',
          style: vertLineStyle,
        },
        horzLines: {
          color: chartSettings.showGridLines
            ? (isDarkMode && (!chartSettings.horzGridColor || chartSettings.horzGridColor === '#1e222d')
                ? '#12141a'
                : chartSettings.horzGridColor || (isDarkMode ? '#12141a' : '#f0f3fa'))
            : 'transparent',
          style: vertLineStyle,
        },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          width: 1,
          color: chartSettings.crosshairColor || (isDarkMode ? '#787b86' : '#9598a1'),
          style: crossStyle,
        },
        horzLine: {
          width: 1,
          color: chartSettings.crosshairColor || (isDarkMode ? '#787b86' : '#9598a1'),
          style: crossStyle,
          labelVisible: false,
        },
      },
      rightPriceScale: {
        borderColor: border,
        mode: priceMode,
        autoScale: false,
        invertScale: !!chartSettings.invertScale,
        scaleMargins: {
          top: (chartSettings.topMarginPercent || 12) / 100,
          bottom: (chartSettings.bottomMarginPercent || 20) / 100,
        },
      },
      timeScale: {
        borderColor: border,
        timeVisible: true,
        secondsVisible: false,
        minBarSpacing: 0.05,
        tickMarkFormatter: (time: any, tickMarkType: any) => formatChartTickMark(time, tickMarkType, ianaTz),
      },
      kineticScroll: {
        touch: true,
        mouse: false,
      },
      trackingMode: {
        exitMode: TrackingModeExitMode.OnNextTap,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: true,
      },
      handleScale: {
        axisPressedMouseMove: {
          time: true,
          price: true,
        },
        axisDoubleClickReset: {
          time: true,
          price: true,
        },
        mouseWheel: true,
        pinch: true,
      },
    });

    chartRef.current = chart;
    onChartReady?.(chart);

    let rangeRafId: number | null = null;
    const onRangeChanged = () => {
      try {
        const logical = chart.timeScale().getVisibleLogicalRange();
        const scrolled = logical ? logical.to < candlesLengthRef.current - 6 : false;
        setIsScrolledBack((prev) => (prev !== scrolled ? scrolled : prev));
        captureCurrentViewportState();
      } catch {}
      if (drawingsCountRef.current === 0 && !hasBidAskRef.current) return;
      if (rangeRafId === null) {
        rangeRafId = requestAnimationFrame(() => {
          rangeRafId = null;
          setRangeRevision((r) => (r + 1) % 1000000);
        });
      }
    };
    chart.timeScale().subscribeVisibleLogicalRangeChange(onRangeChanged);

    // Add Volume series if enabled
    if (chartSettings.showVolume) {
      const volumeSeries = chart.addSeries(HistogramSeries, {
        color: '#26a69a',
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });
      volumeSeries.priceScale().applyOptions({
        scaleMargins: {
          top: 0.82,
          bottom: 0,
        },
      });
      volumeSeriesRef.current = volumeSeries;
    }

    // Crosshair move listener for header OHLC legend & mobile/desktop (+) quick-action button
    chart.subscribeCrosshairMove((param) => {
      if (!param || !param.time) {
        setScaleAddBtn((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        if (candles.length > 0) {
          const last = candles[candles.length - 1];
          const chg = last.close - last.open;
          setLegendOHLC({
            open: last.open,
            high: last.high,
            low: last.low,
            close: last.close,
            change: chg,
            changePct: (chg / (last.open || 1)) * 100,
            volume: last.volume,
          });
        }
        return;
      }

      if (param.point && mainSeriesRef.current) {
        try {
          const p = mainSeriesRef.current.coordinateToPrice(param.point.y);
          if (p !== null && p !== undefined && !isNaN(p as number)) {
            setScaleAddBtn({
              visible: true,
              y: param.point.y,
              price: p as number,
            });
          }
        } catch {}
      }

      if (mainSeriesRef.current) {
        const data = param.seriesData.get(mainSeriesRef.current) as any;
        if (data) {
          const open = data.open ?? data.value ?? 0;
          const high = data.high ?? open;
          const low = data.low ?? open;
          const close = data.close ?? open;
          const chg = close - open;

          const volData = volumeSeriesRef.current
            ? (param.seriesData.get(volumeSeriesRef.current) as any)
            : null;

          setLegendOHLC({
            open,
            high,
            low,
            close,
            change: chg,
            changePct: open > 0 ? (chg / open) * 100 : 0,
            volume: volData?.value ?? 0,
          });
        }
      }
    });

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === chartContainerRef.current) {
          const w = Math.floor(entry.contentRect.width);
          const h = Math.floor(entry.contentRect.height);
          if (w > 20 && h > 20) {
            chart.applyOptions({
              width: w,
              height: h,
            });
            setRangeRevision((r) => r + 1);
          }
        }
      }
    });
    ro.observe(chartContainerRef.current);

    return () => {
      if (rangeRafId !== null) cancelAnimationFrame(rangeRafId);
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRangeChanged);
      ro.disconnect();
      indicatorSeriesMap.current.clear();
      prevIndKeyRef.current = '';
      chart.remove();
      chartRef.current = null;
    };
  }, [isDarkMode, chartSettings.showVolume]);

  // Effect 1: Chart styling and options (ONLY runs when settings or theme change, NEVER on candle ticks)
  useEffect(() => {
    if (!chartRef.current) return;

    const text = isDarkMode ? '#787b86' : '#131722';

    const bgOptions =
      chartSettings.backgroundType === 'gradient'
        ? {
            type: ColorType.VerticalGradient,
            topColor: chartSettings.backgroundColor || (isDarkMode ? '#131722' : '#ffffff'),
            bottomColor: chartSettings.backgroundColor2 || (isDarkMode ? '#1e222d' : '#f0f3fa'),
          }
        : {
            type: ColorType.Solid,
            color: chartSettings.backgroundColor || (isDarkMode ? '#131722' : '#ffffff'),
          };

    const vertLineStyle =
      chartSettings.gridLineStyle === 'solid'
        ? LineStyle.Solid
        : chartSettings.gridLineStyle === 'dotted'
        ? LineStyle.Dotted
        : LineStyle.Dashed;

    const crossStyle =
      chartSettings.crosshairStyle === 'solid'
        ? LineStyle.Solid
        : chartSettings.crosshairStyle === 'dotted'
        ? LineStyle.Dotted
        : LineStyle.Dashed;

    let priceMode = PriceScaleMode.Normal;
    if (chartSettings.priceScaleMode === 'logarithmic') priceMode = PriceScaleMode.Logarithmic;
    if (chartSettings.priceScaleMode === 'percentage') priceMode = PriceScaleMode.Percentage;

    const ianaTz = getCleanIanaTimezone(chartSettings.timezone);

    chartRef.current.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: text,
      },
      localization: {
        locale: 'en-US',
        dateFormat: "dd MMM 'yy",
        timeFormatter: (time: any) => formatChartCrosshairTime(time, ianaTz, timeframe),
      },
      grid: {
        vertLines: {
          color: chartSettings.showGridLines
            ? (isDarkMode && (!chartSettings.vertGridColor || chartSettings.vertGridColor === '#1e222d')
                ? '#12141a'
                : chartSettings.vertGridColor || (isDarkMode ? '#12141a' : '#f0f3fa'))
            : 'transparent',
          style: vertLineStyle,
        },
        horzLines: {
          color: chartSettings.showGridLines
            ? (isDarkMode && (!chartSettings.horzGridColor || chartSettings.horzGridColor === '#1e222d')
                ? '#12141a'
                : chartSettings.horzGridColor || (isDarkMode ? '#12141a' : '#f0f3fa'))
            : 'transparent',
          style: vertLineStyle,
        },
      },
      crosshair: {
        vertLine: {
          color: chartSettings.crosshairColor || (isDarkMode ? '#787b86' : '#9598a1'),
          style: crossStyle,
        },
        horzLine: {
          color: chartSettings.crosshairColor || (isDarkMode ? '#787b86' : '#9598a1'),
          style: crossStyle,
          labelVisible: false,
        },
      },
      rightPriceScale: {
        mode: priceMode,
        invertScale: !!chartSettings.invertScale,
        scaleMargins: {
          top: (chartSettings.topMarginPercent || 10) / 100,
          bottom: (chartSettings.bottomMarginPercent || 20) / 100,
        },
      },
      timeScale: {
        minBarSpacing: 0.05,
        tickMarkFormatter: (time: any, tickMarkType: any) => formatChartTickMark(time, tickMarkType, ianaTz),
      },
    });

    if (mainSeriesRef.current) {
      const upColor = chartSettings.candleUpColor || '#089981';
      const downColor = chartSettings.candleDownColor || '#f23645';
      const borderUp = chartSettings.showBorders ? (chartSettings.borderUpColor || upColor) : upColor;
      const borderDown = chartSettings.showBorders ? (chartSettings.borderDownColor || downColor) : downColor;
      const wickUp = chartSettings.showWicks ? (chartSettings.wickUpColor || upColor) : upColor;
      const wickDown = chartSettings.showWicks ? (chartSettings.wickDownColor || downColor) : downColor;

      mainSeriesRef.current.applyOptions({
        upColor,
        downColor,
        borderVisible: chartSettings.showBorders,
        borderUpColor: borderUp,
        borderDownColor: borderDown,
        wickVisible: chartSettings.showWicks,
        wickUpColor: wickUp,
        wickDownColor: wickDown,
        priceLineVisible: chartSettings.showLastPriceLine,
        lastValueVisible: false,
      });

      const updatedPriceFormat =
        currentSymbol.quoteAsset === '%'
          ? {
              type: 'custom' as const,
              minMove: 1 / Math.pow(10, effectiveDigits),
              formatter: (p: number) => `${p.toFixed(effectiveDigits)}%`,
            }
          : currentSymbol.quoteAsset === 'B'
          ? {
              type: 'custom' as const,
              minMove: 0.01,
              formatter: (p: number) => (p >= 1000 ? `${(p / 1000).toFixed(2)}T` : `${p.toFixed(2)}B`),
            }
          : {
              type: 'price' as const,
              precision: effectiveDigits,
              minMove: 1 / Math.pow(10, effectiveDigits),
            };

      mainSeriesRef.current.applyOptions({
        priceFormat: updatedPriceFormat,
      });
    }
  }, [
    chartSettings.backgroundColor,
    chartSettings.backgroundColor2,
    chartSettings.backgroundType,
    chartSettings.showGridLines,
    chartSettings.vertGridColor,
    chartSettings.horzGridColor,
    chartSettings.gridLineStyle,
    chartSettings.crosshairColor,
    chartSettings.crosshairStyle,
    chartSettings.priceScaleMode,
    chartSettings.invertScale,
    chartSettings.topMarginPercent,
    chartSettings.bottomMarginPercent,
    chartSettings.candleUpColor,
    chartSettings.candleDownColor,
    chartSettings.showBorders,
    chartSettings.borderUpColor,
    chartSettings.borderDownColor,
    chartSettings.showWicks,
    chartSettings.wickUpColor,
    chartSettings.wickDownColor,
    chartSettings.showLastPriceLine,
    chartSettings.showLastPriceLabel,
    chartSettings.precision,
    chartSettings.timezone,
    timeframe,
    isDarkMode,
    isMobileView,
  ]);

  // Effect 2: Dynamic Visible Frame High & Low (markers, legend, and price lines)
  useEffect(() => {
    if (!mainSeriesRef.current || candles.length === 0 || !chartRef.current) return;

    let visibleCandles = candles;
    try {
      const timeRange = chartRef.current.timeScale().getVisibleRange();
      if (timeRange && timeRange.from && timeRange.to) {
        const fromTime = Number(timeRange.from);
        const toTime = Number(timeRange.to);
        if (!isNaN(fromTime) && !isNaN(toTime)) {
          const filtered = candles.filter((c) => c.time >= fromTime && c.time <= toTime);
          if (filtered.length > 0) visibleCandles = filtered;
        }
      } else {
        const logicalRange = chartRef.current.timeScale().getVisibleLogicalRange();
        if (logicalRange) {
          const fromIdx = Math.max(0, Math.floor(logicalRange.from));
          const toIdx = Math.min(candles.length - 1, Math.ceil(logicalRange.to));
          if (fromIdx <= toIdx && toIdx >= 0) {
            visibleCandles = candles.slice(fromIdx, toIdx + 1);
          }
        }
      }
    } catch {}

    let highestCandle = visibleCandles[0];
    let lowestCandle = visibleCandles[0];
    for (let i = 1; i < visibleCandles.length; i++) {
      if (visibleCandles[i].high > highestCandle.high) highestCandle = visibleCandles[i];
      if (visibleCandles[i].low < lowestCandle.low) lowestCandle = visibleCandles[i];
    }

    setSessionHighLow({ high: highestCandle.high, low: lowestCandle.low });

    const highMarker = {
      time: highestCandle.time as UTCTimestamp,
      position: 'aboveBar' as const,
      color: '#089981',
      shape: 'arrowDown' as const,
      text: `H: ${highestCandle.high.toFixed(effectiveDigits)}`,
    };
    const lowMarker = {
      time: lowestCandle.time as UTCTimestamp,
      position: 'belowBar' as const,
      color: '#f23645',
      shape: 'arrowUp' as const,
      text: `L: ${lowestCandle.low.toFixed(effectiveDigits)}`,
    };

    const sortedMarkers =
      highestCandle.time === lowestCandle.time
        ? [highMarker, lowMarker]
        : Number(highestCandle.time) < Number(lowestCandle.time)
        ? [highMarker, lowMarker]
        : [lowMarker, highMarker];

    try {
      if (markersPluginRef.current) {
        markersPluginRef.current.setMarkers(sortedMarkers);
      } else {
        markersPluginRef.current = createSeriesMarkers(mainSeriesRef.current, sortedMarkers);
      }
    } catch {
      try {
        markersPluginRef.current = createSeriesMarkers(mainSeriesRef.current, sortedMarkers);
      } catch {}
    }

    if (chartSettings.showHighLowPriceLines) {
      if (!highPriceLineRef.current) {
        highPriceLineRef.current = mainSeriesRef.current.createPriceLine({
          price: highestCandle.high,
          color: '#089981',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: 'H',
        });
      } else {
        highPriceLineRef.current.applyOptions({
          price: highestCandle.high,
          axisLabelVisible: true,
        });
      }

      if (!lowPriceLineRef.current) {
        lowPriceLineRef.current = mainSeriesRef.current.createPriceLine({
          price: lowestCandle.low,
          color: '#f23645',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: true,
          title: 'L',
        });
      } else {
        lowPriceLineRef.current.applyOptions({
          price: lowestCandle.low,
          axisLabelVisible: true,
        });
      }
    } else {
      if (highPriceLineRef.current) {
        try { mainSeriesRef.current.removePriceLine(highPriceLineRef.current); } catch {}
        highPriceLineRef.current = null;
      }
      if (lowPriceLineRef.current) {
        try { mainSeriesRef.current.removePriceLine(lowPriceLineRef.current); } catch {}
        lowPriceLineRef.current = null;
      }
    }
  }, [
    rangeRevision,
    candles,
    currentSymbol.digits,
    chartSettings.showHighLowPriceLines,
  ]);

  const liveBid = bidPrice !== undefined && bidPrice > 0 ? bidPrice : currentSymbol.price * 0.9999;
  const liveAsk = askPrice !== undefined && askPrice > 0 ? askPrice : currentSymbol.price * 1.0001;

  // Effect 3: Bid and Ask Price Lines (Direct line updates, NEVER resets rightPriceScale)
  useEffect(() => {
    if (!mainSeriesRef.current || !currentSymbol.price) return;

    if (chartSettings.showBidAskLines && !isNonTradableIndex) {
      const bid = liveBid;
      const ask = liveAsk;
      const showLabels = chartSettings.showBidAskPriceLabels !== false;

      if (!bidPriceLineRef.current) {
        bidPriceLineRef.current = mainSeriesRef.current.createPriceLine({
          price: bid,
          color: chartSettings.bidLineColor || '#2962ff',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: false,
          title: 'Bid',
        });
      } else {
        bidPriceLineRef.current.applyOptions({
          price: bid,
          color: chartSettings.bidLineColor || '#2962ff',
          axisLabelVisible: false,
        });
      }

      if (!askPriceLineRef.current) {
        askPriceLineRef.current = mainSeriesRef.current.createPriceLine({
          price: ask,
          color: chartSettings.askLineColor || '#f23645',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: false,
          title: 'Ask',
        });
      } else {
        askPriceLineRef.current.applyOptions({
          price: ask,
          color: chartSettings.askLineColor || '#f23645',
          axisLabelVisible: false,
        });
      }
    } else {
      if (bidPriceLineRef.current) {
        try { mainSeriesRef.current.removePriceLine(bidPriceLineRef.current); } catch {}
        bidPriceLineRef.current = null;
      }
      if (askPriceLineRef.current) {
        try { mainSeriesRef.current.removePriceLine(askPriceLineRef.current); } catch {}
        askPriceLineRef.current = null;
      }
    }
  }, [
    chartSettings.showBidAskLines,
    chartSettings.showBidAskPriceLabels,
    chartSettings.bidLineColor,
    chartSettings.askLineColor,
    currentSymbol.price,
    liveBid,
    liveAsk,
  ]);

  // Update Main Chart Series (Candles / Hollow / Heikin Ashi / Line / Area / Bars / Baseline / Columns)
  useEffect(() => {
    if (!chartRef.current || candles.length === 0) return;

    const seriesData =
      chartType === 'heikinAshi'
        ? convertToHeikinAshi(candles)
        : candles;

    const isLastBarUp = candles.length > 0 ? candles[candles.length - 1].close >= candles[candles.length - 1].open : true;
    const upColor = chartSettings.candleUpColor || '#089981';
    const downColor = chartSettings.candleDownColor || '#f23645';
    const borderUp = chartSettings.showBorders ? (chartSettings.borderUpColor || upColor) : upColor;
    const borderDown = chartSettings.showBorders ? (chartSettings.borderDownColor || downColor) : downColor;
    const wickUp = chartSettings.showWicks ? (chartSettings.wickUpColor || upColor) : upColor;
    const wickDown = chartSettings.showWicks ? (chartSettings.wickDownColor || downColor) : downColor;
    const initialPriceColor = isLastBarUp ? upColor : downColor;

    const needsNewSeries =
      !mainSeriesRef.current ||
      currentChartTypeRef.current !== chartType;

    if (needsNewSeries) {
      if (mainSeriesRef.current) {
        try {
          chartRef.current.removeSeries(mainSeriesRef.current);
        } catch {
          // ignore
        }
        mainSeriesRef.current = null;
        markersPluginRef.current = null;
        highPriceLineRef.current = null;
        lowPriceLineRef.current = null;
        bidPriceLineRef.current = null;
        askPriceLineRef.current = null;
      }

      const commonPriceFormat =
        currentSymbol.quoteAsset === '%'
          ? {
              type: 'custom' as const,
              minMove: 1 / Math.pow(10, effectiveDigits),
              formatter: (p: number) => `${p.toFixed(effectiveDigits)}%`,
            }
          : currentSymbol.quoteAsset === 'B'
          ? {
              type: 'custom' as const,
              minMove: 0.01,
              formatter: (p: number) => (p >= 1000 ? `${(p / 1000).toFixed(2)}T` : `${p.toFixed(2)}B`),
            }
          : {
              type: 'price' as const,
              precision: effectiveDigits,
              minMove: 1 / Math.pow(10, effectiveDigits),
            };

      if (chartType === 'candlestick' || chartType === 'heikinAshi') {
        mainSeriesRef.current = chartRef.current.addSeries(CandlestickSeries, {
          upColor,
          downColor,
          borderVisible: chartSettings.showBorders,
          borderUpColor: borderUp,
          borderDownColor: borderDown,
          wickVisible: chartSettings.showWicks,
          wickUpColor: wickUp,
          wickDownColor: wickDown,
          priceLineVisible: chartSettings.showLastPriceLine,
          priceLineColor: initialPriceColor,
          lastValueVisible: false,
          priceFormat: commonPriceFormat,
        });
      } else if (chartType === 'hollowCandles') {
        mainSeriesRef.current = chartRef.current.addSeries(CandlestickSeries, {
          upColor: 'transparent',
          downColor,
          borderVisible: true,
          borderUpColor: borderUp,
          borderDownColor: borderDown,
          wickVisible: chartSettings.showWicks,
          wickUpColor: wickUp,
          wickDownColor: wickDown,
          priceLineVisible: chartSettings.showLastPriceLine,
          priceLineColor: initialPriceColor,
          lastValueVisible: false,
          priceFormat: commonPriceFormat,
        });
      } else if (chartType === 'line') {
        mainSeriesRef.current = chartRef.current.addSeries(LineSeries, {
          color: '#2962ff',
          lineWidth: 2,
          lastValueVisible: false,
          priceFormat: commonPriceFormat,
        });
      } else if (chartType === 'area') {
        mainSeriesRef.current = chartRef.current.addSeries(AreaSeries, {
          topColor: 'rgba(41, 98, 255, 0.4)',
          bottomColor: 'rgba(41, 98, 255, 0.02)',
          lineColor: '#2962ff',
          lineWidth: 2,
          lastValueVisible: false,
          priceFormat: commonPriceFormat,
        });
      } else if (chartType === 'bar') {
        mainSeriesRef.current = chartRef.current.addSeries(BarSeries, {
          upColor: chartSettings.candleUpColor,
          downColor: chartSettings.candleDownColor,
          lastValueVisible: false,
          priceFormat: commonPriceFormat,
        });
      } else if (chartType === 'columns') {
        mainSeriesRef.current = chartRef.current.addSeries(HistogramSeries, {
          color: '#2962ff',
          lastValueVisible: false,
          priceFormat: commonPriceFormat,
        });
      } else {
        mainSeriesRef.current = chartRef.current.addSeries(BaselineSeries, {
          baseValue: { type: 'price', price: candles[0].close },
          topLineColor: chartSettings.candleUpColor,
          bottomLineColor: chartSettings.candleDownColor,
          lastValueVisible: false,
          priceFormat: commonPriceFormat,
        });
      }

      currentChartTypeRef.current = chartType;
    }

    // Check if symbol, timeframe or chartType changed
    const datasetKey = `${currentSymbol.symbol}_${timeframe}_${chartType}`;
    const isDatasetChanged = datasetKey !== lastFullDatasetKeyRef.current;
    const isTfOrSymChanged =
      prevTimeframeRef.current !== timeframe ||
      prevSymbolRef.current !== currentSymbol.symbol;

    // Incremental vs full setData: ALWAYS update the live active candle every second when dataset key hasn't changed
    const canIncrementalUpdate =
      !isDatasetChanged &&
      !needsNewSeries &&
      prevCandlesLengthRef.current > 0 &&
      (candles.length === prevCandlesLengthRef.current || candles.length === prevCandlesLengthRef.current + 1);

    if (canIncrementalUpdate && mainSeriesRef.current) {
      const lastC = seriesData[seriesData.length - 1];
      const lastVol = candles[candles.length - 1];
      if (chartType === 'line' || chartType === 'area' || chartType === 'baseline') {
        mainSeriesRef.current.update({
          time: lastC.time as UTCTimestamp,
          value: lastC.close,
        });
      } else if (chartType === 'columns') {
        mainSeriesRef.current.update({
          time: lastC.time as UTCTimestamp,
          value: lastC.close,
          color: lastC.close >= lastC.open ? chartSettings.candleUpColor : chartSettings.candleDownColor,
        });
      } else {
        const isUp = lastC.close >= lastC.open;
        mainSeriesRef.current.update({
          time: lastC.time as UTCTimestamp,
          open: lastC.open,
          high: lastC.high,
          low: lastC.low,
          close: lastC.close,
          color: chartType === 'hollowCandles' ? (isUp ? 'transparent' : downColor) : (isUp ? upColor : downColor),
          borderColor: isUp ? borderUp : borderDown,
          wickColor: isUp ? wickUp : wickDown,
        });
      }

      const isUpNow = lastC.close >= (lastC.open ?? lastC.close);
      const liveColor = isUpNow ? upColor : downColor;
      if (lastPriceLineColorRef.current !== liveColor) {
        lastPriceLineColorRef.current = liveColor;
        mainSeriesRef.current.applyOptions({ priceLineColor: liveColor });
      }

      if (volumeSeriesRef.current && chartSettings.showVolume && lastVol) {
        volumeSeriesRef.current.update({
          time: lastVol.time as UTCTimestamp,
          value: lastVol.volume,
          color:
            lastVol.close >= lastVol.open
              ? 'rgba(8, 153, 129, 0.35)'
              : 'rgba(242, 54, 69, 0.35)',
        });
      }
      prevCandlesLengthRef.current = candles.length;
    } else if (mainSeriesRef.current) {
      if (chartType === 'line' || chartType === 'area' || chartType === 'baseline') {
        mainSeriesRef.current.setData(
          seriesData.map((c) => ({
            time: c.time as UTCTimestamp,
            value: c.close,
          }))
        );
      } else if (chartType === 'columns') {
        mainSeriesRef.current.setData(
          seriesData.map((c) => ({
            time: c.time as UTCTimestamp,
            value: c.close,
            color: c.close >= c.open ? upColor : downColor,
          }))
        );
      } else if (chartType === 'bar') {
        mainSeriesRef.current.setData(
          seriesData.map((c) => ({
            time: c.time as UTCTimestamp,
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
            color: c.close >= c.open ? upColor : downColor,
          }))
        );
      } else {
        mainSeriesRef.current.setData(
          seriesData.map((c) => {
            const isUp = c.close >= c.open;
            return {
              time: c.time as UTCTimestamp,
              open: c.open,
              high: c.high,
              low: c.low,
              close: c.close,
              color: chartType === 'hollowCandles' ? (isUp ? 'transparent' : downColor) : (isUp ? upColor : downColor),
              borderColor: isUp ? borderUp : borderDown,
              wickColor: isUp ? wickUp : wickDown,
            };
          })
        );
      }

      if (volumeSeriesRef.current && chartSettings.showVolume) {
        volumeSeriesRef.current.setData(
          candles.map((c) => ({
            time: c.time as UTCTimestamp,
            value: c.volume,
            color:
              c.close >= c.open
                ? 'rgba(8, 153, 129, 0.35)'
                : 'rgba(242, 54, 69, 0.35)',
          }))
        );
      }

      if (isTfOrSymChanged && seriesData.length > 0) {
        const rangeKey = `${currentSymbol.symbol}_${timeframe}`;
        const savedRange = savedRangesRef.current[rangeKey];
        restoringRangeRef.current = true;
        prevTimeframeRef.current = timeframe;
        prevSymbolRef.current = currentSymbol.symbol;

        const applySavedOrDefaultViewport = () => {
          if (!chartRef.current) {
            restoringRangeRef.current = false;
            return;
          }
          if (
            savedRange &&
            typeof savedRange.from === 'number' &&
            typeof savedRange.to === 'number' &&
            isFinite(savedRange.from) &&
            isFinite(savedRange.to) &&
            savedRange.from < seriesData.length - 2
          ) {
            chartRef.current.timeScale().setVisibleLogicalRange({
              from: savedRange.from,
              to: savedRange.to,
            });
            if (
              savedRange.autoScale === false &&
              typeof savedRange.priceFrom === 'number' &&
              typeof savedRange.priceTo === 'number' &&
              isFinite(savedRange.priceFrom) &&
              isFinite(savedRange.priceTo) &&
              savedRange.priceTo > savedRange.priceFrom
            ) {
              chartRef.current.priceScale('right').applyOptions({ autoScale: false });
              chartRef.current.priceScale('right').setVisibleRange({
                from: savedRange.priceFrom,
                to: savedRange.priceTo,
              });
            } else {
              centerPriceScaleOnRange(savedRange.from, Math.min(seriesData.length - 1, savedRange.to), false);
            }
            window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: false }));
          } else {
            const visibleBars = isMobileView ? 65 : 120;
            const rightPad = isMobileView ? 4 : 6;
            const fromIdx = seriesData.length > visibleBars ? seriesData.length - visibleBars : 0;
            if (seriesData.length > visibleBars) {
              chartRef.current.timeScale().setVisibleLogicalRange({
                from: fromIdx,
                to: seriesData.length + rightPad,
              });
            } else {
              chartRef.current.timeScale().setVisibleLogicalRange({
                from: -2,
                to: seriesData.length + rightPad,
              });
            }
            centerPriceScaleOnRange(fromIdx, seriesData.length - 1, false);
            window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: false }));
          }
          committedRangeKeyRef.current = rangeKey;
          setRangeRevision((r) => (r + 1) % 1000000);
          window.setTimeout(() => {
            restoringRangeRef.current = false;
          }, 120);
        };

        requestAnimationFrame(() => {
          requestAnimationFrame(applySavedOrDefaultViewport);
        });
      }

      lastFullDatasetKeyRef.current = datasetKey;
      // Trigger drawing overlay sync with newly rendered candles
      setRangeRevision((r) => (r + 1) % 1000000);
      prevCandlesLengthRef.current = candles.length;
    }

    // Set legend OHLC
    const last = candles[candles.length - 1];
    if (last) {
      const chg = last.close - last.open;
      setLegendOHLC({
        open: last.open,
        high: last.high,
        low: last.low,
        close: last.close,
        change: chg,
        changePct: (chg / (last.open || 1)) * 100,
        volume: last.volume,
      });
    }
  }, [
    chartType,
    candles,
    timeframe,
    currentSymbol.symbol,
    chartSettings.candleUpColor,
    chartSettings.candleDownColor,
    chartSettings.showVolume,
  ]);

  // Update Compare Overlay Series
  useEffect(() => {
    if (!chartRef.current) return;

    if (compareSeriesRef.current) {
      try {
        chartRef.current.removeSeries(compareSeriesRef.current);
      } catch {
        // ignore
      }
      compareSeriesRef.current = null;
    }

    if (compareCandles && compareCandles.length > 0 && compareSymbolName) {
      const compSeries = chartRef.current.addSeries(LineSeries, {
        color: compareColor,
        lineWidth: 2,
        title: compareSymbolName,
      });
      compSeries.setData(
        compareCandles.map((c) => ({
          time: c.time as UTCTimestamp,
          value: c.close,
        }))
      );
      compareSeriesRef.current = compSeries;
    }
  }, [compareCandles, compareSymbolName, compareColor]);

  // Update Overlaid Indicators (SMA, EMA, WMA, VWAP, Bollinger Bands, Supertrend, Donchian, Keltner)
  useEffect(() => {
    if (!chartRef.current || candles.length === 0) return;

    const indKey = `${timeframe}_${chartSettings.showIndicatorLastValueLabels}_${isMobileView}_${JSON.stringify(activeIndicators)}`;
    const firstTime = candles[0]?.time;
    if (
      candles.length === prevIndCandlesLenRef.current &&
      firstTime === prevIndFirstTimeRef.current &&
      indKey === prevIndKeyRef.current &&
      indicatorSeriesMap.current.size > 0
    ) {
      return;
    }
    prevIndKeyRef.current = indKey;
    prevIndCandlesLenRef.current = candles.length;
    prevIndFirstTimeRef.current = firstTime;

    indicatorSeriesMap.current.forEach((seriesList) => {
      seriesList.forEach((s) => {
        try {
          chartRef.current?.removeSeries(s);
        } catch {
          // ignore
        }
      });
    });
    indicatorSeriesMap.current.clear();

    const mainIndicators = activeIndicators.filter((i) => i.pane === 'main' && i.visible);
    const showIndScaleLabels = chartSettings.showIndicatorLastValueLabels !== false;

    const latestClose = candles.length > 0 ? candles[candles.length - 1].close : currentSymbol.price || 1;
    const autoDigits =
      latestClose >= 1000 ? 2 : latestClose >= 1 ? 3 : latestClose >= 0.01 ? 5 : 6;
    const effectiveDigits =
      chartSettings.precision === 'auto' || chartSettings.precision === undefined
        ? autoDigits
        : Number(chartSettings.precision) || autoDigits;

    const indPriceFormat =
      currentSymbol.quoteAsset === '%'
        ? {
            type: 'custom' as const,
            minMove: 1 / Math.pow(10, effectiveDigits),
            formatter: (p: number) => `${p.toFixed(effectiveDigits)}%`,
          }
        : currentSymbol.quoteAsset === 'B'
        ? {
            type: 'custom' as const,
            minMove: 0.01,
            formatter: (p: number) => (p >= 1000 ? `${(p / 1000).toFixed(2)}T` : `${p.toFixed(2)}B`),
          }
        : {
            type: 'price' as const,
            precision: effectiveDigits,
            minMove: 1 / Math.pow(10, effectiveDigits),
          };

    const toLwStyle = (st?: string) =>
      st === 'dashed' ? LineStyle.Dashed : st === 'dotted' ? LineStyle.Dotted : LineStyle.Solid;

    const toRgba = (hex: string, alpha: number) => {
      const clean = (hex || '#2962ff').replace('#', '');
      const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
      const num = parseInt(full, 16);
      if (isNaN(num)) return `rgba(41, 98, 255, ${alpha})`;
      return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
    };

    const createMainPlotSeries = (
      ind: IndicatorConfig,
      title: string,
      color: string,
      lwWidth: any,
      lwStyle: LineStyle,
      isIndLabelVisible: boolean,
      isIndPriceLineVisible: boolean
    ) => {
      if (ind.gradientEnabled || ind.plotStyle === 'area') {
        return chartRef.current!.addSeries(AreaSeries, {
          lineColor: color,
          topColor: toRgba(ind.gradientTopColor || color, ind.gradientOpacity ?? 0.35),
          bottomColor: toRgba(ind.gradientBottomColor || color, 0.02),
          lineWidth: lwWidth,
          lineStyle: lwStyle,
          title,
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
          priceScaleId: 'right',
          priceFormat: indPriceFormat,
        });
      }
      return chartRef.current!.addSeries(LineSeries, {
        color,
        lineWidth: lwWidth,
        lineStyle: lwStyle,
        lineType: ind.plotStyle === 'stepline' ? 1 : 0,
        title,
        lastValueVisible: isIndLabelVisible,
        priceLineVisible: isIndPriceLineVisible,
        priceScaleId: 'right',
        priceFormat: indPriceFormat,
      });
    };

    mainIndicators.forEach((ind) => {
      const isIndLabelVisible =
        showIndScaleLabels &&
        ind.showPriceScaleLabel !== false &&
        ind.showLabelsOnPriceScale !== false;
      const showAxisTitle = !isMobileView && isIndLabelVisible;
      const isIndPriceLineVisible = ind.showPriceLine ?? false;
      const lwWidth = (ind.lineWidth as any) || 2;
      const lwStyle = toLwStyle(ind.lineStyle);

      if (ind.type === 'SMA') {
        const smaSeries = createMainPlotSeries(
          ind,
          showAxisTitle ? `SMA ${ind.period}` : '',
          ind.color,
          lwWidth,
          lwStyle,
          isIndLabelVisible,
          isIndPriceLineVisible
        );
        const smaData = calculateSMA(candles, ind.period ?? 20, ind.source || 'close');
        smaSeries.setData(smaData.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
        indicatorSeriesMap.current.set(ind.id, [smaSeries]);
      } else if (ind.type === 'EMA') {
        const emaSeries = createMainPlotSeries(
          ind,
          showAxisTitle ? `EMA ${ind.period}` : '',
          ind.color,
          lwWidth,
          lwStyle,
          isIndLabelVisible,
          isIndPriceLineVisible
        );
        const emaData = calculateEMA(candles, ind.period ?? 20, ind.source || 'close');
        emaSeries.setData(emaData.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
        indicatorSeriesMap.current.set(ind.id, [emaSeries]);
      } else if (ind.type === 'WMA') {
        const wmaSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.color,
          lineWidth: lwWidth,
          lineStyle: lwStyle,
          title: showAxisTitle ? `WMA ${ind.period}` : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
        });
        const wmaData = calculateWMA(candles, ind.period ?? 20, ind.source || 'close');
        wmaSeries.setData(wmaData.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
        indicatorSeriesMap.current.set(ind.id, [wmaSeries]);
      } else if (ind.type === 'DEMA' || ind.type === 'TEMA' || ind.type === 'HMA' || ind.type === 'LSMA') {
        const maSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.color,
          lineWidth: lwWidth,
          lineStyle: lwStyle,
          title: showAxisTitle ? `${ind.type} ${ind.period ?? 9}` : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
        });
        const src = ind.source || 'close';
        const data =
          ind.type === 'DEMA'
            ? calculateDEMA(candles, ind.period ?? 9, src)
            : ind.type === 'TEMA'
            ? calculateTEMA(candles, ind.period ?? 9, src)
            : ind.type === 'HMA'
            ? calculateHMA(candles, ind.period ?? 9, src)
            : calculateLSMA(candles, ind.period ?? 25, src);
        maSeries.setData(data.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
        indicatorSeriesMap.current.set(ind.id, [maSeries]);
      } else if (ind.type === 'MultiMA') {
        const lines = ind.maLines || DEFAULT_MULTI_MA_LINES;
        const createdSeries: ISeriesApi<any>[] = [];
        lines.forEach((line) => {
          if (!line.enabled) return;
          const s = chartRef.current!.addSeries(LineSeries, {
            color: line.color,
            lineWidth: (line.lineWidth as any) || 2,
            lineStyle: toLwStyle(line.lineStyle),
            title: showAxisTitle ? `${line.kind} ${line.period}` : '',
            lastValueVisible: !isMobileView && isIndLabelVisible,
            priceLineVisible: isIndPriceLineVisible,
            priceScaleId: 'right',
            priceFormat: indPriceFormat,
          });
          const data =
            line.kind === 'SMA'
              ? calculateSMA(candles, line.period, line.source || 'close')
              : calculateEMA(candles, line.period, line.source || 'close');
          s.setData(data.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
          createdSeries.push(s);
        });
        indicatorSeriesMap.current.set(ind.id, createdSeries);
      } else if (ind.type === 'PivotPoints') {
        const piv = calculatePivotPoints(candles, ind.period ?? 24);
        if (piv && candles.length >= 2) {
          const startTime = candles[Math.max(0, candles.length - (ind.period ?? 24))].time as UTCTimestamp;
          const endTime = candles[candles.length - 1].time as UTCTimestamp;
          const makeHoriz = (val: number, col: string, label: string) => {
            const s = chartRef.current!.addSeries(LineSeries, {
              color: col,
              lineWidth: 1,
              lineStyle: LineStyle.Dashed,
              title: isIndLabelVisible ? label : '',
              lastValueVisible: isIndLabelVisible,
              priceLineVisible: false,
              priceScaleId: 'right',
              priceFormat: indPriceFormat,
            });
            s.setData([
              { time: startTime, value: val },
              { time: endTime, value: val },
            ]);
            return s;
          };
          indicatorSeriesMap.current.set(ind.id, [
            makeHoriz(piv.p, ind.color || '#ff9800', 'P'),
            makeHoriz(piv.r1, ind.upperColor || '#26a69a', 'R1'),
            makeHoriz(piv.s1, ind.lowerColor || '#ef5350', 'S1'),
            makeHoriz(piv.r2, ind.upperColor || '#26a69a', 'R2'),
            makeHoriz(piv.s2, ind.lowerColor || '#ef5350', 'S2'),
          ]);
        }
      } else if (ind.type === 'ZigZag') {
        const zzData = calculateZigZag(candles, ind.multiplier ?? 5, ind.period ?? 10);
        const zzSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.color || '#2962ff',
          lineWidth: lwWidth,
          lineStyle: lwStyle,
          title: isIndLabelVisible ? 'ZigZag' : '',
          lastValueVisible: false,
          priceLineVisible: false,
          priceScaleId: 'right',
          priceFormat: indPriceFormat,
        });
        zzSeries.setData(zzData.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
        indicatorSeriesMap.current.set(ind.id, [zzSeries]);
      } else if (ind.type === 'VWAP') {
        const vwapSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.color,
          lineWidth: lwWidth,
          lineStyle: lwStyle,
          title: isIndLabelVisible ? 'VWAP' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
          priceScaleId: 'right',
          priceFormat: indPriceFormat,
        });
        const vwapData = calculateVWAP(candles, ind.source || 'hlc3');
        vwapSeries.setData(vwapData.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
        indicatorSeriesMap.current.set(ind.id, [vwapSeries]);
      } else if (ind.type === 'BollingerBands') {
        const bbData = calculateBollingerBands(candles, ind.period ?? 20, ind.stdDev ?? 2, ind.source || 'close');
        const upper = chartRef.current!.addSeries(LineSeries, {
          color: ind.upperColor || ind.color || '#2962ff',
          lineWidth: (ind.lineWidth as any) || 1,
          lineStyle: lwStyle,
          title: isIndLabelVisible ? 'BB Upper' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
          priceScaleId: 'right',
          priceFormat: indPriceFormat,
        });
        const mid = chartRef.current!.addSeries(LineSeries, {
          color: ind.color || '#2962ff',
          lineWidth: (ind.lineWidth as any) || 1,
          title: isIndLabelVisible ? 'BB Basis' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
          priceScaleId: 'right',
          priceFormat: indPriceFormat,
        });
        const lower = chartRef.current!.addSeries(LineSeries, {
          color: ind.lowerColor || ind.color || '#2962ff',
          lineWidth: (ind.lineWidth as any) || 1,
          lineStyle: lwStyle,
          title: isIndLabelVisible ? 'BB Lower' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
          priceScaleId: 'right',
          priceFormat: indPriceFormat,
        });

        upper.setData(bbData.map((d) => ({ time: d.time as UTCTimestamp, value: d.upper })));
        mid.setData(bbData.map((d) => ({ time: d.time as UTCTimestamp, value: d.middle })));
        lower.setData(bbData.map((d) => ({ time: d.time as UTCTimestamp, value: d.lower })));

        indicatorSeriesMap.current.set(ind.id, [upper, mid, lower]);
      } else if (ind.type === 'Supertrend') {
        const stData = calculateSupertrend(candles, ind.period ?? 10, ind.multiplier ?? 3);
        const stSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.upperColor || ind.color || '#089981',
          lineWidth: lwWidth,
          lineStyle: lwStyle,
          title: isIndLabelVisible ? 'Supertrend' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
          priceScaleId: 'right',
          priceFormat: indPriceFormat,
        });
        const candleCloseMap = new Map(candles.map((c) => [c.time, c.close]));
        stSeries.setData(
          stData.map((d) => {
            const cClose = candleCloseMap.get(d.time);
            const isBull = cClose !== undefined ? cClose >= d.value : true;
            return {
              time: d.time as UTCTimestamp,
              value: d.value,
              color: isBull ? ind.upperColor || '#089981' : ind.lowerColor || '#f23645',
            };
          })
        );
        indicatorSeriesMap.current.set(ind.id, [stSeries]);
      } else if (ind.type === 'DonchianChannels') {
        const dcData = calculateDonchianChannels(candles, ind.period ?? 20);
        const upper = chartRef.current!.addSeries(LineSeries, { color: ind.upperColor || '#2962ff', lineWidth: (ind.lineWidth as any) || 1, lastValueVisible: isIndLabelVisible, priceLineVisible: isIndPriceLineVisible });
        const mid = chartRef.current!.addSeries(LineSeries, { color: ind.color || '#2962ff', lineWidth: (ind.lineWidth as any) || 1, lineStyle: LineStyle.Dashed, lastValueVisible: isIndLabelVisible, priceLineVisible: isIndPriceLineVisible });
        const lower = chartRef.current!.addSeries(LineSeries, { color: ind.lowerColor || '#2962ff', lineWidth: (ind.lineWidth as any) || 1, lastValueVisible: isIndLabelVisible, priceLineVisible: isIndPriceLineVisible });

        upper.setData(dcData.map((d) => ({ time: d.time as UTCTimestamp, value: d.upper })));
        mid.setData(dcData.map((d) => ({ time: d.time as UTCTimestamp, value: d.middle })));
        lower.setData(dcData.map((d) => ({ time: d.time as UTCTimestamp, value: d.lower })));
        indicatorSeriesMap.current.set(ind.id, [upper, mid, lower]);
      } else if (ind.type === 'KeltnerChannels') {
        const kcData = calculateKeltnerChannels(candles, ind.period ?? 20, ind.multiplier ?? 2);
        const upper = chartRef.current!.addSeries(LineSeries, { color: ind.upperColor || '#ffa726', lineWidth: (ind.lineWidth as any) || 1, lastValueVisible: isIndLabelVisible, priceLineVisible: isIndPriceLineVisible });
        const mid = chartRef.current!.addSeries(LineSeries, { color: ind.color || '#ffa726', lineWidth: (ind.lineWidth as any) || 1, lastValueVisible: isIndLabelVisible, priceLineVisible: isIndPriceLineVisible });
        const lower = chartRef.current!.addSeries(LineSeries, { color: ind.lowerColor || '#ffa726', lineWidth: (ind.lineWidth as any) || 1, lastValueVisible: isIndLabelVisible, priceLineVisible: isIndPriceLineVisible });

        upper.setData(kcData.map((d) => ({ time: d.time as UTCTimestamp, value: d.upper })));
        mid.setData(kcData.map((d) => ({ time: d.time as UTCTimestamp, value: d.middle })));
        lower.setData(kcData.map((d) => ({ time: d.time as UTCTimestamp, value: d.lower })));
        indicatorSeriesMap.current.set(ind.id, [upper, mid, lower]);
      } else if (ind.type === 'ParabolicSAR') {
        const sarData = calculateParabolicSAR(
          candles,
          ind.sarStart ?? 0.02,
          ind.sarIncrement ?? 0.02,
          ind.sarMax ?? 0.2
        );
        const sarSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.color || '#2962ff',
          lineWidth: lwWidth,
          lineStyle: LineStyle.Dotted,
          title: isIndLabelVisible ? 'SAR' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: isIndPriceLineVisible,
        });
        sarSeries.setData(sarData.map((d) => ({ time: d.time as UTCTimestamp, value: d.value })));
        indicatorSeriesMap.current.set(ind.id, [sarSeries]);
      } else if (ind.type === 'IchimokuCloud') {
        const ichiData = calculateIchimokuCloud(
          candles,
          ind.tenkanPeriod ?? 9,
          ind.kijunPeriod ?? 26,
          ind.senkouBPeriod ?? 52,
          ind.displacement ?? 26
        );
        const convSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.color || '#2962ff',
          lineWidth: (ind.lineWidth as any) || 1,
          title: isIndLabelVisible ? 'Tenkan' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: false,
        });
        const baseSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.signalColor || '#b71c1c',
          lineWidth: (ind.lineWidth as any) || 1,
          title: isIndLabelVisible ? 'Kijun' : '',
          lastValueVisible: isIndLabelVisible,
          priceLineVisible: false,
        });
        const laggingSeries = chartRef.current!.addSeries(LineSeries, {
          color: '#43a047',
          lineWidth: 1,
          title: isIndLabelVisible ? 'Chikou' : '',
          lastValueVisible: false,
          priceLineVisible: false,
        });
        const spanASeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.upperColor || '#26a69a',
          lineWidth: 1,
          lastValueVisible: false,
          priceLineVisible: false,
        });
        const spanBSeries = chartRef.current!.addSeries(LineSeries, {
          color: ind.lowerColor || '#ef5350',
          lineWidth: 1,
          lastValueVisible: false,
          priceLineVisible: false,
        });
        convSeries.setData(ichiData.filter((d) => d.conversion !== null).map((d) => ({ time: d.time as UTCTimestamp, value: d.conversion! })));
        baseSeries.setData(ichiData.filter((d) => d.base !== null).map((d) => ({ time: d.time as UTCTimestamp, value: d.base! })));
        laggingSeries.setData(ichiData.filter((d) => d.lagging !== null).map((d) => ({ time: d.time as UTCTimestamp, value: d.lagging! })));
        spanASeries.setData(ichiData.filter((d) => d.spanA !== null).map((d) => ({ time: d.time as UTCTimestamp, value: d.spanA! })));
        spanBSeries.setData(ichiData.filter((d) => d.spanB !== null).map((d) => ({ time: d.time as UTCTimestamp, value: d.spanB! })));
        indicatorSeriesMap.current.set(ind.id, [convSeries, baseSeries, laggingSeries, spanASeries, spanBSeries]);
      }
    });
  }, [activeIndicators, candles, timeframe, chartType, chartSettings.precision, currentSymbol.symbol, chartSettings.showIndicatorLastValueLabels, isMobileView]);

  // Helper to convert drawing Point to Screen coordinates
  const toScreenPoint = (p: Point): { x: number; y: number } => {
    let x = p.x;
    let y = p.y;
    if (chartRef.current && mainSeriesRef.current) {
      try {
        if (p.time !== undefined) {
          const sx = timeToScreenCoordinate(p.time, chartRef.current, candles);
          if (sx !== null && !isNaN(sx)) x = sx;
        } else if (p.logical !== undefined) {
          const sx = safeLogicalToCoordinate(p.logical, chartRef.current);
          if (sx !== null && !isNaN(sx)) x = sx;
        }
        if (p.price !== undefined) {
          const sy = mainSeriesRef.current.priceToCoordinate(p.price);
          if (sy !== null && !isNaN(sy)) y = sy;
        }
      } catch {}
    }
    return { x, y };
  };

  const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number): number => {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  };

  const getDrawingDistance = (d: DrawingElement, cx: number, cy: number): number => {
    if (!d.points || d.points.length === 0) return 9999;
    const sp = d.points.map(toScreenPoint);
    const p1 = sp[0];
    const p2 = sp[1] || sp[0];

    switch (d.tool) {
      case 'trendline':
      case 'info_line':
      case 'ray':
      case 'extended_line':
        return distToSegment(cx, cy, p1.x, p1.y, p2.x, p2.y);
      case 'horizontal':
        return Math.abs(cy - p1.y);
      case 'horizontal_ray':
        return cx >= p1.x - 5 ? Math.abs(cy - p1.y) : 9999;
      case 'vertical':
        return Math.abs(cx - p1.x);
      case 'rectangle':
      case 'price_range':
      case 'date_price_range':
      case 'date_range':
      case 'measure':
      case 'gann_box': {
        const left = Math.min(p1.x, p2.x);
        const right = Math.max(p1.x, p2.x);
        const top = Math.min(p1.y, p2.y);
        const bottom = Math.max(p1.y, p2.y);
        if (cx >= left - 6 && cx <= right + 6 && cy >= top - 6 && cy <= bottom + 6) {
          return 0;
        }
        return Math.min(
          distToSegment(cx, cy, left, top, right, top),
          distToSegment(cx, cy, right, top, right, bottom),
          distToSegment(cx, cy, right, bottom, left, bottom),
          distToSegment(cx, cy, left, bottom, left, top)
        );
      }
      case 'fixed_range_volume_profile': {
        const opts = mergeFrvpOptions(d.extraData);
        const left = Math.min(p1.x, p2.x);
        const rawRight = Math.max(p1.x, p2.x, left + 24);
        const svgWidth = chartContainerRef.current?.clientWidth || 1200;
        const right = opts.extendRight ? Math.max(rawRight, svgWidth - 65) : rawRight;
        const t1 = d.points[0]?.time ?? 0;
        const t2 = (d.points[1] || d.points[0])?.time ?? t1;
        const vp = calculateFixedRangeVolumeProfile(candles, t1, t2, opts);
        let top = Math.min(p1.y, p2.y);
        let bottom = Math.max(p1.y, p2.y);
        if (vp && mainSeriesRef.current) {
          try {
            const ty = mainSeriesRef.current.priceToCoordinate(vp.rangeHigh);
            const by = mainSeriesRef.current.priceToCoordinate(vp.rangeLow);
            if (ty !== null && !isNaN(ty)) top = Math.min(ty, by ?? ty);
            if (by !== null && !isNaN(by)) bottom = Math.max(by, ty ?? by);
          } catch {}
        }
        if (Math.abs(bottom - top) < 20) {
          top -= 20;
          bottom += 20;
        }
        if (cx >= left - 8 && cx <= right + 8 && cy >= top - 8 && cy <= bottom + 8) {
          return 0;
        }
        return Math.min(
          distToSegment(cx, cy, left, top, right, top),
          distToSegment(cx, cy, right, top, right, bottom),
          distToSegment(cx, cy, right, bottom, left, bottom),
          distToSegment(cx, cy, left, bottom, left, top)
        );
      }
      case 'long_position':
      case 'short_position': {
        const p3 = sp[2] || p2;
        const left = Math.min(p1.x, p2.x);
        const right = Math.max(p1.x, p2.x, left + 40);
        const top = Math.min(p1.y, p2.y, p3.y);
        const bottom = Math.max(p1.y, p2.y, p3.y);
        if (cx >= left - 6 && cx <= right + 6 && cy >= top - 6 && cy <= bottom + 6) {
          return 0;
        }
        return Math.min(
          distToSegment(cx, cy, left, top, right, top),
          distToSegment(cx, cy, right, top, right, bottom),
          distToSegment(cx, cy, right, bottom, left, bottom),
          distToSegment(cx, cy, left, bottom, left, top)
        );
      }
      case 'path':
      case 'brush':
      case 'highlighter':
      case 'head_and_shoulders':
      case 'triangle': {
        if (sp.length === 1) return Math.hypot(cx - p1.x, cy - p1.y);
        let minDist = 9999;
        for (let i = 0; i < sp.length - 1; i++) {
          minDist = Math.min(minDist, distToSegment(cx, cy, sp[i].x, sp[i].y, sp[i + 1].x, sp[i + 1].y));
        }
        return minDist;
      }
      case 'curve': {
        const p3 = sp[2] || { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const ctrl = {
          x: 2 * p3.x - 0.5 * (p1.x + p2.x),
          y: 2 * p3.y - 0.5 * (p1.y + p2.y),
        };
        let minDist = 9999;
        let prev = p1;
        for (let i = 1; i <= 16; i++) {
          const t = i / 16;
          const u = 1 - t;
          const pt = {
            x: u * u * p1.x + 2 * u * t * ctrl.x + t * t * p2.x,
            y: u * u * p1.y + 2 * u * t * ctrl.y + t * t * p2.y,
          };
          minDist = Math.min(minDist, distToSegment(cx, cy, prev.x, prev.y, pt.x, pt.y));
          prev = pt;
        }
        return minDist;
      }
      case 'circle': {
        const center = p1;
        const radius = Math.hypot(p2.x - p1.x, p2.y - p1.y);
        return Math.abs(Math.hypot(cx - center.x, cy - center.y) - radius);
      }
      case 'fibonacci': {
        const topY = Math.min(p1.y, p2.y);
        const bottomY = Math.max(p1.y, p2.y);
        const height = bottomY - topY;
        const left = Math.min(p1.x, p2.x);
        const right = Math.max(p1.x, p2.x, left + 200);
        if (cx < left - 15 || cx > right + 15) return 9999;
        const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1.0];
        let minDist = 9999;
        for (const fib of FIB_LEVELS) {
          const y = topY + height * fib;
          const dY = Math.abs(cy - y);
          if (dY < minDist) minDist = dY;
        }
        return minDist;
      }
      default:
        return Math.hypot(cx - p1.x, cy - p1.y);
    }
  };

  // Delete / Backspace removes currently selected indicator
  useEffect(() => {
    if (!selectedIndicatorId) return;
    if (!activeIndicators.some((i) => i.id === selectedIndicatorId)) {
      setSelectedIndicatorId(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !selectedDrawingId) {
        e.preventDefault();
        onRemoveIndicator?.(selectedIndicatorId);
        setSelectedIndicatorId(null);
      } else if (e.key === 'Escape') {
        setSelectedIndicatorId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndicatorId, selectedDrawingId, activeIndicators, onRemoveIndicator]);

  const getIndicatorSeriesArrays = (ind: IndicatorConfig): IndicatorPoint[][] => {
    if (candles.length === 0) return [];
    const src = ind.source || 'close';
    switch (ind.type) {
      case 'SMA':
        return [calculateSMA(candles, ind.period ?? 20, src)];
      case 'EMA':
        return [calculateEMA(candles, ind.period ?? 20, src)];
      case 'WMA':
        return [calculateWMA(candles, ind.period ?? 20, src)];
      case 'DEMA':
        return [calculateDEMA(candles, ind.period ?? 9, src)];
      case 'TEMA':
        return [calculateTEMA(candles, ind.period ?? 9, src)];
      case 'HMA':
        return [calculateHMA(candles, ind.period ?? 9, src)];
      case 'LSMA':
        return [calculateLSMA(candles, ind.period ?? 25, src)];
      case 'MultiMA': {
        const lines = ind.maLines || DEFAULT_MULTI_MA_LINES;
        return lines
          .filter((l) => l.enabled)
          .map((l) =>
            l.kind === 'SMA'
              ? calculateSMA(candles, l.period, l.source || 'close')
              : calculateEMA(candles, l.period, l.source || 'close')
          );
      }
      case 'ZigZag':
        return [calculateZigZag(candles, ind.multiplier ?? 5, ind.period ?? 10)];
      case 'PivotPoints': {
        const piv = calculatePivotPoints(candles, ind.period ?? 24);
        if (!piv || candles.length < 2) return [];
        const t1 = candles[Math.max(0, candles.length - (ind.period ?? 24))].time;
        const t2 = candles[candles.length - 1].time;
        return [
          [{ time: t1, value: piv.p }, { time: t2, value: piv.p }],
          [{ time: t1, value: piv.r1 }, { time: t2, value: piv.r1 }],
          [{ time: t1, value: piv.s1 }, { time: t2, value: piv.s1 }],
        ];
      }
      case 'VWAP':
        return [calculateVWAP(candles, ind.source || 'hlc3')];
      case 'Supertrend':
        return [calculateSupertrend(candles, ind.period ?? 10, ind.multiplier ?? 3)];
      case 'ParabolicSAR':
        return [
          calculateParabolicSAR(
            candles,
            ind.sarStart ?? 0.02,
            ind.sarIncrement ?? 0.02,
            ind.sarMax ?? 0.2
          ),
        ];
      case 'BollingerBands': {
        const bb = calculateBollingerBands(candles, ind.period ?? 20, ind.stdDev ?? 2, src);
        return [
          bb.map((d) => ({ time: d.time, value: d.upper })),
          bb.map((d) => ({ time: d.time, value: d.middle })),
          bb.map((d) => ({ time: d.time, value: d.lower })),
        ];
      }
      case 'DonchianChannels': {
        const dc = calculateDonchianChannels(candles, ind.period ?? 20);
        return [
          dc.map((d) => ({ time: d.time, value: d.upper })),
          dc.map((d) => ({ time: d.time, value: d.middle })),
          dc.map((d) => ({ time: d.time, value: d.lower })),
        ];
      }
      case 'KeltnerChannels': {
        const kc = calculateKeltnerChannels(candles, ind.period ?? 20, ind.multiplier ?? 2);
        return [
          kc.map((d) => ({ time: d.time, value: d.upper })),
          kc.map((d) => ({ time: d.time, value: d.middle })),
          kc.map((d) => ({ time: d.time, value: d.lower })),
        ];
      }
      case 'IchimokuCloud': {
        const ichi = calculateIchimokuCloud(
          candles,
          ind.tenkanPeriod ?? 9,
          ind.kijunPeriod ?? 26,
          ind.senkouBPeriod ?? 52
        );
        return [
          ichi.filter((d) => d.conversion !== null).map((d) => ({ time: d.time, value: d.conversion! })),
          ichi.filter((d) => d.base !== null).map((d) => ({ time: d.time, value: d.base! })),
          ichi.filter((d) => d.spanA !== null).map((d) => ({ time: d.time, value: d.spanA! })),
          ichi.filter((d) => d.spanB !== null).map((d) => ({ time: d.time, value: d.spanB! })),
        ];
      }
      default:
        return [];
    }
  };

  const getIndicatorCurveDistance = (ind: IndicatorConfig, cx: number, cy: number): number => {
    if (!chartRef.current || !mainSeriesRef.current || candles.length === 0) return 9999;
    try {
      const seriesArrays = getIndicatorSeriesArrays(ind);
      let bestDist = 9999;
      for (const data of seriesArrays) {
        if (data.length === 0) continue;
        let closestPoint: IndicatorPoint | null = null;
        let minXDiff = 9999;
        for (let i = 0; i < data.length; i++) {
          const sx = chartRef.current.timeScale().timeToCoordinate(data[i].time as any);
          if (sx !== null && !isNaN(sx)) {
            const diff = Math.abs(cx - sx);
            if (diff < minXDiff) {
              minXDiff = diff;
              closestPoint = data[i];
            }
            if (diff > minXDiff && minXDiff < 20) break;
          }
        }
        if (closestPoint && minXDiff <= 25) {
          const sy = mainSeriesRef.current.priceToCoordinate(closestPoint.value);
          if (sy !== null && !isNaN(sy)) {
            const d = Math.hypot(minXDiff, cy - sy);
            if (d < bestDist) bestDist = d;
          }
        }
      }
      return bestDist;
    } catch {}
    return 9999;
  };

  const isClickOnCandle = (cx: number, cy: number): boolean => {
    if (!chartRef.current || !mainSeriesRef.current || candles.length === 0) return false;
    try {
      for (let i = candles.length - 1; i >= Math.max(0, candles.length - 100); i--) {
        const c = candles[i];
        const sx = chartRef.current.timeScale().timeToCoordinate(c.time as any);
        if (sx !== null && !isNaN(sx) && Math.abs(cx - sx) <= 12) {
          const highY = mainSeriesRef.current.priceToCoordinate(c.high);
          const lowY = mainSeriesRef.current.priceToCoordinate(c.low);
          if (highY !== null && lowY !== null) {
            const minY = Math.min(highY, lowY) - 6;
            const maxY = Math.max(highY, lowY) + 6;
            if (cy >= minY && cy <= maxY) return true;
          }
        }
      }
    } catch {}
    return false;
  };

  const handleViewportDoubleAction = (clientX: number, clientY: number) => {
    const rect = chartContainerRef.current?.getBoundingClientRect();
    if (!rect || !chartRef.current || !mainSeriesRef.current) return;
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;
    const scaleWidth = chartRef.current.priceScale('right').width() || 75;

    // 1. Double click/tap on right price scale
    if (clickX >= rect.width - scaleWidth) {
      for (const ind of activeIndicators.filter((i) => i.pane === 'main' && i.visible)) {
        const arrays = getIndicatorSeriesArrays(ind);
        for (const data of arrays) {
          if (data.length > 0) {
            const lastVal = data[data.length - 1].value;
            const tagY = mainSeriesRef.current.priceToCoordinate(lastVal);
            if (tagY !== null && Math.abs(clickY - tagY) <= 18) {
              onConfigureIndicator?.(ind);
              return;
            }
          }
        }
      }
      if (candles.length > 0) {
        const total = candles.length;
        const visibleCount = Math.min(120, Math.max(40, total));
        const rightPad = Math.max(15, Math.round(visibleCount * 0.45));
        const fromIdx = Math.max(0, total - visibleCount);
        chartRef.current?.timeScale().setVisibleLogicalRange({
          from: fromIdx,
          to: total + rightPad,
        });
        centerPriceScaleOnRange(fromIdx, total - 1, false);
      } else {
        chartRef.current?.priceScale('right').applyOptions({ autoScale: false });
        chartRef.current?.timeScale().fitContent();
      }
      window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: false }));
      return;
    }

    // 2. Check if double-clicked/tapped near ANY existing drawing
    for (const d of drawings) {
      if (drawingsHidden) continue;
      const dist = getDrawingDistance(d, clickX, clickY);
      if (dist <= 18) {
        onOpenDrawingSettings?.(d);
        return;
      }
    }

    // 2.5. Check if double-clicked/tapped near ANY visible main-pane indicator curve (EMA, SMA, MultiMA, BB, etc.)
    let hitInd: IndicatorConfig | null = null;
    let bestIndDist = 16;
    for (const ind of activeIndicators.filter((i) => i.pane === 'main' && i.visible)) {
      const dist = getIndicatorCurveDistance(ind, clickX, clickY);
      if (dist <= bestIndDist) {
        bestIndDist = dist;
        hitInd = ind;
      }
    }
    if (hitInd) {
      setSelectedIndicatorId(hitInd.id);
      onConfigureIndicator?.(hitInd);
      return;
    }

    // 3. Chart area double-click -> toggle/collapse subpane indicators (if any) AND center chart stably (autoScale stays OFF)
    if (subIndicators.length > 0) {
      handleToggleSubPanesHidden();
    }
    if (candles.length > 0) {
      const total = candles.length;
      const visibleCount = Math.min(120, Math.max(40, total));
      const rightPad = Math.max(15, Math.round(visibleCount * 0.45));
      const fromIdx = Math.max(0, total - visibleCount);
      chartRef.current.timeScale().setVisibleLogicalRange({
        from: fromIdx,
        to: total + rightPad,
      });
      centerPriceScaleOnRange(fromIdx, total - 1, false);
    } else {
      chartRef.current.priceScale('right').applyOptions({ autoScale: false });
      chartRef.current.timeScale().fitContent();
    }
    window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: false }));
  };

  const viewportDoubleTap = useDoubleTap<HTMLDivElement>((cx, cy) => {
    handleViewportDoubleAction(cx, cy);
  });

  const legendDoubleTap = useDoubleTap<HTMLDivElement>((_cx, _cy, e) => {
    e.stopPropagation();
    onOpenSettings?.('symbol');
  });

  return (
    <div
      ref={containerWrapperRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        position: 'relative',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Main Chart Viewport */}
      <div
        className="tv-chart-viewport"
        style={{
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          position: 'relative',
          minHeight: 80,
          overflow: 'hidden',
          background:
            chartSettings.backgroundType === 'gradient'
              ? `linear-gradient(180deg, ${
                  isDarkMode && (!chartSettings.backgroundColor || chartSettings.backgroundColor === '#131722')
                    ? '#000000'
                    : chartSettings.backgroundColor || (isDarkMode ? '#000000' : '#ffffff')
                } 0%, ${
                  isDarkMode && (!chartSettings.backgroundColor2 || chartSettings.backgroundColor2 === '#1e222d')
                    ? '#07080a'
                    : chartSettings.backgroundColor2 || (isDarkMode ? '#07080a' : '#f0f3fa')
                } 100%)`
              : (isDarkMode && (!chartSettings.backgroundColor || chartSettings.backgroundColor === '#131722')
                  ? '#000000'
                  : chartSettings.backgroundColor || (isDarkMode ? '#000000' : '#ffffff')),
        }}
          onContextMenu={handleViewportContextMenu}
          onMouseMove={handleViewportMouseMove}
          onPointerMove={(e) => {
            if (!replayState?.isActive || !replayState.isSelectingCut) return;
            const rect = chartContainerRef.current?.getBoundingClientRect();
            if (!rect || !chartRef.current || candles.length === 0) return;
            const localX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
            let barIdx = candles.length - 1;
            try {
              const logical = chartRef.current.timeScale().coordinateToLogical(localX);
              if (logical !== null && !isNaN(logical)) {
                barIdx = Math.max(0, Math.min(candles.length - 1, Math.round(logical)));
              }
            } catch {}
            let snapX = localX;
            try {
              const sx = chartRef.current.timeScale().logicalToCoordinate(barIdx as any);
              if (sx !== null && !isNaN(sx)) snapX = sx;
            } catch {}
            setReplayHover({ x: snapX, index: barIdx });
          }}
          onPointerDown={(e) => {
            pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
            if (
              e.target === chartContainerRef.current ||
              (e.target as HTMLElement)?.tagName === 'CANVAS' ||
              Boolean(chartContainerRef.current?.contains(e.target as Node))
            ) {
              setSelectedDrawingId(null);
            }
          }}
          onPointerUp={(e) => {
            if (
              pointerDownPosRef.current &&
              (e.target === chartContainerRef.current ||
                (e.target as HTMLElement)?.tagName === 'CANVAS' ||
                Boolean(chartContainerRef.current?.contains(e.target as Node)))
            ) {
              const moved = Math.hypot(
                e.clientX - pointerDownPosRef.current.x,
                e.clientY - pointerDownPosRef.current.y
              );
              if (moved <= 6) {
                if (replayState?.isActive && replayState.isSelectingCut) {
                  const rect = chartContainerRef.current?.getBoundingClientRect();
                  if (rect && chartRef.current && candles.length > 0) {
                    const localX = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
                    let barIdx = replayHover?.index ?? candles.length - 1;
                    try {
                      const logical = chartRef.current.timeScale().coordinateToLogical(localX);
                      if (logical !== null && !isNaN(logical)) {
                        barIdx = Math.max(0, Math.min(candles.length - 1, Math.round(logical)));
                      }
                    } catch {}
                    onSelectReplayCut?.(barIdx);
                    pointerDownPosRef.current = null;
                    return;
                  }
                }
                const lockedHit = findLockedDrawingNearClient(e.clientX, e.clientY, 16);
                if (lockedHit) {
                  setSelectedDrawingId(lockedHit.id);
                }
              }
            }
            pointerDownPosRef.current = null;
          }}
          onMouseDown={(e) => {
            const rect = chartContainerRef.current?.getBoundingClientRect();
            const scaleWidth = chartRef.current ? chartRef.current.priceScale('right').width() : 75;
            if (rect && e.clientX >= rect.right - scaleWidth) {
              window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: false }));
            }
            if (e.target === chartContainerRef.current || (e.target as HTMLElement)?.tagName === 'CANVAS') {
              if (rect && chartRef.current && mainSeriesRef.current) {
                const clickX = e.clientX - rect.left;
                const clickY = e.clientY - rect.top;
                let hitIndId: string | null = null;
                let bestDist = 14;
                for (const ind of activeIndicators.filter((i) => i.pane === 'main' && i.visible)) {
                  const d = getIndicatorCurveDistance(ind, clickX, clickY);
                  if (d <= bestDist) {
                    bestDist = d;
                    hitIndId = ind.id;
                  }
                }
                setSelectedIndicatorId(hitIndId);
              } else {
                setSelectedIndicatorId(null);
              }
            }
          }}
          onMouseUp={() => {
            window.setTimeout(captureCurrentViewportState, 30);
          }}
          onWheel={() => {
            window.setTimeout(captureCurrentViewportState, 50);
          }}
          onMouseLeave={() => setScaleAddBtn((prev) => ({ ...prev, visible: false }))}
          onDoubleClick={(e) => handleViewportDoubleAction(e.clientX, e.clientY)}
          {...viewportDoubleTap}
        >
        {/* Custom Watermark (3 inches above Symbol Watermark) */}
        {chartSettings.showCustomWatermark && (chartSettings.customWatermarkText || '').trim() && (
          <div
            style={{
              position: 'absolute',
              top: 'max(18px, calc(50% - 3in))',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              fontSize: 'min(5.5vw, 42px)',
              fontWeight: 800,
              color: isDarkMode
                ? `rgba(255, 255, 255, ${chartSettings.customWatermarkOpacity ?? 0.12})`
                : `rgba(0, 0, 0, ${chartSettings.customWatermarkOpacity ?? 0.12})`,
              pointerEvents: 'none',
              zIndex: 1,
              userSelect: 'none',
              letterSpacing: 1.5,
              textAlign: 'center',
              whiteSpace: 'nowrap',
            }}
          >
            {chartSettings.customWatermarkText}
          </div>
        )}

        {/* Watermark in background */}
        {chartSettings.showWatermark && (
          <div
            style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              fontSize: 'min(9vw, 84px)',
              fontWeight: 900,
              color: isDarkMode
                ? `rgba(255, 255, 255, ${chartSettings.watermarkOpacity ?? 0.05})`
                : `rgba(0, 0, 0, ${chartSettings.watermarkOpacity ?? 0.05})`,
              pointerEvents: 'none',
              zIndex: 1,
              userSelect: 'none',
              letterSpacing: 2,
              textAlign: 'center',
            }}
          >
            <div>
              {currentSymbol.symbol}, {timeframe}
            </div>
            <div style={{ fontSize: '0.28em', fontWeight: 600, opacity: 0.78, marginTop: 4 }}>
              {currentSymbol.name || currentSymbol.sector || currentSymbol.exchange}
            </div>
          </div>
        )}

        {/* TradingView OHLC & Indicator Legend (Top-Left) */}
        <div className="tv-chart-legend">
          {isMobileView ? (
            <div className="tv-mobile-legend-clean" {...legendDoubleTap}>
              {chartSettings.showSymbolLabel && (
                <div
                  className="tv-mobile-legend-title"
                  onClick={onOpenSymbolSearch}
                >
                  <SymbolLogo symbol={currentSymbol} size={16} />
                  <span className="tv-mobile-legend-name">
                    {currentSymbol.name ? `${currentSymbol.name} / ${currentSymbol.symbol}` : currentSymbol.symbol}
                  </span>
                </div>
              )}
              {legendOHLC && (
                <div
                  className={`tv-mobile-legend-price ${(legendOHLC.change >= 0) ? 'up' : 'down'}`}
                >
                  <span>{legendOHLC.close.toFixed(effectiveDigits)}</span>
                  <span style={{ marginLeft: 6 }}>
                    {legendOHLC.change >= 0 ? '+' : ''}
                    {legendOHLC.change.toFixed(effectiveDigits)} ({legendOHLC.changePct.toFixed(2)}%)
                  </span>
                </div>
              )}
              {legendOHLC && chartSettings.showOHLC && (
                <div className="tv-mobile-legend-ohlc">
                  <span>O <b>{legendOHLC.open.toFixed(effectiveDigits)}</b></span>
                  <span>H <b>{legendOHLC.high.toFixed(effectiveDigits)}</b></span>
                  <span>L <b>{legendOHLC.low.toFixed(effectiveDigits)}</b></span>
                  <span>
                    C <b className={legendOHLC.change >= 0 ? 'up' : 'down'}>{legendOHLC.close.toFixed(effectiveDigits)}</b>
                  </span>
                  {chartSettings.showVolume && (
                    <span>Vol <b>{legendOHLC.volume >= 1000 ? `${(legendOHLC.volume / 1000).toFixed(2)}K` : legendOHLC.volume.toLocaleString()}</b></span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="tv-legend-main">
            {chartSettings.showSymbolLabel && (
              <>
                <span
                  className="tv-legend-symbol"
                  onClick={onOpenSymbolSearch}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onOpenSettings?.();
                  }}
                  style={{
                    cursor: onOpenSymbolSearch ? 'pointer' : 'default',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                  title="Click to search symbol, Double-click for Candle Settings"
                >
                  <SymbolLogo symbol={currentSymbol} size={18} />
                  <span>{currentSymbol.symbol}</span>
                  <span style={{ opacity: 0.55 }}>·</span>
                  <span>{timeframe}</span>
                  <span style={{ opacity: 0.55 }}>·</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <ExchangeLogo exchange={currentSymbol.exchange} size={13} />
                    <span>{currentSymbol.exchange}</span>
                  </span>
                </span>
                {(() => {
                  const session = getMarketSessionStatus(currentSymbol);
                  return (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '1px 7px',
                        borderRadius: 10,
                        fontSize: 10,
                        fontWeight: 600,
                        backgroundColor: 'rgba(120, 123, 134, 0.14)',
                        color: session.color,
                        border: `1px solid ${session.color}40`,
                        pointerEvents: 'auto',
                        cursor: 'default',
                      }}
                      title={`${session.label} — ${session.detail}`}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          backgroundColor: session.color,
                          display: 'inline-block',
                        }}
                      />
                      <span>{session.label}</span>
                    </span>
                  );
                })()}
              </>
            )}
            {legendOHLC && chartSettings.showOHLC && (
              <div
                className="tv-legend-ohlc"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onOpenSettings?.();
                }}
                title="Double-click for Candle Settings"
              >
                <span className="tv-legend-item">
                  O: <span>{legendOHLC.open.toFixed(effectiveDigits)}</span>
                </span>
                <span className="tv-legend-item">
                  H: <span>{legendOHLC.high.toFixed(effectiveDigits)}</span>
                </span>
                <span className="tv-legend-item">
                  L: <span>{legendOHLC.low.toFixed(effectiveDigits)}</span>
                </span>
                <span className="tv-legend-item">
                  C:{' '}
                  <span className={legendOHLC.change >= 0 ? 'up' : 'down'}>
                    {legendOHLC.close.toFixed(effectiveDigits)}
                  </span>
                </span>
                {chartSettings.showBarChange && (
                  <span
                    className={legendOHLC.change >= 0 ? 'up' : 'down'}
                    style={{ fontWeight: 600 }}
                  >
                    {legendOHLC.change >= 0 ? '+' : ''}
                    {legendOHLC.change.toFixed(effectiveDigits)} (
                    {legendOHLC.changePct.toFixed(2)}%)
                  </span>
                )}
                {chartSettings.showVolume && (
                  <span className="tv-legend-item">
                    Vol: <span>{legendOHLC.volume.toLocaleString()}</span>
                  </span>
                )}
                {sessionHighLow && (
                  <span className="tv-legend-item" style={{ color: '#089981' }} title="Timeframe High">
                    High: <span>{sessionHighLow.high.toFixed(effectiveDigits)}</span>
                  </span>
                )}
                {sessionHighLow && (
                  <span className="tv-legend-item" style={{ color: '#f23645' }} title="Timeframe Low">
                    Low: <span>{sessionHighLow.low.toFixed(effectiveDigits)}</span>
                  </span>
                )}
              </div>
            )}
          </div>
          )}

          {/* Quick Trade Floating Widget (Flows inside Legend) */}
          <div
            className="tv-quick-trade-widget"
            style={{
              pointerEvents: 'all',
              alignSelf: 'flex-start',
              margin: '3px 0',
              display: 'flex',
              alignItems: 'center',
              backgroundColor: 'var(--tv-bg-secondary)',
              border: '1px solid var(--tv-border)',
              borderRadius: 6,
              boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
              overflow: 'hidden',
              userSelect: 'none',
              zIndex: 15,
            }}
          >
            {isQuickTradeOpen ? (
              <div style={{ display: 'flex', alignItems: 'stretch' }}>
                {/* Collapse button */}
                <button
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 18,
                    background: 'var(--tv-bg-tertiary)',
                    border: 'none',
                    borderRight: '1px solid var(--tv-border)',
                    color: 'var(--tv-text-secondary)',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  onClick={() => setIsQuickTradeOpen(false)}
                  title="Collapse Quick Trade"
                >
                  <ChevronUp size={12} />
                </button>

                {/* Sell Button */}
                <button
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '3px 8px',
                    background: 'rgba(242, 54, 69, 0.12)',
                    border: 'none',
                    borderRight: '1px solid var(--tv-border)',
                    cursor: 'pointer',
                    minWidth: 64,
                  }}
                  onClick={() => handleQuickTrade('sell')}
                  title={`Quick Sell ${quickTradeQty} ${currentSymbol.symbol} at market`}
                >
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#f23645' }}>SELL</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--tv-text-primary)' }}>
                    {liveBid.toFixed(effectiveDigits)}
                  </span>
                </button>

                {/* Quantity Stepper */}
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1px 5px',
                    background: 'var(--tv-bg-secondary)',
                    borderRight: '1px solid var(--tv-border)',
                    minWidth: 50,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <button
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--tv-text-secondary)',
                        cursor: 'pointer',
                        padding: 1,
                      }}
                      onClick={() => setQuickTradeQty((q) => Math.max(0.01, +(q - (q >= 1 ? 1 : 0.1)).toFixed(2)))}
                      title="Decrease quantity"
                    >
                      <Minus size={9} />
                    </button>
                    <input
                      type="number"
                      value={quickTradeQty}
                      onChange={(e) => setQuickTradeQty(Math.max(0.001, parseFloat(e.target.value) || 0.1))}
                      style={{
                        width: 34,
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--tv-text-primary)',
                        fontSize: 10,
                        fontWeight: 700,
                        textAlign: 'center',
                        outline: 'none',
                      }}
                    />
                    <button
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--tv-text-secondary)',
                        cursor: 'pointer',
                        padding: 1,
                      }}
                      onClick={() => setQuickTradeQty((q) => +(q + (q >= 1 ? 1 : 0.1)).toFixed(2))}
                      title="Increase quantity"
                    >
                      <Plus size={9} />
                    </button>
                  </div>
                  <span style={{ fontSize: 8, color: 'var(--tv-text-secondary)', letterSpacing: '0.05em' }}>QTY</span>
                </div>

                {/* Buy Button */}
                <button
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '3px 8px',
                    background: 'rgba(8, 153, 129, 0.12)',
                    border: 'none',
                    cursor: 'pointer',
                    minWidth: 64,
                  }}
                  onClick={() => handleQuickTrade('buy')}
                  title={`Quick Buy ${quickTradeQty} ${currentSymbol.symbol} at market`}
                >
                  <span style={{ fontSize: 9, fontWeight: 700, color: '#089981' }}>BUY</span>
                  <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--tv-text-primary)' }}>
                    {liveAsk.toFixed(effectiveDigits)}
                  </span>
                </button>
              </div>
            ) : (
              <button
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 6px',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--tv-text-secondary)',
                  fontSize: 10,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
                onClick={() => setIsQuickTradeOpen(true)}
                title="Expand Quick Trade Panel"
              >
                <Zap size={11} color="var(--tv-accent)" />
                <span>Order</span>
                <ChevronDown size={10} />
              </button>
            )}
          </div>

          {/* Active Overlay Indicators legend with interactive options & collapse dropdown */}
          {chartSettings.showIndicatorTitles && activeIndicators.length > 0 && (
            <div className="tv-legend-indicators">
              {/* Collapse / Expand Dropdown Toggle */}
              <div
                className={isMobileView ? 'tv-mobile-ind-pill' : undefined}
                style={
                  isMobileView
                    ? undefined
                    : {
                        display: 'inline-flex',
                        alignItems: 'center',
                        width: 'fit-content',
                        gap: 4,
                        cursor: 'pointer',
                        padding: '2px 0',
                        userSelect: 'none',
                      }
                }
                onClick={() => setIsIndicatorsCollapsed(!isIndicatorsCollapsed)}
                title={isIndicatorsCollapsed ? 'Expand Indicators Dropdown' : 'Collapse Indicators Dropdown'}
              >
                <ChevronDown
                  size={12}
                  style={{
                    transform: isIndicatorsCollapsed ? 'none' : 'rotate(180deg)',
                    transition: 'transform 0.15s ease',
                    color: 'var(--tv-text-secondary)',
                  }}
                />
                <span style={{ fontSize: 11, fontWeight: 600, color: isMobileView ? 'var(--tv-text-primary)' : 'var(--tv-text-secondary)' }}>
                  {isMobileView ? activeIndicators.length : `Indicators (${activeIndicators.length})`}
                </span>
              </div>

              {!isIndicatorsCollapsed &&
                activeIndicators.map((ind) => (
                  <div
                    key={ind.id}
                    className={`tv-legend-ind-row ${!ind.visible ? 'dimmed' : ''}`}
                    style={{
                      outline: selectedIndicatorId === ind.id ? '1px solid var(--tv-accent)' : undefined,
                      backgroundColor: selectedIndicatorId === ind.id ? 'rgba(41, 98, 255, 0.14)' : undefined,
                      borderRadius: 4,
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDrawingId(null);
                      setSelectedIndicatorId(ind.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onConfigureIndicator?.(ind);
                    }}
                    title="Click to select (Delete to remove) • Double-click for settings"
                  >
                    <div
                      className="tv-ind-dot"
                      style={{ backgroundColor: ind.color || '#2962ff', cursor: 'pointer' }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onConfigureIndicator?.(ind);
                      }}
                    />
                    <span
                      style={{ cursor: 'pointer' }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        onConfigureIndicator?.(ind);
                      }}
                      title="Click to select (Delete to remove) • Double-click for settings"
                    >
                      {ind.name}
                      {ind.pane === 'sub' && (
                        <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>
                          {collapsedPanes[ind.id] ? '(Collapsed)' : '(Sub-pane)'}
                        </span>
                      )}
                    </span>
                    <div className="tv-legend-ind-actions">
                      {ind.pane === 'sub' && (
                        <button
                          className="tv-legend-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleSubPaneCollapse(ind.id);
                          }}
                          title={collapsedPanes[ind.id] ? 'Expand indicator pane' : 'Collapse indicator pane'}
                        >
                          <ChevronDown
                            size={12}
                            style={{
                              transform: collapsedPanes[ind.id] ? 'rotate(-90deg)' : 'none',
                              transition: 'transform 0.15s ease',
                            }}
                          />
                        </button>
                      )}
                      <button
                        className="tv-legend-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleIndicatorVisibility?.(ind.id);
                        }}
                        title={ind.visible ? 'Hide indicator' : 'Show indicator'}
                      >
                        {ind.visible ? <Eye size={12} /> : <EyeOff size={12} />}
                      </button>
                        <button
                          className="tv-legend-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onConfigureIndicator?.(ind);
                          }}
                          title="Indicator Settings"
                        >
                          <Settings size={12} />
                        </button>
                        <button
                          className="tv-legend-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveIndicator?.(ind.id);
                          }}
                          title="Remove Indicator"
                        >
                          <LucideX size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
              {compareSymbolName && (
                <div className="tv-legend-ind-row" style={{ color: compareColor }}>
                  <div className="tv-ind-dot" style={{ backgroundColor: compareColor }} />
                  <span>vs {compareSymbolName}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Trade Flash Notification */}
        {tradeFlashMsg && (
          <div
            style={{
              position: 'absolute',
              top: 115,
              left: 12,
              zIndex: 16,
              padding: '4px 10px',
              backgroundColor: 'var(--tv-bg-secondary)',
              border: '1px solid var(--tv-accent)',
              borderRadius: 4,
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--tv-accent)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
              pointerEvents: 'none',
            }}
          >
            ✓ {tradeFlashMsg}
          </div>
        )}

        {/* TradingView-style unified Last Price + Bar Close Timer & non-overlapping Ask/Bid scale labels */}
        {countdownY !== null && (() => {
          const scaleWidth = chartRef.current ? chartRef.current.priceScale('right').width() : 70;
          const containerHeight = chartContainerRef.current?.clientHeight ?? 400;
          const showLast = chartSettings.showLastPriceLabel !== false;
          const showCd = Boolean(chartSettings.showCountdownTimer && countdown);
          const hasBidAskLabels = Boolean(
            !isNonTradableIndex && chartSettings.showBidAskLines && chartSettings.showBidAskPriceLabels !== false
          );

          if (!showLast && !showCd && !hasBidAskLabels) return null;

          const lastCandle = candles.length > 0 ? candles[candles.length - 1] : null;
          const lastPriceVal = lastCandle ? lastCandle.close : currentSymbol.price;
          const isLastUp = lastCandle ? lastCandle.close >= lastCandle.open : currentSymbol.change24h >= 0;
          const lastBg = isLastUp
            ? (chartSettings.candleUpColor || '#089981')
            : (chartSettings.candleDownColor || '#f23645');

          const formatScalePrice = (val: number) => {
            if (currentSymbol.quoteAsset === '%') return `${val.toFixed(effectiveDigits)}%`;
            if (currentSymbol.quoteAsset === 'B') return val >= 1000 ? `${(val / 1000).toFixed(2)}T` : `${val.toFixed(2)}B`;
            return val.toLocaleString('en-US', {
              minimumFractionDigits: effectiveDigits,
              maximumFractionDigits: effectiveDigits,
            });
          };

          const lastH = showLast && showCd ? 34 : (showLast || showCd ? 18 : 0);
          const maxBottomY = containerHeight - 28;
          const lastTop = lastH > 0
            ? Math.max(4, Math.min(countdownY - lastH / 2, maxBottomY - lastH))
            : countdownY;

          let actualAskY: number | null = null;
          let actualBidY: number | null = null;
          if (hasBidAskLabels && currentSymbol.price && mainSeriesRef.current) {
            try {
              actualAskY = mainSeriesRef.current.priceToCoordinate(liveAsk);
              actualBidY = mainSeriesRef.current.priceToCoordinate(liveBid);
            } catch {}
          }

          let askTop = 0;
          let bidTop = 0;
          if (hasBidAskLabels) {
            const askCenter = actualAskY !== null && !isNaN(actualAskY) ? actualAskY : countdownY - 2;
            const bidCenter = actualBidY !== null && !isNaN(actualBidY) ? actualBidY : countdownY + 2;
            const preferAbove = (askCenter + bidCenter) / 2 < countdownY;

            if (lastH === 0) {
              askTop = Math.max(4, Math.min(askCenter - 9, maxBottomY - 36));
              bidTop = Math.max(askTop + 18, Math.min(bidCenter - 9, maxBottomY - 18));
            } else if (preferAbove && lastTop >= 40) {
              bidTop = Math.min(bidCenter - 9, lastTop - 18);
              askTop = Math.min(askCenter - 9, bidTop - 18);
              if (askTop < 4) {
                askTop = 4;
                bidTop = 22;
              }
            } else {
              askTop = Math.max(askCenter - 9, lastTop + lastH);
              bidTop = Math.max(bidCenter - 9, askTop + 18);
              if (bidTop + 18 > maxBottomY && lastTop >= 40) {
                bidTop = lastTop - 18;
                askTop = bidTop - 18;
              }
            }
          }

          const tagWidth = Math.max(54, scaleWidth - 2);

          return (
            <>
              {(showLast || showCd) && (
                <div
                  style={{
                    position: 'absolute',
                    top: lastTop,
                    right: 1,
                    width: tagWidth,
                    height: lastH,
                    backgroundColor: lastBg,
                    color: '#ffffff',
                    borderRadius: 2,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'flex-start',
                    padding: '0 6px',
                    fontSize: 11,
                    lineHeight: '14px',
                    fontVariantNumeric: 'tabular-nums',
                    pointerEvents: 'none',
                    zIndex: 25,
                    boxSizing: 'border-box',
                  }}
                  title="Last Price & Countdown to bar close"
                >
                  {showLast && (
                    <span style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {formatScalePrice(lastPriceVal)}
                    </span>
                  )}
                  {showCd && (
                    <span style={{ fontWeight: 500, opacity: 0.94, whiteSpace: 'nowrap' }}>
                      {countdown}
                    </span>
                  )}
                </div>
              )}

              {hasBidAskLabels && (
                <>
                  {/* Ask Scale Label */}
                  <div
                    style={{
                      position: 'absolute',
                      top: askTop,
                      right: 1,
                      display: 'flex',
                      alignItems: 'center',
                      height: 18,
                      pointerEvents: 'none',
                      zIndex: 24,
                      fontSize: 11,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: '#f23645',
                        color: '#ffffff',
                        fontWeight: 600,
                        padding: '0 5px',
                        height: 18,
                        lineHeight: '18px',
                        borderTopLeftRadius: 2,
                        borderBottomLeftRadius: 2,
                        borderRight: '1px solid rgba(0,0,0,0.22)',
                      }}
                    >
                      Ask
                    </span>
                    <span
                      style={{
                        width: tagWidth,
                        height: 18,
                        lineHeight: '18px',
                        backgroundColor: '#f23645',
                        color: '#ffffff',
                        fontWeight: 600,
                        padding: '0 6px',
                        borderTopRightRadius: 2,
                        borderBottomRightRadius: 2,
                        boxSizing: 'border-box',
                      }}
                    >
                      {formatScalePrice(liveAsk)}
                    </span>
                  </div>

                  {/* Bid Scale Label */}
                  <div
                    style={{
                      position: 'absolute',
                      top: bidTop,
                      right: 1,
                      display: 'flex',
                      alignItems: 'center',
                      height: 18,
                      pointerEvents: 'none',
                      zIndex: 24,
                      fontSize: 11,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: '#2962ff',
                        color: '#ffffff',
                        fontWeight: 600,
                        padding: '0 5px',
                        height: 18,
                        lineHeight: '18px',
                        borderTopLeftRadius: 2,
                        borderBottomLeftRadius: 2,
                        borderRight: '1px solid rgba(0,0,0,0.22)',
                      }}
                    >
                      Bid
                    </span>
                    <span
                      style={{
                        width: tagWidth,
                        height: 18,
                        lineHeight: '18px',
                        backgroundColor: '#2962ff',
                        color: '#ffffff',
                        fontWeight: 600,
                        padding: '0 6px',
                        borderTopRightRadius: 2,
                        borderBottomRightRadius: 2,
                        boxSizing: 'border-box',
                      }}
                    >
                      {formatScalePrice(liveBid)}
                    </span>
                  </div>
                </>
              )}
            </>
          );
        })()}

        {/* Horizontal guide line extending to the price scale */}
        {scaleAddBtn.visible && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: chartRef.current ? chartRef.current.priceScale('right').width() : 68,
              top: scaleAddBtn.y,
              height: 1,
              borderTop: '1px dashed var(--tv-accent)',
              pointerEvents: 'none',
              zIndex: 14,
              opacity: 0.65,
            }}
          />
        )}

        {/* TradingView Crosshair Price Tag + attached (+) Quick Action Button (always on top of static scale tags) */}
        {scaleAddBtn.visible && (() => {
          const scaleWidth = chartRef.current ? chartRef.current.priceScale('right').width() : 70;
          const containerHeight = chartContainerRef.current?.clientHeight ?? 400;
          const tagWidth = Math.max(54, scaleWidth - 2);
          const tagTop = Math.max(4, Math.min(scaleAddBtn.y - 10, containerHeight - 30));
          const formattedCrossPrice =
            currentSymbol.quoteAsset === '%'
              ? `${scaleAddBtn.price.toFixed(effectiveDigits)}%`
              : currentSymbol.quoteAsset === 'B'
              ? (scaleAddBtn.price >= 1000 ? `${(scaleAddBtn.price / 1000).toFixed(2)}T` : `${scaleAddBtn.price.toFixed(2)}B`)
              : scaleAddBtn.price.toLocaleString('en-US', {
                  minimumFractionDigits: effectiveDigits,
                  maximumFractionDigits: effectiveDigits,
                });
          const crossBg = isDarkMode ? '#363a45' : '#4c525e';

          return (
            <button
              ref={scaleAddBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setScaleQuickMenu((prev) =>
                  prev ? null : { y: scaleAddBtn.y, price: scaleAddBtn.price }
                );
              }}
              title={`Quick Actions at ${formattedCrossPrice}`}
              style={{
                position: 'absolute',
                top: tagTop,
                right: 1,
                height: 20,
                display: 'flex',
                alignItems: 'center',
                padding: 0,
                margin: 0,
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                zIndex: 32,
                fontSize: 11,
                fontVariantNumeric: 'tabular-nums',
                boxShadow: '0 2px 6px rgba(0,0,0,0.35)',
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 22,
                  height: 20,
                  backgroundColor: crossBg,
                  color: '#ffffff',
                  borderTopLeftRadius: 2,
                  borderBottomLeftRadius: 2,
                  borderRight: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    border: '1.3px solid #d1d4dc',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Plus size={10} strokeWidth={2.4} />
                </span>
              </span>
              <span
                style={{
                  width: tagWidth,
                  height: 20,
                  lineHeight: '20px',
                  backgroundColor: crossBg,
                  color: '#ffffff',
                  fontWeight: 600,
                  padding: '0 6px',
                  textAlign: 'left',
                  borderTopRightRadius: 2,
                  borderBottomRightRadius: 2,
                  boxSizing: 'border-box',
                  whiteSpace: 'nowrap',
                }}
              >
                {formattedCrossPrice}
              </span>
            </button>
          );
        })()}

        {/* Crosshair + Quick Action Menu */}
        {scaleQuickMenu && (
          <div
            ref={scaleQuickMenuRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              right: (chartRef.current ? chartRef.current.priceScale('right').width() : 68) + 8,
              top: Math.max(8, Math.min(scaleQuickMenu.y - 20, (chartContainerRef.current?.clientHeight ?? 400) - 165)),
              zIndex: 45,
              width: 195,
              backgroundColor: 'var(--tv-bg-secondary)',
              border: '1px solid var(--tv-border)',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.55)',
              padding: 4,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <div style={{ padding: '4px 8px', fontSize: 10.5, fontWeight: 700, color: 'var(--tv-text-secondary)', fontFamily: 'var(--tv-mono-font)' }}>
              @ {scaleQuickMenu.price.toFixed(effectiveDigits)}
            </div>
            <button
              className="tv-menu-item"
              style={{ padding: '6px 8px', borderRadius: 5, fontSize: 12, textAlign: 'left', border: 'none', background: 'transparent', color: 'var(--tv-text-primary)', cursor: 'pointer' }}
              onClick={() => {
                onOpenAlertModal?.(Number(scaleQuickMenu.price.toFixed(effectiveDigits)));
                setScaleQuickMenu(null);
              }}
            >
              Add Alert on {currentSymbol.symbol}
            </button>
            <button
              className="tv-menu-item"
              style={{ padding: '6px 8px', borderRadius: 5, fontSize: 12, textAlign: 'left', border: 'none', background: 'transparent', color: '#089981', cursor: 'pointer', fontWeight: 600 }}
              onClick={() => {
                onPlaceTrade?.('buy', Number(scaleQuickMenu.price.toFixed(effectiveDigits)), 'limit');
                setScaleQuickMenu(null);
              }}
            >
              Buy Limit @ {scaleQuickMenu.price.toFixed(effectiveDigits)}
            </button>
            <button
              className="tv-menu-item"
              style={{ padding: '6px 8px', borderRadius: 5, fontSize: 12, textAlign: 'left', border: 'none', background: 'transparent', color: '#f23645', cursor: 'pointer', fontWeight: 600 }}
              onClick={() => {
                onPlaceTrade?.('sell', Number(scaleQuickMenu.price.toFixed(effectiveDigits)), 'limit');
                setScaleQuickMenu(null);
              }}
            >
              Sell Limit @ {scaleQuickMenu.price.toFixed(effectiveDigits)}
            </button>
            <button
              className="tv-menu-item"
              style={{ padding: '6px 8px', borderRadius: 5, fontSize: 12, textAlign: 'left', border: 'none', background: 'transparent', color: 'var(--tv-text-primary)', cursor: 'pointer' }}
              onClick={() => {
                handleAddHorizontalLineAtPrice(scaleQuickMenu.price);
                setScaleQuickMenu(null);
              }}
            >
              Draw Horizontal Line
            </button>
          </div>
        )}

        {/* Bottom-left Small Brand Logo (TradingView-style chart badge) */}
        <div
          className="tv-brand-chart-badge"
          title="Trade Screener"
          style={{
            position: 'absolute',
            left: 10,
            bottom: 32,
            zIndex: 22,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '3px 6px',
            borderRadius: 6,
            background: isDarkMode ? 'rgba(10, 14, 32, 0.58)' : 'rgba(255, 255, 255, 0.72)',
            border: '1px solid rgba(0, 212, 255, 0.25)',
            opacity: 0.78,
            pointerEvents: 'none',
            userSelect: 'none',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M4.3 7.2H12M8.2 7.2V17.3" stroke={isDarkMode ? '#ffffff' : '#0a0e20'} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M11 16.3L13.9 11.5L16.3 13.9L19.9 6.7" stroke="#00e6b4" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="19.9" cy="6.7" r="1.5" fill={isDarkMode ? '#ffffff' : '#00d4ff'} />
          </svg>
        </div>

        {/* Bottom-right A / L / % Scale Mode Quick Pills */}
        <div
          style={{
            position: 'absolute',
            right: (chartRef.current ? chartRef.current.priceScale('right').width() : 62) + 8,
            bottom: 30,
            zIndex: 24,
            display: 'flex',
            alignItems: 'center',
            gap: 3,
            background: 'rgba(19, 23, 34, 0.72)',
            backdropFilter: 'blur(4px)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: 6,
            padding: '2px 3px',
          }}
        >
          <button
            onClick={(e) => {
              e.stopPropagation();
              const nextAuto = !isAutoScale;
              setIsAutoScale(nextAuto);
              chartRef.current?.priceScale('right').applyOptions({ autoScale: nextAuto });
              window.dispatchEvent(new CustomEvent('tv_autoscale_changed', { detail: nextAuto }));
              if (nextAuto) {
                chartRef.current?.timeScale().fitContent();
              }
            }}
            title="Toggle Auto Scale (A) — off by default"
            style={{
              border: 'none',
              borderRadius: 4,
              padding: '2px 5px',
              fontSize: 10,
              fontWeight: 700,
              cursor: 'pointer',
              background: isAutoScale ? '#2962ff' : 'transparent',
              color: isAutoScale ? '#ffffff' : 'var(--tv-text-secondary)',
            }}
          >
            A
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUpdateChartSettings?.({
                ...chartSettings,
                priceScaleMode: chartSettings.priceScaleMode === 'logarithmic' ? 'normal' : 'logarithmic',
              });
            }}
            title="Logarithmic Scale (L)"
            style={{
              border: 'none',
              borderRadius: 4,
              padding: '2px 5px',
              fontSize: 10,
              fontWeight: 700,
              cursor: 'pointer',
              background: chartSettings.priceScaleMode === 'logarithmic' ? 'rgba(41,98,255,0.28)' : 'transparent',
              color: chartSettings.priceScaleMode === 'logarithmic' ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
            }}
          >
            L
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onUpdateChartSettings?.({
                ...chartSettings,
                priceScaleMode: chartSettings.priceScaleMode === 'percentage' ? 'normal' : 'percentage',
              });
            }}
            title="Percentage Scale (%)"
            style={{
              border: 'none',
              borderRadius: 4,
              padding: '2px 5px',
              fontSize: 10,
              fontWeight: 700,
              cursor: 'pointer',
              background: chartSettings.priceScaleMode === 'percentage' ? 'rgba(41,98,255,0.28)' : 'transparent',
              color: chartSettings.priceScaleMode === 'percentage' ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
            }}
          >
            %
          </button>
        </div>

        {/* Ichimoku Kumo Cloud Shaded Fill (Green/Red between Span A and Span B) */}
        {(() => {
          const ichiInd = activeIndicators.find(
            (i) => i.type === 'IchimokuCloud' && i.pane === 'main' && i.visible && i.showFill !== false
          );
          if (!ichiInd || !chartRef.current || !mainSeriesRef.current || candles.length < 2) return null;
          const ichi = calculateIchimokuCloud(
            candles,
            ichiInd.tenkanPeriod ?? 9,
            ichiInd.kijunPeriod ?? 26,
            ichiInd.senkouBPeriod ?? 52,
            ichiInd.displacement ?? 26
          );
          const timeScale = chartRef.current.timeScale();
          const series = mainSeriesRef.current;
          const x0 = timeScale.timeToCoordinate(candles[0].time as any);
          const xLast = timeScale.timeToCoordinate(candles[candles.length - 1].time as any);
          const barPx =
            candles.length >= 2 && x0 !== null && xLast !== null
              ? (xLast - x0) / Math.max(1, candles.length - 1)
              : null;
          const lastTime = candles[candles.length - 1].time;
          const stepSec = Math.max(1, lastTime - candles[candles.length - 2].time);

          const getX = (t: number) => {
            const c = timeScale.timeToCoordinate(t as any);
            if (c !== null && !isNaN(c)) return c;
            if (t > lastTime && xLast !== null && barPx !== null) {
              return xLast + ((t - lastTime) / stepSec) * barPx;
            }
            return null;
          };

          const polys: { points: string; fill: string }[] = [];
          for (let i = 0; i < ichi.length - 1; i++) {
            const p1 = ichi[i];
            const p2 = ichi[i + 1];
            if (p1.spanA === null || p1.spanB === null || p2.spanA === null || p2.spanB === null) continue;
            const x1 = getX(p1.time);
            const x2 = getX(p2.time);
            const yA1 = series.priceToCoordinate(p1.spanA);
            const yB1 = series.priceToCoordinate(p1.spanB);
            const yA2 = series.priceToCoordinate(p2.spanA);
            const yB2 = series.priceToCoordinate(p2.spanB);
            if (
              x1 === null || x2 === null ||
              yA1 === null || yB1 === null || yA2 === null || yB2 === null ||
              isNaN(x1) || isNaN(x2) || isNaN(yA1) || isNaN(yB1) || isNaN(yA2) || isNaN(yB2)
            ) {
              continue;
            }
            const isBull = (p1.spanA + p2.spanA) >= (p1.spanB + p2.spanB);
            polys.push({
              points: `${x1.toFixed(1)},${yA1.toFixed(1)} ${x2.toFixed(1)},${yA2.toFixed(1)} ${x2.toFixed(1)},${yB2.toFixed(1)} ${x1.toFixed(1)},${yB1.toFixed(1)}`,
              fill: isBull ? 'rgba(38, 166, 154, 0.16)' : 'rgba(239, 83, 80, 0.16)',
            });
          }
          if (polys.length === 0) return null;
          return (
            <svg
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            >
              {polys.map((poly, idx) => (
                <polygon key={idx} points={poly.points} fill={poly.fill} />
              ))}
            </svg>
          );
        })()}

        {/* Jump to Latest Candle (>>) button when scrolled back in history */}
        {isScrolledBack && (
          <button
            className="tv-scroll-to-latest-btn"
            style={{
              right: (chartRef.current ? chartRef.current.priceScale('right').width() : 68) + 12,
            }}
            onClick={(e) => {
              e.stopPropagation();
              chartRef.current?.timeScale().scrollToRealTime();
              setIsScrolledBack(false);
            }}
            title="Scroll to Latest Candle"
          >
            »
          </button>
        )}

        {/* Session Breaks (Market Open/Close vertical dashed lines on intraday timeframes, TradingView style) */}
        {chartSettings.showSessionBreaks &&
          chartRef.current &&
          candles.length > 1 &&
          !['1D', '1W', '1M'].includes(timeframe) && (
            <svg
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            >
              {candles.map((c, idx) => {
                if (idx === 0) return null;
                const tz = getCleanIanaTimezone(chartSettings.timezone);
                const prevKey = getSessionDayKey(candles[idx - 1].time, currentSymbol, tz);
                const curKey = getSessionDayKey(c.time, currentSymbol, tz);
                if (curKey === prevKey) return null;
                const x = chartRef.current?.timeScale().timeToCoordinate(c.time as any);
                if (x === null || x === undefined || isNaN(x)) return null;
                return (
                  <line
                    key={`sb-${c.time}`}
                    x1={x}
                    y1={0}
                    x2={x}
                    y2="100%"
                    stroke={isDarkMode ? 'rgba(41, 98, 255, 0.28)' : 'rgba(41, 98, 255, 0.35)'}
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                );
              })}
            </svg>
          )}

        {/* Chart Canvas */}
        <div ref={chartContainerRef} className="tv-chart-canvas-container" style={{ zIndex: 2 }} />

        {/* Vector Drawing Overlay */}
        <DrawingOverlay
          activeTool={activeDrawingTool}
          drawings={drawings.filter((d) => !d.paneId || d.paneId === 'main')}
          onAddDrawing={onAddDrawing}
          onUpdateDrawing={onUpdateDrawing}
          onDeleteDrawing={onDeleteDrawing}
          onCloneDrawing={handleCloneDrawing}
          drawingsHidden={drawingsHidden}
          drawingsLocked={drawingsLocked}
          onDrawingCompleted={onResetTool}
          chart={chartRef.current}
          mainSeries={mainSeriesRef.current}
          rangeRevision={rangeRevision}
          onDrawingContextMenu={handleDrawingContextMenu}
          selectedDrawingId={selectedDrawingId}
          onSelectDrawingId={setSelectedDrawingId}
          magnetMode={magnetMode}
          candles={candles}
          onOpenDrawingSettings={onOpenDrawingSettings}
          symbolName={currentSymbol.symbol}
        />

        {/* TradingView Bar Replay: Cut-Point Selection Visual Overlay (non-blocking so pan/zoom still work) */}
        {replayState?.isActive && replayState.isSelectingCut && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 42,
              pointerEvents: 'none',
            }}
          >
            {replayHover && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: replayHover.x,
                    right: 0,
                    background: 'rgba(41, 98, 255, 0.10)',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: replayHover.x - 1,
                    width: 2,
                    background: '#2962ff',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 10,
                    left: Math.max(60, Math.min((chartContainerRef.current?.clientWidth || 600) - 90, replayHover.x)),
                    transform: 'translateX(-50%)',
                    background: '#2962ff',
                    color: '#ffffff',
                    fontSize: 11,
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
                    pointerEvents: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Scissors size={12} />
                  <span>Jump to bar</span>
                </div>
              </>
            )}
            {!replayHover && (
              <div
                style={{
                  position: 'absolute',
                  top: 12,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'rgba(41, 98, 255, 0.94)',
                  color: '#ffffff',
                  fontSize: 12,
                  fontWeight: 600,
                  padding: '6px 14px',
                  borderRadius: 6,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  whiteSpace: 'nowrap',
                }}
              >
                <Scissors size={13} />
                <span>Click any bar to start Bar Replay</span>
              </div>
            )}
          </div>
        )}

        {/* TradingView Floating Bar Replay Control Bar */}
        {replayState?.isActive && (
          <div
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              bottom: 34,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 45,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 8px',
              borderRadius: 8,
              backgroundColor: isDarkMode ? 'rgba(30, 34, 45, 0.96)' : 'rgba(255, 255, 255, 0.96)',
              border: `1px solid ${isDarkMode ? '#363a45' : '#e0e3eb'}`,
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.4)',
              color: isDarkMode ? '#d1d4dc' : '#131722',
              backdropFilter: 'blur(8px)',
              maxWidth: 'calc(100% - 16px)',
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <button
              className="tv-btn"
              onClick={() => onJumpToReplay?.()}
              title="Jump to another bar"
              style={{
                height: 28,
                padding: '0 8px',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                backgroundColor: replayState.isSelectingCut ? 'rgba(41, 98, 255, 0.2)' : 'transparent',
                color: replayState.isSelectingCut ? '#2962ff' : 'inherit',
                borderRadius: 5,
              }}
            >
              <Scissors size={13} />
              <span>Jump to</span>
            </button>

            <div style={{ width: 1, height: 18, backgroundColor: isDarkMode ? '#363a45' : '#e0e3eb' }} />

            <button
              className="tv-btn tv-btn-icon"
              onClick={() => onPlayReplay?.()}
              disabled={replayState.isSelectingCut}
              title={replayState.isPlaying ? 'Pause' : 'Play'}
              style={{
                width: 28,
                height: 28,
                opacity: replayState.isSelectingCut ? 0.4 : 1,
                color: replayState.isPlaying ? '#2962ff' : 'inherit',
              }}
            >
              {replayState.isPlaying ? <Pause size={15} /> : <Play size={15} />}
            </button>

            <button
              className="tv-btn tv-btn-icon"
              onClick={() => onStepReplay?.()}
              disabled={replayState.isSelectingCut || replayState.currentIndex >= replayState.originalCandles.length}
              title="Forward 1 bar"
              style={{
                width: 28,
                height: 28,
                opacity: replayState.isSelectingCut || replayState.currentIndex >= replayState.originalCandles.length ? 0.4 : 1,
              }}
            >
              <SkipForward size={15} />
            </button>

            <select
              value={replayState.speedMs}
              onChange={(e) => onReplaySpeedChange?.(Number(e.target.value))}
              title="Replay Speed"
              style={{
                height: 28,
                padding: '0 6px',
                fontSize: 11,
                fontWeight: 600,
                borderRadius: 5,
                border: `1px solid ${isDarkMode ? '#363a45' : '#e0e3eb'}`,
                backgroundColor: isDarkMode ? '#131722' : '#f8fafd',
                color: isDarkMode ? '#d1d4dc' : '#131722',
                cursor: 'pointer',
                outline: 'none',
              }}
            >
              <option value={1600}>0.5x</option>
              <option value={1000}>1x</option>
              <option value={500}>2x</option>
              <option value={333}>3x</option>
              <option value={200}>5x</option>
              <option value={100}>10x</option>
            </select>

            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: isDarkMode ? '#787b86' : '#6a6d78',
                padding: '0 6px',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {replayState.isSelectingCut
                ? 'Select bar'
                : `${replayState.currentIndex} / ${replayState.originalCandles.length}`}
            </span>

            <div style={{ width: 1, height: 18, backgroundColor: isDarkMode ? '#363a45' : '#e0e3eb' }} />

            <button
              className="tv-btn tv-btn-icon"
              onClick={() => onExitReplay?.()}
              title="Exit Bar Replay (Jump to real-time)"
              style={{ width: 28, height: 28, color: '#f23645' }}
            >
              <LucideX size={15} />
            </button>
          </div>
        )}

        {/* TradingView Right-Click Context Menu */}
        <ChartContextMenu
          isOpen={contextMenu.isOpen}
          x={contextMenu.x}
          y={contextMenu.y}
          price={contextMenu.price}
          targetDrawing={contextMenu.targetDrawing}
          onClose={() => setContextMenu((prev) => ({ ...prev, isOpen: false }))}
          currentSymbol={currentSymbol}
          isDarkMode={isDarkMode}
          onToggleTheme={onToggleTheme || (() => {})}
          chartSettings={chartSettings}
          onUpdateChartSettings={onUpdateChartSettings}
          onResetChart={handleResetChart}
          onOpenSettings={onOpenSettings || (() => {})}
          onOpenAlertModal={onOpenAlertModal || (() => {})}
          onOpenIndicatorsModal={onOpenIndicatorsModal || (() => {})}
          onPlaceTrade={onPlaceTrade || (() => {})}
          drawingsHidden={drawingsHidden}
          onToggleHideDrawings={onToggleHideDrawings || (() => {})}
          drawingsLocked={drawingsLocked}
          onToggleLockDrawings={onToggleLockDrawings || (() => {})}
          onClearAllDrawings={onClearAllDrawings || (() => {})}
          onClearAllIndicators={onClearAllIndicators || (() => {})}
          onSelectDrawing={(id) => setSelectedDrawingId(id)}
          onUpdateDrawing={onUpdateDrawing}
          onDeleteDrawing={onDeleteDrawing}
          onCloneDrawing={handleCloneDrawing}
          onBringToFront={onBringToFront}
          onSendToBack={onSendToBack}
        />
      </div>

      {/* Sub-pane Oscillators (RSI, MACD, CCI, Williams %R, ATR, OBV) */}
      {!areSubPanesHidden &&
        subIndicators.map((ind) => {
          const indHeight = subPaneHeights[ind.id] ?? 160;
          const isCollapsed = collapsedPanes[ind.id] ?? false;
          return (
            <SubIndicatorPane
              key={ind.id}
              indicator={ind}
              candles={candles}
              isDarkMode={isDarkMode}
              mainChart={chartRef.current}
              height={indHeight}
              onResizeHeight={(h) => handleResizeSubPaneHeight(ind.id, h)}
              isCollapsed={isCollapsed}
              onToggleCollapse={() => handleToggleSubPaneCollapse(ind.id)}
              onConfigureIndicator={onConfigureIndicator}
              onToggleIndicatorVisibility={onToggleIndicatorVisibility}
              onRemoveIndicator={onRemoveIndicator}
              timezone={chartSettings.timezone}
              timeframe={timeframe}
              activeDrawingTool={activeDrawingTool}
              drawings={drawings.filter((d) => d.paneId === ind.id)}
              onAddDrawing={onAddDrawing}
              onUpdateDrawing={onUpdateDrawing}
              onDeleteDrawing={onDeleteDrawing}
              onCloneDrawing={handleCloneDrawing}
              drawingsHidden={drawingsHidden}
              drawingsLocked={drawingsLocked}
              onResetTool={onResetTool}
              magnetMode={magnetMode}
              onOpenDrawingSettings={onOpenDrawingSettings}
              symbolName={currentSymbol.symbol}
              selectedDrawingId={selectedDrawingId}
              onSelectDrawingId={setSelectedDrawingId}
              onDrawingContextMenu={handleDrawingContextMenu}
              onPaneContextMenu={(e, price) => {
                setContextMenu({
                  isOpen: true,
                  x: e.clientX,
                  y: e.clientY,
                  price: price || currentSymbol.price,
                  targetDrawing: null,
                });
              }}
            />
          );
        })}
    </div>
  );
};
