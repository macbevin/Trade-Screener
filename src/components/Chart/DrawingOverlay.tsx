import React, { useState, useRef, useEffect, useCallback } from 'react';
import { IChartApi, ISeriesApi } from 'lightweight-charts';
import {
  Candle,
  DEFAULT_FRVP_OPTIONS,
  DrawingElement,
  DrawingTool,
  getDefaultFillOpacity,
  isFillOpacityTool,
  Point,
} from '../../types';
import { Trash2, X, Lock, Unlock, Copy, Settings, GripVertical } from 'lucide-react';
import {
  calculateFixedRangeVolumeProfile,
  formatCompactVolume,
  mergeFrvpOptions,
} from '../../services/volumeProfile';

export const DEFAULT_TOOL_COLOR = '#ffffff';
export const DEFAULT_TOOL_WIDTH = 2;
export const DEFAULT_TOOL_STYLE = 'solid' as const;

function formatDrawPrice(price: number): string {
  const abs = Math.abs(price);
  if (abs === 0) return '0.00';
  if (abs < 0.001) return price.toFixed(6);
  if (abs < 0.01) return price.toFixed(5);
  if (abs < 1) return price.toFixed(4);
  if (abs < 100) return price.toFixed(3);
  return price.toFixed(2);
}

function calcDrawTicks(diff: number, refPrice: number): number {
  const absRef = Math.abs(refPrice);
  const mult = absRef < 0.001 ? 1000000 : absRef < 0.01 ? 100000 : absRef < 1 ? 10000 : absRef < 100 ? 1000 : 100;
  return Math.abs(Math.round(diff * mult));
}

const toolPreferencesMemory: Record<string, any> = {};

export interface FibLevelConfig {
  id: string;
  value: number;
  color: string;
  enabled: boolean;
}

export interface FibOptions {
  showTrendLine: boolean;
  trendLineColor: string;
  extendLeft: boolean;
  extendRight: boolean;
  reverse: boolean;
  showPrices: boolean;
  showLevels: boolean;
  levelsFormat: 'values' | 'percent';
  labelsAlign: 'left' | 'center' | 'right';
  showBackground: boolean;
  backgroundOpacity: number;
  levels: FibLevelConfig[];
}

export const DEFAULT_FIB_LEVELS: FibLevelConfig[] = [
  { id: 'f0', value: 0, color: '#787b86', enabled: true },
  { id: 'f236', value: 0.236, color: '#f23645', enabled: true },
  { id: 'f382', value: 0.382, color: '#ff9800', enabled: true },
  { id: 'f5', value: 0.5, color: '#089981', enabled: true },
  { id: 'f618', value: 0.618, color: '#2962ff', enabled: true },
  { id: 'f786', value: 0.786, color: '#ab47bc', enabled: true },
  { id: 'f1', value: 1, color: '#787b86', enabled: true },
  { id: 'f1618', value: 1.618, color: '#2962ff', enabled: false },
  { id: 'f2618', value: 2.618, color: '#f23645', enabled: false },
  { id: 'f3618', value: 3.618, color: '#9c27b0', enabled: false },
  { id: 'f4236', value: 4.236, color: '#e91e63', enabled: false },
];

export function mergeFibOptions(extra?: Record<string, any>): FibOptions {
  const e = extra || {};
  return {
    showTrendLine: e.showTrendLine !== false,
    trendLineColor: e.trendLineColor || '#787b86',
    extendLeft: Boolean(e.extendLeft),
    extendRight: Boolean(e.extendRight),
    reverse: Boolean(e.reverse),
    showPrices: e.showPrices !== false,
    showLevels: e.showLevels !== false,
    levelsFormat: e.levelsFormat === 'percent' ? 'percent' : 'values',
    labelsAlign: e.labelsAlign === 'center' ? 'center' : e.labelsAlign === 'right' ? 'right' : 'left',
    showBackground: e.showBackground !== false,
    backgroundOpacity: typeof e.backgroundOpacity === 'number' ? e.backgroundOpacity : 0.14,
    levels: Array.isArray(e.levels) && e.levels.length > 0 ? e.levels : DEFAULT_FIB_LEVELS.map((l) => ({ ...l })),
  };
}

export function getStoredToolPreferences(tool: DrawingTool): {
  color: string;
  lineWidth: number;
  lineStyle: 'solid' | 'dashed' | 'dotted';
  fillOpacity?: number;
  extraData?: Record<string, any>;
} {
  if (toolPreferencesMemory[tool]) {
    const m = toolPreferencesMemory[tool];
    return {
      color: m.color || DEFAULT_TOOL_COLOR,
      lineWidth: m.lineWidth || DEFAULT_TOOL_WIDTH,
      lineStyle: m.lineStyle || DEFAULT_TOOL_STYLE,
      fillOpacity: typeof m.fillOpacity === 'number' ? m.fillOpacity : undefined,
      extraData: m.extraData ? { ...m.extraData } : undefined,
    };
  }
  try {
    const saved = localStorage.getItem('tv_tool_settings_v1');
    if (saved) {
      const map = JSON.parse(saved);
      if (map && map[tool]) {
        toolPreferencesMemory[tool] = map[tool];
        return {
          color: map[tool].color || DEFAULT_TOOL_COLOR,
          lineWidth: map[tool].lineWidth || DEFAULT_TOOL_WIDTH,
          lineStyle: map[tool].lineStyle || DEFAULT_TOOL_STYLE,
          fillOpacity: typeof map[tool].fillOpacity === 'number' ? map[tool].fillOpacity : undefined,
          extraData: map[tool].extraData ? { ...map[tool].extraData } : undefined,
        };
      }
    }
  } catch {
    // fallback
  }
  return {
    color: DEFAULT_TOOL_COLOR,
    lineWidth: DEFAULT_TOOL_WIDTH,
    lineStyle: DEFAULT_TOOL_STYLE,
  };
}

export function saveToolPreferences(
  tool: DrawingTool,
  prefs: Partial<{
    color: string;
    lineWidth: number;
    lineStyle: 'solid' | 'dashed' | 'dotted';
    fillOpacity: number;
    extraData: Record<string, any>;
  }>
): void {
  const existingMem = toolPreferencesMemory[tool] || {
    color: DEFAULT_TOOL_COLOR,
    lineWidth: DEFAULT_TOOL_WIDTH,
    lineStyle: DEFAULT_TOOL_STYLE,
  };
  const nextToolPref = { ...existingMem, ...prefs };
  toolPreferencesMemory[tool] = nextToolPref;
  try {
    const saved = localStorage.getItem('tv_tool_settings_v1');
    const map = saved ? JSON.parse(saved) : {};
    map[tool] = nextToolPref;
    localStorage.setItem('tv_tool_settings_v1', JSON.stringify(map));
  } catch {
    // ignore
  }
}

interface DrawingOverlayProps {
  activeTool: DrawingTool;
  drawings: DrawingElement[];
  onAddDrawing: (drawing: DrawingElement) => void;
  onUpdateDrawing: (drawing: DrawingElement, options?: { skipHistory?: boolean; prevOverride?: DrawingElement }) => void;
  onDeleteDrawing?: (id: string) => void;
  onCloneDrawing?: (id: string) => void;
  drawingsHidden: boolean;
  drawingsLocked: boolean;
  onDrawingCompleted?: () => void;
  chart?: IChartApi | null;
  mainSeries?: ISeriesApi<any> | null;
  rangeRevision?: number;
  onDrawingContextMenu?: (e: React.MouseEvent, drawing: DrawingElement) => void;
  selectedDrawingId?: string | null;
  onSelectDrawingId?: (id: string | null) => void;
  magnetMode?: boolean;
  candles?: Candle[];
  onOpenDrawingSettings?: (drawing: DrawingElement) => void;
  symbolName?: string;
}

const PALETTE = ['#ffffff', '#2962ff', '#089981', '#f23645', '#ffb703', '#ab47bc'];

export const safeLogicalToCoordinate = (
  logical: number,
  chartApi: IChartApi | null | undefined
): number | null => {
  if (!chartApi) return null;
  const timeScale = chartApi.timeScale();
  const baseIndex = Math.floor(logical);
  const frac = logical - baseIndex;

  try {
    const x0 = timeScale.logicalToCoordinate(baseIndex as any);
    if (x0 === null || isNaN(x0)) return null;

    if (Math.abs(frac) < 0.0001) {
      return x0;
    }

    const nextIndex = baseIndex + 1;
    const x1 = timeScale.logicalToCoordinate(nextIndex as any);
    if (x1 !== null && !isNaN(x1) && x1 !== x0) {
      return x0 + frac * (x1 - x0);
    }

    // Fallback using previous bar spacing
    const prevIndex = baseIndex - 1;
    const xPrev = timeScale.logicalToCoordinate(prevIndex as any);
    if (xPrev !== null && !isNaN(xPrev) && x0 !== xPrev) {
      const step = x0 - xPrev;
      return x0 + frac * step;
    }

    return x0;
  } catch {
    return null;
  }
};

export const timeToScreenCoordinate = (
  targetTime: number,
  chartApi: IChartApi | null | undefined,
  candleList?: Candle[]
): number | null => {
  if (!chartApi) return null;

  // 1. Direct native coordinate (if timestamp matches a bar exactly in the current time scale)
  try {
    const directSx = chartApi.timeScale().timeToCoordinate(targetTime as any);
    if (directSx !== null && !isNaN(directSx)) {
      return directSx;
    }
  } catch {}

  // 2. High-precision continuous time mapping across candle timestamps
  if (candleList && candleList.length > 0) {
    const N = candleList.length;
    const firstTime = Number(candleList[0].time);
    const lastTime = Number(candleList[N - 1].time);
    const avgStep = N > 1 ? (lastTime - firstTime) / (N - 1) : 60;

    let targetLogical: number;
    if (targetTime <= firstTime) {
      const diff = avgStep > 0 ? (targetTime - firstTime) / avgStep : 0;
      targetLogical = diff; // <= 0
    } else if (targetTime >= lastTime) {
      const diff = avgStep > 0 ? (targetTime - lastTime) / avgStep : 0;
      targetLogical = (N - 1) + diff; // >= N - 1
    } else {
      // Binary search for candle index where candleList[i].time <= targetTime
      let low = 0;
      let high = N - 1;
      let foundIdx = 0;
      while (low <= high) {
        const mid = (low + high) >> 1;
        if (Number(candleList[mid].time) <= targetTime) {
          foundIdx = mid;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }
      const t0 = Number(candleList[foundIdx].time);
      const t1 = foundIdx < N - 1 ? Number(candleList[foundIdx + 1].time) : t0 + avgStep;
      const span = t1 - t0;
      const frac = span > 0 ? (targetTime - t0) / span : 0;
      targetLogical = foundIdx + frac;
    }

    const sx = safeLogicalToCoordinate(targetLogical, chartApi);
    if (sx !== null && !isNaN(sx)) {
      return sx;
    }
  }

  return null;
};

export const DrawingOverlay: React.FC<DrawingOverlayProps> = ({
  activeTool,
  drawings,
  onAddDrawing,
  onUpdateDrawing,
  onDeleteDrawing,
  onCloneDrawing,
  drawingsHidden,
  drawingsLocked,
  onDrawingCompleted,
  chart,
  mainSeries,
  rangeRevision = 0,
  onDrawingContextMenu,
  selectedDrawingId,
  onSelectDrawingId,
  magnetMode = false,
  candles = [],
  onOpenDrawingSettings,
  symbolName,
}) => {
  const containerRef = useRef<SVGSVGElement | null>(null);
  const drawingsRef = useRef<DrawingElement[]>(drawings);
  drawingsRef.current = drawings;

  // Creation state (with synchronous refs for zero-lag pointer/touch drag)
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const isDrawingRef = useRef(false);
  const currentPointsRef = useRef<Point[]>([]);

  // Selection state
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const selectedId = selectedDrawingId !== undefined ? selectedDrawingId : internalSelectedId;
  const setSelectedId = (id: string | null) => {
    setInternalSelectedId(id);
    onSelectDrawingId?.(id);
  };
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPos = useRef<{ x: number; y: number } | null>(null);

  // Dragging ref for window-level tracking
  const dragRef = useRef<{
    active: boolean;
    mode: string;
    id: string;
    startX: number;
    startY: number;
    initialPoints: Point[];
    initialDrawing?: DrawingElement;
    latestDrawing?: DrawingElement;
  }>({
    active: false,
    mode: 'move_body',
    id: '',
    startX: 0,
    startY: 0,
    initialPoints: [],
  });

  const isCreationMode =
    activeTool !== 'cursor' &&
    activeTool !== 'crosshair' &&
    activeTool !== 'dot' &&
    activeTool !== 'eraser';

  // Whenever a tool is selected, close any open color options and cancel uncommitted draft
  useEffect(() => {
    if (activeTool !== 'cursor' && activeTool !== 'crosshair') {
      setSelectedId(null);
    }
    setIsDrawing(false);
    setCurrentPoints([]);
  }, [activeTool]);

  const lastSelectedAtRef = useRef<number>(0);
  useEffect(() => {
    if (selectedDrawingId) {
      lastSelectedAtRef.current = Date.now();
    }
  }, [selectedDrawingId]);
  const selectDrawingWithGuard = useCallback(
    (id: string | null) => {
      if (id !== null) {
        lastSelectedAtRef.current = Date.now();
      }
      setSelectedId(id);
    },
    []
  );

  // Close floating drawing toolbar when tapping/clicking empty chart canvas or outside
  useEffect(() => {
    if (!selectedId) return;
    const handlePointerOutside = (e: Event) => {
      if (Date.now() - lastSelectedAtRef.current < 300) return;
      const target = e.target as Node | null;
      if (!target) return;
      if (floatingToolbarRef.current && floatingToolbarRef.current.contains(target)) return;
      if (containerRef.current && target !== containerRef.current && containerRef.current.contains(target)) return;
      setSelectedId(null);
    };
    document.addEventListener('pointerdown', handlePointerOutside, true);
    document.addEventListener('touchstart', handlePointerOutside, true);
    document.addEventListener('mousedown', handlePointerOutside, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerOutside, true);
      document.removeEventListener('touchstart', handlePointerOutside, true);
      document.removeEventListener('mousedown', handlePointerOutside, true);
    };
  }, [selectedId]);

  // Only deselect previous drawing and cancel uncommitted draft when switching symbols
  useEffect(() => {
    setSelectedId(null);
    setIsDrawing(false);
    setCurrentPoints([]);
  }, [symbolName]);

  // If the active selected drawing was removed, clear selection
  useEffect(() => {
    if (selectedId && !drawings.some((d) => d.id === selectedId)) {
      setSelectedId(null);
    }
  }, [drawings, selectedId]);

  // Conversion: chart coordinates -> screen pixel coordinates
  const getScreenPoint = useCallback(
    (p: Point): { x: number; y: number } => {
      let x = p.x;
      let y = p.y;
      if (chart && mainSeries) {
        try {
          // 1. Time coordinate (universal across all timeframes)
          if (p.time !== undefined) {
            const sx = timeToScreenCoordinate(p.time, chart, candles);
            if (sx !== null && !isNaN(sx)) {
              x = sx;
            }
          } else if (p.logical !== undefined) {
            const lx = safeLogicalToCoordinate(p.logical, chart);
            if (lx !== null && !isNaN(lx)) x = lx;
          }

          // 2. Price coordinate
          if (p.price !== undefined) {
            const sy = mainSeries.priceToCoordinate(p.price);
            if (sy !== null && !isNaN(sy)) y = sy;
          }
        } catch {
          // fallback to stored x, y
        }
      }
      return { x, y };
    },
    [chart, mainSeries, rangeRevision, candles]
  );

  // Conversion: screen pixel coordinates -> chart coordinates
  const toChartPoint = useCallback(
    (x: number, y: number): Point => {
      let logical: number | undefined;
      let price: number | undefined;
      let time: number | undefined;

      if (chart && mainSeries) {
        try {
          const l = chart.timeScale().coordinateToLogical(x as any);
          const p = mainSeries.coordinateToPrice(y as any);
          const t = chart.timeScale().coordinateToTime(x as any);
          if (l !== null && l !== undefined && !isNaN(l as number)) logical = l as number;
          if (p !== null && p !== undefined && !isNaN(p as number)) price = p as number;
          if (t !== null && t !== undefined) {
            if (typeof t === 'number') {
              time = t;
            } else if (typeof t === 'object' && 'year' in t && 'month' in t && 'day' in t) {
              time = Math.floor(Date.UTC((t as any).year, (t as any).month - 1, (t as any).day) / 1000);
            }
          }
        } catch {
          // fallback
        }
      }

      // Always guarantee time is computed from logical + candles if native coordinateToTime returned null (e.g. whitespace or between bars)
      if (time === undefined && logical !== undefined && candles && candles.length > 0) {
        const N = candles.length;
        const firstTime = Number(candles[0].time);
        const lastTime = Number(candles[N - 1].time);
        const avgStep = N > 1 ? (lastTime - firstTime) / (N - 1) : 60;

        if (logical <= 0) {
          time = Math.round(firstTime + logical * avgStep);
        } else if (logical >= N - 1) {
          time = Math.round(lastTime + (logical - (N - 1)) * avgStep);
        } else {
          const idx = Math.floor(logical);
          const frac = logical - idx;
          const t0 = Number(candles[idx].time);
          const t1 = idx < N - 1 ? Number(candles[idx + 1].time) : t0 + avgStep;
          time = Math.round(t0 + frac * (t1 - t0));
        }
      }

      // Magnet Mode: Snap to nearest candle OHLC
      if (magnetMode && candles && candles.length > 0 && price !== undefined) {
        let nearestCandle: Candle | null = null;
        if (time !== undefined) {
          let minTimeDiff = Infinity;
          for (const c of candles) {
            const ct = typeof c.time === 'number' ? c.time : 0;
            const diff = Math.abs(ct - time);
            if (diff < minTimeDiff) {
              minTimeDiff = diff;
              nearestCandle = c;
            }
          }
        } else if (logical !== undefined) {
          const idx = Math.max(0, Math.min(candles.length - 1, Math.round(logical)));
          nearestCandle = candles[idx];
        }

        if (nearestCandle) {
          const candidates = [nearestCandle.open, nearestCandle.high, nearestCandle.low, nearestCandle.close];
          let bestPrice = candidates[0];
          let minPriceDiff = Math.abs(price - bestPrice);
          for (const cand of candidates) {
            const diff = Math.abs(price - cand);
            if (diff < minPriceDiff) {
              minPriceDiff = diff;
              bestPrice = cand;
            }
          }
          price = bestPrice;
          if (typeof nearestCandle.time === 'number') {
            time = nearestCandle.time;
          }

          if (chart && mainSeries) {
            try {
              const sy = mainSeries.priceToCoordinate(price);
              if (sy !== null && !isNaN(sy)) y = sy;
              if (time !== undefined) {
                const sx = timeToScreenCoordinate(time, chart, candles);
                if (sx !== null && !isNaN(sx)) x = sx;
              }
            } catch {}
          }
        }
      }

      return { x, y, logical, price, time };
    },
    [chart, mainSeries, magnetMode, candles]
  );

  // Keyboard shortcut listener for deleting / deselecting / committing path
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isDrawing && currentPoints.length > 0) {
          if (activeTool === 'path' && currentPoints.length >= 2) {
            commitMultiPointDrawing(currentPoints.slice(0, -1));
          } else {
            setIsDrawing(false);
            setCurrentPoints([]);
          }
        } else {
          setSelectedId(null);
        }
      } else if (e.key === 'Enter') {
        if (isDrawing && activeTool === 'path' && currentPoints.length >= 2) {
          commitMultiPointDrawing(currentPoints.slice(0, -1));
        }
      } else if (selectedId && (e.key === 'Delete' || e.key === 'Backspace')) {
        onDeleteDrawing?.(selectedId);
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, isDrawing, currentPoints, activeTool, onDeleteDrawing]);

  // Commit completed drawing helper
  const commitMultiPointDrawing = (points: Point[]) => {
    const prefs = getStoredToolPreferences(activeTool);

    // Clean up consecutive duplicate points (e.g. from double-click)
    const cleanedPoints: Point[] = [];
    for (let i = 0; i < points.length; i++) {
      if (i === 0) {
        cleanedPoints.push(points[i]);
      } else {
        const prev = cleanedPoints[cleanedPoints.length - 1];
        const dist = Math.hypot(points[i].x - prev.x, points[i].y - prev.y);
        if (dist > 4) {
          cleanedPoints.push(points[i]);
        }
      }
    }
    const finalPoints = cleanedPoints.length >= 2 ? cleanedPoints : points;

    const newDrawing: DrawingElement = {
      id: Math.random().toString(36).substring(7),
      tool: activeTool,
      points: finalPoints.map((p) => ({ ...p })),
      color: prefs.color || DEFAULT_TOOL_COLOR,
      lineWidth: prefs.lineWidth || DEFAULT_TOOL_WIDTH,
      lineStyle: prefs.lineStyle || DEFAULT_TOOL_STYLE,
      fillOpacity: isFillOpacityTool(activeTool)
        ? prefs.fillOpacity ?? getDefaultFillOpacity(activeTool)
        : undefined,
      text: activeTool === 'text' ? 'Text Note' : activeTool === 'sticky_note' ? 'Sticky Note' : undefined,
      extraData:
        activeTool === 'fixed_range_volume_profile'
          ? { ...DEFAULT_FRVP_OPTIONS, ...(prefs.extraData || {}) }
          : prefs.extraData
          ? { ...prefs.extraData }
          : undefined,
    };
    onAddDrawing(newDrawing);
    isDrawingRef.current = false;
    currentPointsRef.current = [];
    setIsDrawing(false);
    setCurrentPoints([]);
    selectDrawingWithGuard(newDrawing.id);
    if (activeTool !== 'brush') {
      onDrawingCompleted?.();
    }
  };

  // Target points required for specific tools
  const getRequiredPointCount = (tool: DrawingTool): number => {
    switch (tool) {
      case 'horizontal':
      case 'vertical':
      case 'cross_line':
      case 'anchored_vwap':
      case 'price_label':
      case 'text':
      case 'sticky_note':
      case 'long_position':
      case 'short_position':
        return 1;
      case 'head_and_shoulders':
        return 7;
      case 'elliott_impulse':
        return 6;
      case 'double_top':
      case 'xabcd_pattern':
        return 5;
      case 'abcd_pattern':
      case 'elliott_correction':
        return 4;
      case 'pitchfork':
      case 'parallel_channel':
      case 'triangle':
      case 'curve':
      case 'fib_extension':
      case 'fib_channel':
        return 3;
      case 'path':
      case 'brush':
        return 999; // finished by double click, Enter or mouseup
      default:
        return 2;
    }
  };

  // Background SVG mouse & touch creation interactions
  const beginCreateAtClientXY = (clientX: number, clientY: number, target: EventTarget | null) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    dragStartPos.current = { x, y };
    const chartPoint = toChartPoint(x, y);

    if (isCreationMode) {
      const required = getRequiredPointCount(activeTool);

      if (required === 1) {
        if (activeTool === 'long_position' || activeTool === 'short_position') {
          const isLong = activeTool === 'long_position';
          const entryPrice = chartPoint.price ?? 50000;
          const targetPrice = isLong ? entryPrice * 1.03 : entryPrice * 0.97;
          const stopPrice = isLong ? entryPrice * 0.985 : entryPrice * 1.015;

          // Default 25 bars span
          let widthTime = (chartPoint.time ?? 0) + 25 * 3600;
          if (candles && candles.length > 0) {
            const idx = candles.findIndex((c) => (typeof c.time === 'number' ? c.time : 0) >= (chartPoint.time ?? 0));
            if (idx !== -1 && idx + 25 < candles.length) {
              const c25 = candles[idx + 25];
              widthTime = typeof c25.time === 'number' ? c25.time : widthTime;
            }
          }

          const ptTarget: Point = {
            ...chartPoint,
            x: chartPoint.x + 160,
            y: isLong ? chartPoint.y - 80 : chartPoint.y + 80,
            time: widthTime,
            price: targetPrice,
          };
          const ptStop: Point = {
            ...chartPoint,
            x: chartPoint.x + 160,
            y: isLong ? chartPoint.y + 40 : chartPoint.y - 40,
            time: widthTime,
            price: stopPrice,
          };

          commitMultiPointDrawing([chartPoint, ptTarget, ptStop]);
          return;
        }

        commitMultiPointDrawing([chartPoint, chartPoint]);
        return;
      }

      if (!isDrawingRef.current) {
        const initPts = [chartPoint, chartPoint];
        isDrawingRef.current = true;
        currentPointsRef.current = initPts;
        setIsDrawing(true);
        setCurrentPoints(initPts);
      } else {
        const prevPts = currentPointsRef.current;
        const updatedPoints = [...prevPts.slice(0, -1), chartPoint];

        if (updatedPoints.length >= required) {
          commitMultiPointDrawing(updatedPoints);
        } else {
          // Add next preview step point
          const nextPts = [...updatedPoints, chartPoint];
          currentPointsRef.current = nextPts;
          setCurrentPoints(nextPts);
        }
      }
    } else {
      if (target === containerRef.current) {
        setSelectedId(null);
      }
    }
  };

  const endCreateAtClientXY = (clientX: number, clientY: number) => {
    if (!isCreationMode || !isDrawingRef.current || currentPointsRef.current.length < 2) return;

    if (activeTool === 'brush' && currentPointsRef.current.length >= 2) {
      commitMultiPointDrawing(currentPointsRef.current);
      dragStartPos.current = null;
      return;
    }

    if (!dragStartPos.current) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const dist = Math.hypot(x - dragStartPos.current.x, y - dragStartPos.current.y);

    const required = getRequiredPointCount(activeTool);
    if (required === 2 && dist > 15) {
      const chartPoint = toChartPoint(x, y);
      commitMultiPointDrawing([currentPointsRef.current[0], chartPoint]);
      dragStartPos.current = null;
    }
  };

  const moveCreateAtClientXY = (clientX: number, clientY: number) => {
    if (!isDrawingRef.current || currentPointsRef.current.length === 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const chartPoint = toChartPoint(x, y);

    if (activeTool === 'brush') {
      const nextPts = [...currentPointsRef.current, chartPoint];
      currentPointsRef.current = nextPts;
      setCurrentPoints(nextPts);
    } else {
      const nextPts = [...currentPointsRef.current.slice(0, -1), chartPoint];
      currentPointsRef.current = nextPts;
      setCurrentPoints(nextPts);
    }
  };

  const handleSvgMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    beginCreateAtClientXY(e.clientX, e.clientY, e.target);
  };

  const handleSvgMouseUp = (e: React.MouseEvent<SVGSVGElement>) => {
    endCreateAtClientXY(e.clientX, e.clientY);
  };

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    moveCreateAtClientXY(e.clientX, e.clientY);
  };

  const handleSvgTouchStart = (e: React.TouchEvent<SVGSVGElement>) => {
    if (!isCreationMode && activeTool !== 'eraser') return;
    if (e.touches.length !== 1) return;
    e.preventDefault();
    const t = e.touches[0];
    beginCreateAtClientXY(t.clientX, t.clientY, e.target);
  };

  const handleSvgTouchMove = (e: React.TouchEvent<SVGSVGElement>) => {
    if (!isDrawing || e.touches.length !== 1) return;
    e.preventDefault();
    const t = e.touches[0];
    moveCreateAtClientXY(t.clientX, t.clientY);
  };

  const handleSvgTouchEnd = (e: React.TouchEvent<SVGSVGElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const t = e.changedTouches[0];
    if (t) endCreateAtClientXY(t.clientX, t.clientY);
  };

  const handleSvgDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (isDrawing && activeTool === 'path' && currentPoints.length >= 2) {
      e.stopPropagation();
      e.preventDefault();
      commitMultiPointDrawing(currentPoints.slice(0, -1));
    }
  };

  // Window-level dragging for line body & endpoint handles
  const startDrag = (
    e: React.PointerEvent | React.MouseEvent,
    drawing: DrawingElement,
    mode: string
  ) => {
    if (isCreationMode || drawingsLocked || drawing.locked) return;
    e.stopPropagation();
    if ('preventDefault' in e) e.preventDefault();
    setSelectedId(drawing.id);

    setIsDragging(true);

    const startX = e.clientX;
    const startY = e.clientY;
    const initialPoints = drawing.points.map((p) => ({ ...p }));
    const initialDrawing: DrawingElement = {
      ...drawing,
      points: initialPoints.map((p) => ({ ...p })),
      extraData: drawing.extraData ? { ...drawing.extraData } : undefined,
    };

    dragRef.current = {
      active: true,
      mode,
      id: drawing.id,
      startX,
      startY,
      initialPoints,
      initialDrawing,
      latestDrawing: undefined,
    };
  };

  useEffect(() => {
    const commitDragMove = (updated: DrawingElement) => {
      dragRef.current.latestDrawing = updated;
      onUpdateDrawing(updated, { skipHistory: true });
    };

    const onWindowMouseMove = (e: MouseEvent) => {
      if (!dragRef.current.active) return;
      const { mode, id, startX, startY, initialPoints } = dragRef.current;
      const currentDrawing = drawingsRef.current.find((d) => d.id === id);
      if (!currentDrawing) return;

      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (mode === 'move_body') {
        const updatedPoints = initialPoints.map((p) => {
          const initScreen = getScreenPoint(p);
          const newScreenX = initScreen.x + dx;
          const newScreenY = initScreen.y + dy;
          return toChartPoint(newScreenX, newScreenY);
        });
        commitDragMove({ ...currentDrawing, points: updatedPoints });
      } else if (mode.startsWith('handle_')) {
        const idx = parseInt(mode.replace('handle_', ''), 10);
        if (!isNaN(idx) && idx >= 0 && idx < currentDrawing.points.length) {
          const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
          const updatedPoints = [...currentDrawing.points];
          updatedPoints[idx] = newPoint;
          commitDragMove({ ...currentDrawing, points: updatedPoints });
        }
      } else if (mode === 'pos_target') {
        const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
        const pts = [...currentDrawing.points];
        if (pts.length >= 2) {
          const isLong = currentDrawing.tool === 'long_position';
          const entryPrice = pts[0]?.price ?? newPoint.price ?? 0;
          const rawPrice = newPoint.price ?? entryPrice;
          const clampedPrice = isLong ? Math.max(entryPrice, rawPrice) : Math.min(entryPrice, rawPrice);
          pts[1] = { ...pts[1], price: clampedPrice };
          commitDragMove({ ...currentDrawing, points: pts });
        }
      } else if (mode === 'pos_stop') {
        const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
        const pts = [...currentDrawing.points];
        const isLong = currentDrawing.tool === 'long_position';
        const entryPrice = pts[0]?.price ?? newPoint.price ?? 0;
        const rawPrice = newPoint.price ?? entryPrice;
        const clampedPrice = isLong ? Math.min(entryPrice, rawPrice) : Math.max(entryPrice, rawPrice);
        if (pts.length >= 3) {
          pts[2] = { ...pts[2], price: clampedPrice };
          commitDragMove({ ...currentDrawing, points: pts });
        } else if (pts.length === 2) {
          pts.push({ ...newPoint, time: pts[1].time, price: clampedPrice });
          commitDragMove({ ...currentDrawing, points: pts });
        }
      } else if (mode === 'pos_width') {
        const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
        const pts = [...currentDrawing.points];
        if (pts.length >= 2) pts[1] = { ...pts[1], time: newPoint.time };
        if (pts.length >= 3) pts[2] = { ...pts[2], time: newPoint.time };
        commitDragMove({ ...currentDrawing, points: pts });
      } else if (mode === 'price_top') {
        const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
        const pts = [...currentDrawing.points];
        if (pts.length >= 2) {
          const p1Higher = (pts[0].price ?? 0) >= (pts[1].price ?? 0);
          if (p1Higher) {
            pts[0] = { ...pts[0], price: newPoint.price };
          } else {
            pts[1] = { ...pts[1], price: newPoint.price };
          }
          commitDragMove({ ...currentDrawing, points: pts });
        }
      } else if (mode === 'price_bottom') {
        const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
        const pts = [...currentDrawing.points];
        if (pts.length >= 2) {
          const p1Lower = (pts[0].price ?? 0) <= (pts[1].price ?? 0);
          if (p1Lower) {
            pts[0] = { ...pts[0], price: newPoint.price };
          } else {
            pts[1] = { ...pts[1], price: newPoint.price };
          }
          commitDragMove({ ...currentDrawing, points: pts });
        }
      } else if (mode === 'price_left') {
        const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
        const pts = [...currentDrawing.points];
        if (pts.length >= 2) {
          const p1Left = (pts[0].time ?? 0) <= (pts[1].time ?? 0);
          if (p1Left) {
            pts[0] = { ...pts[0], time: newPoint.time };
          } else {
            pts[1] = { ...pts[1], time: newPoint.time };
          }
          commitDragMove({ ...currentDrawing, points: pts });
        }
      } else if (mode === 'price_right') {
        const newPoint = toChartPoint(e.clientX - rect.left, e.clientY - rect.top);
        const pts = [...currentDrawing.points];
        if (pts.length >= 2) {
          const p1Right = (pts[0].time ?? 0) >= (pts[1].time ?? 0);
          if (p1Right) {
            pts[0] = { ...pts[0], time: newPoint.time };
          } else {
            pts[1] = { ...pts[1], time: newPoint.time };
          }
          commitDragMove({ ...currentDrawing, points: pts });
        }
      }
    };

    const onWindowTouchMove = (e: TouchEvent) => {
      if (!dragRef.current.active || e.touches.length !== 1) return;
      e.preventDefault();
      const t = e.touches[0];
      onWindowMouseMove({ clientX: t.clientX, clientY: t.clientY } as MouseEvent);
    };

    const onWindowMouseUp = () => {
      if (dragRef.current.active) {
        const initialD = dragRef.current.initialDrawing;
        const latestD = dragRef.current.latestDrawing;
        dragRef.current.active = false;
        dragRef.current.initialDrawing = undefined;
        dragRef.current.latestDrawing = undefined;
        setIsDragging(false);
        if (initialD && latestD && JSON.stringify(initialD.points) !== JSON.stringify(latestD.points)) {
          onUpdateDrawing(latestD, { prevOverride: initialD });
        }
      }
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      onWindowMouseMove(e as unknown as MouseEvent);
    };

    window.addEventListener('pointermove', onWindowPointerMove);
    window.addEventListener('pointerup', onWindowMouseUp);
    window.addEventListener('pointercancel', onWindowMouseUp);
    window.addEventListener('mousemove', onWindowMouseMove);
    window.addEventListener('mouseup', onWindowMouseUp);
    window.addEventListener('touchmove', onWindowTouchMove, { passive: false });
    window.addEventListener('touchend', onWindowMouseUp);
    return () => {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowMouseUp);
      window.removeEventListener('pointercancel', onWindowMouseUp);
      window.removeEventListener('mousemove', onWindowMouseMove);
      window.removeEventListener('mouseup', onWindowMouseUp);
      window.removeEventListener('touchmove', onWindowTouchMove);
      window.removeEventListener('touchend', onWindowMouseUp);
    };
  }, [getScreenPoint, toChartPoint, onUpdateDrawing]);

  const selectedDrawing = drawings.find((d) => d.id === selectedId);
  const [floatingToolbarPos, setFloatingToolbarPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem('tv_floating_draw_toolbar_pos');
      if (saved) return JSON.parse(saved);
    } catch {}
    return null;
  });
  const toolbarDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const floatingToolbarRef = useRef<HTMLDivElement | null>(null);

  // Floating Draggable Quick Toolbar over chart when a drawing is selected
  const renderFloatingToolbar = () => {
    if (!selectedDrawing || selectedDrawing.points.length === 0) return null;
    const sp = selectedDrawing.points.map((p) => getScreenPoint(p));
    const minX = Math.min(...sp.map((p) => p.x));
    const minY = Math.min(...sp.map((p) => p.y));

    const handleUpdateAndSave = (updates: Partial<DrawingElement>) => {
      const updated = { ...selectedDrawing, ...updates };
      onUpdateDrawing(updated);
      saveToolPreferences(selectedDrawing.tool, {
        color: updated.color,
        lineWidth: updated.lineWidth,
        lineStyle: updated.lineStyle,
        ...(updated.fillOpacity !== undefined ? { fillOpacity: updated.fillOpacity } : {}),
        ...(updated.extraData ? { extraData: updated.extraData } : {}),
      });
    };

    const showFillOpacity = isFillOpacityTool(selectedDrawing.tool);
    const currentFillOpacity = selectedDrawing.fillOpacity ?? getDefaultFillOpacity(selectedDrawing.tool);
    const toolbarWidth = showFillOpacity ? 620 : 460;
    const containerW = containerRef.current?.clientWidth || 1000;
    const containerH = containerRef.current?.clientHeight || 600;
    const isNarrow = containerW <= 768;
    const defaultX = isNarrow
      ? 8
      : Math.max(10, Math.min(minX, Math.max(10, containerW - toolbarWidth - 16)));
    const defaultY = isNarrow
      ? Math.max(58, Math.min(minY - 52, containerH - 56))
      : Math.max(10, Math.min(minY - 48, containerH - 54));

    const posX = floatingToolbarPos
      ? Math.max(8, Math.min(floatingToolbarPos.x, Math.max(8, containerW - (isNarrow ? 220 : 320))))
      : defaultX;
    const posY = floatingToolbarPos
      ? Math.max(8, Math.min(floatingToolbarPos.y, Math.max(8, containerH - 48)))
      : defaultY;

    return (
      <div
        ref={floatingToolbarRef}
        className="tv-floating-draw-toolbar"
        style={{
          position: 'absolute',
          left: posX,
          top: posY,
          zIndex: 55,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 8px',
          width: 'max-content',
          maxWidth: isNarrow ? 'calc(100% - 16px)' : 'calc(100% - 20px)',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          backgroundColor: 'rgba(30, 34, 45, 0.94)',
          backdropFilter: 'blur(8px)',
          border: '1px solid var(--tv-accent)',
          borderRadius: 8,
          boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
          pointerEvents: 'all',
        }}
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div
          title="Drag Floating Toolbar"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'grab',
            color: 'var(--tv-text-secondary)',
            padding: '2px 2px',
            touchAction: 'none',
            flexShrink: 0,
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.currentTarget.setPointerCapture(e.pointerId);
            toolbarDragRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              origX: posX,
              origY: posY,
            };
          }}
          onPointerMove={(e) => {
            if (!toolbarDragRef.current) return;
            const nextPos = {
              x: toolbarDragRef.current.origX + (e.clientX - toolbarDragRef.current.startX),
              y: toolbarDragRef.current.origY + (e.clientY - toolbarDragRef.current.startY),
            };
            setFloatingToolbarPos(nextPos);
          }}
          onPointerUp={(e) => {
            if (!toolbarDragRef.current) return;
            const finalPos = {
              x: Math.max(8, Math.min(toolbarDragRef.current.origX + (e.clientX - toolbarDragRef.current.startX), Math.max(8, containerW - 220))),
              y: Math.max(8, Math.min(toolbarDragRef.current.origY + (e.clientY - toolbarDragRef.current.startY), Math.max(8, containerH - 48))),
            };
            toolbarDragRef.current = null;
            setFloatingToolbarPos(finalPos);
            try {
              localStorage.setItem('tv_floating_draw_toolbar_pos', JSON.stringify(finalPos));
            } catch {}
          }}
        >
          <GripVertical size={14} />
        </div>
          {PALETTE.map((c) => (
            <div
              key={c}
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                backgroundColor: c,
                cursor: 'pointer',
                border:
                  selectedDrawing.color === c ? '2px solid var(--tv-accent)' : '1px solid var(--tv-border)',
              }}
              onClick={() => handleUpdateAndSave({ color: c })}
              title={`Set color: ${c}`}
            />
          ))}

          {/* Native Color Picker */}
          <input
            type="color"
            value={selectedDrawing.color || '#ffffff'}
            onChange={(e) => handleUpdateAndSave({ color: e.target.value })}
            style={{
              width: 18,
              height: 18,
              border: 'none',
              padding: 0,
              background: 'transparent',
              cursor: 'pointer',
              borderRadius: 3,
            }}
            title="Custom color"
          />

          <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />

          {[1, 2, 3, 4].map((w) => (
            <button
              key={w}
              style={{
                width: 18,
                height: 18,
                fontSize: 10,
                fontWeight: 700,
                borderRadius: 3,
                border: selectedDrawing.lineWidth === w ? '1px solid var(--tv-accent)' : 'none',
                backgroundColor:
                  selectedDrawing.lineWidth === w ? 'var(--tv-bg-tertiary)' : 'transparent',
                color: 'var(--tv-text-primary)',
                cursor: 'pointer',
              }}
              onClick={() => handleUpdateAndSave({ lineWidth: w })}
              title={`${w}px line width`}
            >
              {w}
            </button>
          ))}

          <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />

          {/* Line Style */}
          {(['solid', 'dashed', 'dotted'] as const).map((st) => (
            <button
              key={st}
              style={{
                padding: '2px 4px',
                fontSize: 9,
                borderRadius: 3,
                border: (selectedDrawing.lineStyle || 'solid') === st ? '1px solid var(--tv-accent)' : 'none',
                backgroundColor:
                  (selectedDrawing.lineStyle || 'solid') === st ? 'var(--tv-bg-tertiary)' : 'transparent',
                color: 'var(--tv-text-primary)',
                cursor: 'pointer',
              }}
              onClick={() => handleUpdateAndSave({ lineStyle: st })}
              title={`Line style: ${st}`}
            >
              {st === 'solid' ? '—' : st === 'dashed' ? '- -' : '···'}
            </button>
          ))}

          {/* Background Opacity for Range / Position / Filled Tools */}
          {showFillOpacity && (
            <>
              <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />
              <div
                style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                title={`Background Opacity: ${Math.round(currentFillOpacity * 100)}%`}
              >
                <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)', fontWeight: 600 }}>Op</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round(currentFillOpacity * 100)}
                  onChange={(e) => handleUpdateAndSave({ fillOpacity: Number(e.target.value) / 100 })}
                  aria-label="Drawing background opacity"
                  style={{ width: 62, height: 14, accentColor: 'var(--tv-accent)', cursor: 'pointer' }}
                />
                <span
                  style={{
                    fontSize: 10,
                    color: 'var(--tv-text-primary)',
                    fontVariantNumeric: 'tabular-nums',
                    minWidth: 28,
                    textAlign: 'right',
                  }}
                >
                  {Math.round(currentFillOpacity * 100)}%
                </span>
              </div>
            </>
          )}

          {/* Path & Curve specific controls */}
          {(selectedDrawing.tool === 'path' || selectedDrawing.tool === 'curve') && (
            <>
              <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />
              <button
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  padding: '2px 6px',
                  borderRadius: 3,
                  backgroundColor: selectedDrawing.extraData?.leftEnd === 'arrow' ? 'rgba(41,98,255,0.2)' : 'transparent',
                  border: selectedDrawing.extraData?.leftEnd === 'arrow' ? '1px solid var(--tv-accent)' : '1px solid var(--tv-border)',
                  color: selectedDrawing.extraData?.leftEnd === 'arrow' ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
                onClick={() => {
                  const cur = selectedDrawing.extraData?.leftEnd === 'arrow' ? 'normal' : 'arrow';
                  handleUpdateAndSave({ extraData: { ...(selectedDrawing.extraData || {}), leftEnd: cur } });
                }}
                title="Toggle Start Arrow"
              >
                ←
              </button>
              <button
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  padding: '2px 6px',
                  borderRadius: 3,
                  backgroundColor: (selectedDrawing.extraData?.rightEnd ?? (selectedDrawing.tool === 'path' ? 'arrow' : 'normal')) === 'arrow' ? 'rgba(41,98,255,0.2)' : 'transparent',
                  border: (selectedDrawing.extraData?.rightEnd ?? (selectedDrawing.tool === 'path' ? 'arrow' : 'normal')) === 'arrow' ? '1px solid var(--tv-accent)' : '1px solid var(--tv-border)',
                  color: (selectedDrawing.extraData?.rightEnd ?? (selectedDrawing.tool === 'path' ? 'arrow' : 'normal')) === 'arrow' ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
                onClick={() => {
                  const isArrow = (selectedDrawing.extraData?.rightEnd ?? (selectedDrawing.tool === 'path' ? 'arrow' : 'normal')) === 'arrow';
                  handleUpdateAndSave({ extraData: { ...(selectedDrawing.extraData || {}), rightEnd: isArrow ? 'normal' : 'arrow' } });
                }}
                title="Toggle End Arrow"
              >
                →
              </button>
            </>
          )}

          {selectedDrawing.tool === 'path' && (
            <>
              <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />
              <button
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 2,
                  fontSize: 10,
                  padding: '2px 6px',
                  borderRadius: 3,
                  backgroundColor: 'var(--tv-bg-tertiary)',
                  border: '1px solid var(--tv-border)',
                  color: 'var(--tv-text-primary)',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
                onClick={() => {
                  const pts = selectedDrawing.points;
                  if (pts.length >= 2) {
                    const last = getScreenPoint(pts[pts.length - 1]);
                    const prev = getScreenPoint(pts[pts.length - 2]);
                    const dx = last.x - prev.x;
                    const dy = last.y - prev.y;
                    const newScreenX = last.x + (Math.abs(dx) > 5 ? dx : 35);
                    const newScreenY = last.y + (Math.abs(dy) > 5 ? dy : -20);
                    const newPt = toChartPoint(newScreenX, newScreenY);
                    handleUpdateAndSave({ points: [...pts, newPt] });
                  }
                }}
                title="Add new vertex point to path"
              >
                + Point
              </button>
              {selectedDrawing.points.length > 2 && (
                <button
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    fontSize: 10,
                    padding: '2px 6px',
                    borderRadius: 3,
                    backgroundColor: 'var(--tv-bg-tertiary)',
                    border: '1px solid var(--tv-border)',
                    color: 'var(--tv-text-secondary)',
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    const pts = selectedDrawing.points;
                    handleUpdateAndSave({ points: pts.slice(0, -1) });
                  }}
                  title="Remove last vertex from path"
                >
                  - Point
                </button>
              )}
            </>
          )}

          <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />

          {/* Clone */}
          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--tv-text-secondary)',
            }}
            onClick={() => onCloneDrawing?.(selectedDrawing.id)}
            title="Clone / Duplicate"
          >
            <Copy size={13} />
          </button>

          {/* Lock / Unlock */}
          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: selectedDrawing.locked ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
            }}
            onClick={() => handleUpdateAndSave({ locked: !selectedDrawing.locked })}
            title={selectedDrawing.locked ? 'Unlock' : 'Lock'}
          >
            {selectedDrawing.locked ? <Lock size={13} /> : <Unlock size={13} />}
          </button>

          {/* Tool Settings Button */}
          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--tv-text-secondary)',
            }}
            onClick={() => onOpenDrawingSettings?.(selectedDrawing)}
            title="Tool Settings (Double-click drawing)"
          >
            <Settings size={13} />
          </button>

          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              marginLeft: 'auto',
            }}
            onClick={() => {
              onDeleteDrawing?.(selectedDrawing.id);
              setSelectedId(null);
            }}
            title="Delete Drawing (Del)"
          >
            <Trash2 size={13} color="var(--tv-red)" />
          </button>

          <button
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--tv-text-secondary)',
              marginLeft: 2,
            }}
            onClick={() => setSelectedId(null)}
            title="Close Options (Esc)"
          >
            <X size={13} />
          </button>
        </div>
    );
  };

  const drawingTapRef = useRef<{ id: string; time: number; x: number; y: number } | null>(null);

  const isLockedForPointer = (d: DrawingElement, isPreview: boolean) =>
    isPreview || isCreationMode || ((drawingsLocked || Boolean(d.locked)) && activeTool !== 'eraser');

  // Helper for drawing interaction handlers (right click context menu & double click settings)
  const getDrawingHandlers = (d: DrawingElement, isPreview: boolean) => ({
    onMouseDown: !isPreview && !drawingsLocked && !d.locked
      ? (e: React.MouseEvent) => {
          e.stopPropagation();
        }
      : undefined,
    onTouchStart: !isPreview && !drawingsLocked && !d.locked
      ? (e: React.TouchEvent) => {
          e.stopPropagation();
        }
      : undefined,
    onClick: activeTool === 'eraser' && !isPreview
      ? (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          onDeleteDrawing?.(d.id);
        }
      : undefined,
    onContextMenu: !isPreview
      ? (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          setSelectedId(d.id);
          onDrawingContextMenu?.(e, d);
        }
      : undefined,
    onDoubleClick: !isPreview
      ? (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          setSelectedId(d.id);
          onOpenDrawingSettings?.(d);
        }
      : undefined,
    onTouchEnd: !isPreview
      ? (e: React.TouchEvent) => {
          if (e.changedTouches.length !== 1) return;
          const t = e.changedTouches[0];
          const now = Date.now();
          const prev = drawingTapRef.current;
          if (
            prev &&
            prev.id === d.id &&
            now - prev.time < 350 &&
            Math.hypot(t.clientX - prev.x, t.clientY - prev.y) < 32
          ) {
            drawingTapRef.current = null;
            e.stopPropagation();
            setSelectedId(d.id);
            onOpenDrawingSettings?.(d);
          } else {
            drawingTapRef.current = { id: d.id, time: now, x: t.clientX, y: t.clientY };
          }
        }
      : undefined,
  });

  // Render a specific drawing (committed or live preview)
  const renderDrawing = (d: DrawingElement, isPreview: boolean = false) => {
    if (d.points.length === 0) return null;
    const sp = d.points.map((p) => getScreenPoint(p));
    const p1 = sp[0];
    const p2 = sp[1] || sp[0];
    const isSelected = selectedId === d.id && !isPreview;

    switch (d.tool) {
      // 1. Lines
      case 'trendline':
      case 'info_line': {
        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={isPreview ? '4 4' : undefined}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <>
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="var(--tv-accent)"
                  strokeWidth={d.lineWidth + 4}
                  opacity={0.3}
                  pointerEvents="none"
                />
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={16}
                  fill="transparent"
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={7}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={16}
                  fill="transparent"
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={7}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
              </>
            )}
          </g>
        );
      }

      case 'ray': {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const extX = p1.x + dx * 20;
        const extY = p1.y + dy * 20;

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={extX}
                y2={extY}
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={extX}
              y2={extY}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={isPreview ? '4 4' : undefined}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <>
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={16}
                  fill="transparent"
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={7}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={16}
                  fill="transparent"
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={7}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
              </>
            )}
          </g>
        );
      }

      case 'horizontal': {
        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <line
                x1={0}
                y1={p1.y}
                x2={3000}
                y2={p1.y}
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <line
              x1={0}
              y1={p1.y}
              x2={3000}
              y2={p1.y}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={isPreview ? '4 4' : undefined}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <circle
                cx={p1.x}
                cy={p1.y}
                r={7}
                fill="#ffffff"
                stroke="var(--tv-accent)"
                strokeWidth={2}
                style={{ cursor: 'ns-resize', pointerEvents: 'all' }}
                onPointerDown={(e) => startDrag(e, d, 'handle_0')}
              />
            )}
            {d.points[0].price !== undefined && (
              <rect
                x={10}
                y={p1.y - 10}
                width={70}
                height={20}
                rx={3}
                fill={d.color.toLowerCase() === '#ffffff' ? '#1e222d' : d.color}
                stroke={d.color.toLowerCase() === '#ffffff' ? '#ffffff' : 'none'}
                strokeWidth={1}
                opacity={0.95}
                pointerEvents="none"
              />
            )}
            {d.points[0].price !== undefined && (
              <text
                x={45}
                y={p1.y + 4}
                fill="#ffffff"
                fontSize={10}
                fontWeight={600}
                textAnchor="middle"
                pointerEvents="none"
              >
                {d.points[0].price.toFixed(2)}
              </text>
            )}
          </g>
        );
      }

      case 'vertical': {
        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <line
                x1={p1.x}
                y1={0}
                x2={p1.x}
                y2={2000}
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <line
              x1={p1.x}
              y1={0}
              x2={p1.x}
              y2={2000}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={isPreview ? '4 4' : undefined}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <circle
                cx={p1.x}
                cy={p1.y}
                r={7}
                fill="#ffffff"
                stroke="var(--tv-accent)"
                strokeWidth={2}
                style={{ cursor: 'ew-resize', pointerEvents: 'all' }}
                onPointerDown={(e) => startDrag(e, d, 'handle_0')}
              />
            )}
          </g>
        );
      }

      case 'cross_line': {
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <line x1={0} y1={p1.y} x2={3000} y2={p1.y} stroke={d.color} strokeWidth={d.lineWidth} strokeDasharray={d.lineStyle === 'dashed' ? '4 4' : d.lineStyle === 'dotted' ? '2 2' : undefined} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            <line x1={p1.x} y1={0} x2={p1.x} y2={2000} stroke={d.color} strokeWidth={d.lineWidth} strokeDasharray={d.lineStyle === 'dashed' ? '4 4' : d.lineStyle === 'dotted' ? '2 2' : undefined} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            {isSelected && (
              <circle cx={p1.x} cy={p1.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'move', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
            )}
          </g>
        );
      }

      case 'trend_angle': {
        const dx = p2.x - p1.x;
        const dy = p1.y - p2.y;
        const deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <line x1={p1.x} y1={p1.y} x2={p1.x + 65} y2={p1.y} stroke={d.color} strokeWidth={1} strokeDasharray="3 3" opacity={0.6} pointerEvents="none" />
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={d.color} strokeWidth={d.lineWidth} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            <rect x={p1.x + 22} y={p1.y - 20} width={42} height={18} rx={3} fill="#1e222d" stroke={d.color} strokeWidth={1} pointerEvents="none" />
            <text x={p1.x + 43} y={p1.y - 8} fill="#ffffff" fontSize={10} fontWeight={700} textAnchor="middle" pointerEvents="none">
              {deg}°
            </text>
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
              </>
            )}
          </g>
        );
      }

      case 'arrow': {
        const ang = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        const headLen = 12;
        const a1x = p2.x - headLen * Math.cos(ang - Math.PI / 6);
        const a1y = p2.y - headLen * Math.sin(ang - Math.PI / 6);
        const a2x = p2.x - headLen * Math.cos(ang + Math.PI / 6);
        const a2y = p2.y - headLen * Math.sin(ang + Math.PI / 6);
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all', touchAction: 'none' }} {...getDrawingHandlers(d, isPreview)}>
            {!isPreview && (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="transparent"
                strokeWidth={22}
                style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={isPreview ? '4 4' : d.lineStyle === 'dashed' ? '6 6' : d.lineStyle === 'dotted' ? '2 4' : undefined}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            <polygon points={`${p2.x},${p2.y} ${a1x},${a1y} ${a2x},${a2y}`} fill={d.color} pointerEvents="none" />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={6} fill="#131722" stroke="#2962ff" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={6} fill="#131722" stroke="#2962ff" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
              </>
            )}
          </g>
        );
      }

      case 'anchored_vwap': {
        const anchorTime = d.points[0]?.time ?? 0;
        const avwapPts: string[] = [];
        if (candles && candles.length > 0 && anchorTime > 0) {
          let cumTV = 0;
          let cumV = 0;
          for (const c of candles) {
            if (c.time < anchorTime) continue;
            const tp = (c.high + c.low + c.close) / 3;
            cumTV += tp * c.volume;
            cumV += c.volume;
            const val = cumV > 0 ? cumTV / cumV : tp;
            const pt = getScreenPoint({ x: p1.x, y: p1.y, time: c.time, price: val });
            avwapPts.push(`${pt.x},${pt.y}`);
          }
        }
        const polyStr = avwapPts.length >= 2 ? avwapPts.join(' ') : `${p1.x},${p1.y} ${p1.x + 180},${p1.y}`;
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <polyline points={polyStr} fill="none" stroke={d.color || '#ffeb3b'} strokeWidth={d.lineWidth || 2} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            <circle cx={p1.x} cy={p1.y} r={5} fill={d.color || '#ffeb3b'} stroke="#131722" strokeWidth={1.5} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
            <rect x={p1.x - 24} y={p1.y - 24} width={48} height={16} rx={3} fill="#1e222d" stroke={d.color || '#ffeb3b'} strokeWidth={1} pointerEvents="none" />
            <text x={p1.x} y={p1.y - 12.5} fill={d.color || '#ffeb3b'} fontSize={9.5} fontWeight={700} textAnchor="middle" pointerEvents="none">AVWAP</text>
          </g>
        );
      }

      case 'xabcd_pattern':
      case 'abcd_pattern': {
        const isXabcd = d.tool === 'xabcd_pattern';
        const labels = isXabcd ? ['X', 'A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D'];
        const polyStr = sp.map((p) => `${p.x},${p.y}`).join(' ');
        const col = d.color && d.color !== DEFAULT_TOOL_COLOR ? d.color : '#2962ff';

        const ratioText = (numIdx: number, denStartIdx: number, denEndIdx: number, refStartIdx: number) => {
          const pNum = d.points[numIdx]?.price;
          const pRef = d.points[refStartIdx]?.price;
          const pD1 = d.points[denStartIdx]?.price;
          const pD2 = d.points[denEndIdx]?.price;
          if (pNum === undefined || pRef === undefined || pD1 === undefined || pD2 === undefined) return '';
          const den = Math.abs(pD2 - pD1);
          if (den === 0) return '';
          return (Math.abs(pNum - pRef) / den).toFixed(3);
        };

        const r1 = isXabcd && sp.length >= 3 ? ratioText(2, 0, 1, 1) : !isXabcd && sp.length >= 3 ? ratioText(2, 0, 1, 1) : '';
        const r2 = isXabcd && sp.length >= 4 ? ratioText(3, 1, 2, 2) : !isXabcd && sp.length >= 4 ? ratioText(3, 1, 2, 2) : '';
        const r3 = isXabcd && sp.length >= 5 ? ratioText(4, 2, 3, 3) : '';
        const r4 = isXabcd && sp.length >= 5 ? ratioText(4, 0, 1, 1) : '';

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all', touchAction: 'none' }} {...getDrawingHandlers(d, isPreview)}>
            {sp.length >= 3 && (
              <polygon points={`${sp[0].x},${sp[0].y} ${sp[1].x},${sp[1].y} ${sp[2].x},${sp[2].y}`} fill={col} fillOpacity={0.16} stroke="none" />
            )}
            {isXabcd && sp.length >= 5 && (
              <polygon points={`${sp[2].x},${sp[2].y} ${sp[3].x},${sp[3].y} ${sp[4].x},${sp[4].y}`} fill={col} fillOpacity={0.16} stroke="none" />
            )}
            {/* TradingView dotted harmonic ratio lines */}
            {sp.length >= 3 && (
              <g pointerEvents="none">
                <line x1={sp[0].x} y1={sp[0].y} x2={sp[2].x} y2={sp[2].y} stroke={col} strokeWidth={1} strokeDasharray="3 3" opacity={0.8} />
                {r1 && (
                  <text x={(sp[0].x + sp[2].x) / 2} y={(sp[0].y + sp[2].y) / 2 - 4} fill={col} fontSize={10} fontWeight={600} textAnchor="middle">
                    {r1}
                  </text>
                )}
              </g>
            )}
            {sp.length >= 4 && (
              <g pointerEvents="none">
                <line x1={sp[1].x} y1={sp[1].y} x2={sp[3].x} y2={sp[3].y} stroke={col} strokeWidth={1} strokeDasharray="3 3" opacity={0.8} />
                {r2 && (
                  <text x={(sp[1].x + sp[3].x) / 2} y={(sp[1].y + sp[3].y) / 2 - 4} fill={col} fontSize={10} fontWeight={600} textAnchor="middle">
                    {r2}
                  </text>
                )}
              </g>
            )}
            {isXabcd && sp.length >= 5 && (
              <>
                <g pointerEvents="none">
                  <line x1={sp[2].x} y1={sp[2].y} x2={sp[4].x} y2={sp[4].y} stroke={col} strokeWidth={1} strokeDasharray="3 3" opacity={0.8} />
                  {r3 && (
                    <text x={(sp[2].x + sp[4].x) / 2} y={(sp[2].y + sp[4].y) / 2 - 4} fill={col} fontSize={10} fontWeight={600} textAnchor="middle">
                      {r3}
                    </text>
                  )}
                </g>
                <g pointerEvents="none">
                  <line x1={sp[0].x} y1={sp[0].y} x2={sp[4].x} y2={sp[4].y} stroke={col} strokeWidth={1} strokeDasharray="3 3" opacity={0.65} />
                  {r4 && (
                    <text x={(sp[0].x + sp[4].x) / 2} y={(sp[0].y + sp[4].y) / 2 - 4} fill={col} fontSize={10} fontWeight={600} textAnchor="middle">
                      {r4}
                    </text>
                  )}
                </g>
              </>
            )}
            <polyline points={polyStr} fill="none" stroke={col} strokeWidth={d.lineWidth || 2} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab', touchAction: 'none' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            {sp.map((p, idx) => (
              <g key={idx}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 6 : 4}
                  fill={isSelected ? '#131722' : col}
                  stroke={isSelected ? '#2962ff' : col}
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: isSelected ? 'all' : 'none', touchAction: 'none' }}
                  onPointerDown={isSelected ? (e) => startDrag(e, d, `handle_${idx}`) : undefined}
                />
                <rect x={p.x - 9} y={p.y - 22} width={18} height={15} rx={3} fill={col} pointerEvents="none" />
                <text x={p.x} y={p.y - 11.5} fill="#ffffff" fontSize={10} fontWeight={700} textAnchor="middle" pointerEvents="none">{labels[idx] || idx}</text>
              </g>
            ))}
          </g>
        );
      }

      case 'extended_line': {
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const x1 = p1.x - dx * 25;
        const y1 = p1.y - dy * 25;
        const x2 = p2.x + dx * 25;
        const y2 = p2.y + dy * 25;

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            {!isPreview && (
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={isPreview ? '4 4' : d.lineStyle === 'dashed' ? '6 6' : d.lineStyle === 'dotted' ? '2 4' : undefined}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'nwse-resize', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'nwse-resize', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
              </>
            )}
          </g>
        );
      }

      case 'horizontal_ray': {
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            {!isPreview && (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={3000}
                y2={p1.y}
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <line
              x1={p1.x}
              y1={p1.y}
              x2={3000}
              y2={p1.y}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={isPreview ? '4 4' : d.lineStyle === 'dashed' ? '6 6' : d.lineStyle === 'dotted' ? '2 4' : undefined}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'ns-resize', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
            )}
          </g>
        );
      }

      case 'parallel_channel': {
        const p3 = sp[2] || { x: p1.x, y: p1.y + 40 };
        const offY = p3.y - p1.y;

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <polygon
              points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p2.x},${p2.y + offY} ${p1.x},${p1.y + offY}`}
              fill="transparent"
              stroke="none"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={d.color} strokeWidth={d.lineWidth} />
            <line x1={p1.x} y1={p1.y + offY} x2={p2.x} y2={p2.y + offY} stroke={d.color} strokeWidth={d.lineWidth} />
            <line x1={p1.x} y1={p1.y + offY / 2} x2={p2.x} y2={p2.y + offY / 2} stroke={d.color} strokeWidth={1} strokeDasharray="4 4" />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'nwse-resize', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'nwse-resize', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
                <circle cx={p3.x} cy={p3.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'ns-resize', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_2')} />
              </>
            )}
          </g>
        );
      }

      case 'triangle': {
        const p3 = sp[2] || { x: (p1.x + p2.x) / 2, y: Math.min(p1.y, p2.y) - 50 };
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <polygon
              points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
              fill="transparent"
              stroke={d.color}
              strokeWidth={d.lineWidth}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
                <circle cx={p3.x} cy={p3.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_2')} />
              </>
            )}
          </g>
        );
      }

      case 'text':
      case 'sticky_note': {
        const txt = d.text || 'Text Note';
        const boxW = Math.max(80, txt.length * 8.5 + 20);
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <rect
              x={p1.x - 4}
              y={p1.y - 18}
              width={boxW}
              height={26}
              rx={4}
              fill="#1e222d"
              stroke={d.color}
              strokeWidth={1.5}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            <text x={p1.x + 6} y={p1.y} fill={d.color} fontSize={12} fontWeight={600} pointerEvents="none">
              {txt}
            </text>
            {isSelected && (
              <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'move', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
            )}
          </g>
        );
      }

      case 'callout': {
        const txt = d.text || 'Callout';
        const boxW = Math.max(75, txt.length * 8.5 + 20);
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={d.color} strokeWidth={1.5} strokeDasharray="3 3" />
            <rect
              x={p2.x - 4}
              y={p2.y - 18}
              width={boxW}
              height={26}
              rx={6}
              fill="#131722"
              stroke={d.color}
              strokeWidth={1.5}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            <text x={p2.x + 6} y={p2.y} fill="#ffffff" fontSize={11} fontWeight={600} pointerEvents="none">
              {txt}
            </text>
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'move', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
              </>
            )}
          </g>
        );
      }

      case 'price_label': {
        const priceVal = d.points[0]?.price !== undefined ? d.points[0].price.toFixed(2) : 'Price';
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <rect
              x={p1.x}
              y={p1.y - 12}
              width={76}
              height={24}
              rx={4}
              fill={d.color}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            <text x={p1.x + 38} y={p1.y + 4} fill="#ffffff" fontSize={11} fontWeight={700} textAnchor="middle" pointerEvents="none">
              {priceVal}
            </text>
            {isSelected && (
              <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'move', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
            )}
          </g>
        );
      }

      case 'brush': {
        const pathD = sp.reduce((acc, p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`), '');
        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            {!isPreview && (
              <path
                d={pathD}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <path
              d={pathD}
              fill="none"
              stroke={d.color}
              strokeWidth={d.lineWidth || 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
          </g>
        );
      }

      // 2. Multi-point Path (TradingView exact: polyline + end arrow + clean handles)
      case 'path': {
        const polyPoints = sp.map((p) => `${p.x},${p.y}`).join(' ');
        const dashArr = isPreview
          ? '4 4'
          : d.lineStyle === 'dashed'
          ? '6 4'
          : d.lineStyle === 'dotted'
          ? '2 3'
          : undefined;
        const hasRightArrow = (d.extraData?.rightEnd ?? 'arrow') === 'arrow';
        const hasLeftArrow = d.extraData?.leftEnd === 'arrow';

        const buildChevron = (from: { x: number; y: number }, to: { x: number; y: number }) => {
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          if (Math.hypot(dx, dy) < 6) return null;
          const ang = Math.atan2(dy, dx);
          const headLen = Math.max(9, (d.lineWidth || 2) * 3.8);
          const spread = Math.PI / 6.5;
          const ax1 = to.x - headLen * Math.cos(ang - spread);
          const ay1 = to.y - headLen * Math.sin(ang - spread);
          const ax2 = to.x - headLen * Math.cos(ang + spread);
          const ay2 = to.y - headLen * Math.sin(ang + spread);
          return `${ax1},${ay1} ${to.x},${to.y} ${ax2},${ay2}`;
        };

        const endArrowPts = hasRightArrow && sp.length >= 2 ? buildChevron(sp[sp.length - 2], sp[sp.length - 1]) : null;
        const startArrowPts = hasLeftArrow && sp.length >= 2 ? buildChevron(sp[1], sp[0]) : null;

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <polyline
                points={polyPoints}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <polyline
              points={polyPoints}
              fill="none"
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={dashArr}
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {endArrowPts && (
              <polyline
                points={endArrowPts}
                fill="none"
                stroke={d.color}
                strokeWidth={d.lineWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
            {startArrowPts && (
              <polyline
                points={startArrowPts}
                fill="none"
                stroke={d.color}
                strokeWidth={d.lineWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
            {/* TradingView vertex anchor handles (shown only when selected) */}
            {isSelected &&
              sp.map((p, idx) => (
                <g key={idx}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={14}
                    fill="transparent"
                    style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                    onPointerDown={(e) => startDrag(e, d, `handle_${idx}`)}
                  />
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={5.5}
                    fill="#131722"
                    stroke="var(--tv-accent)"
                    strokeWidth={2}
                    style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                    onPointerDown={(e) => startDrag(e, d, `handle_${idx}`)}
                  />
                </g>
              ))}
          </g>
        );
      }

      // 2b. Smooth 3-Point Curve (TradingView Curve tool: curve passes directly through p1, p3, p2)
      case 'curve': {
        const midPt = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const p3 = sp[2] || midPt;
        const ctrl = {
          x: 2 * p3.x - 0.5 * (p1.x + p2.x),
          y: 2 * p3.y - 0.5 * (p1.y + p2.y),
        };
        const curvePath = `M ${p1.x} ${p1.y} Q ${ctrl.x} ${ctrl.y} ${p2.x} ${p2.y}`;
        const dashArr = isPreview
          ? '4 4'
          : d.lineStyle === 'dashed'
          ? '6 4'
          : d.lineStyle === 'dotted'
          ? '2 3'
          : undefined;
        const hasRightArrow = d.extraData?.rightEnd === 'arrow';
        const hasLeftArrow = d.extraData?.leftEnd === 'arrow';

        const buildChevron = (from: { x: number; y: number }, to: { x: number; y: number }) => {
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          if (Math.hypot(dx, dy) < 6) return null;
          const ang = Math.atan2(dy, dx);
          const headLen = Math.max(9, (d.lineWidth || 2) * 3.8);
          const spread = Math.PI / 6.5;
          return `${to.x - headLen * Math.cos(ang - spread)},${to.y - headLen * Math.sin(ang - spread)} ${to.x},${to.y} ${to.x - headLen * Math.cos(ang + spread)},${to.y - headLen * Math.sin(ang + spread)}`;
        };

        const endArrowPts = hasRightArrow ? buildChevron(ctrl, p2) : null;
        const startArrowPts = hasLeftArrow ? buildChevron(ctrl, p1) : null;

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <path
                d={curvePath}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            <path
              d={curvePath}
              fill="none"
              stroke={d.color}
              strokeWidth={d.lineWidth}
              strokeDasharray={dashArr}
              strokeLinecap="round"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {endArrowPts && (
              <polyline points={endArrowPts} fill="none" stroke={d.color} strokeWidth={d.lineWidth} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
            )}
            {startArrowPts && (
              <polyline points={startArrowPts} fill="none" stroke={d.color} strokeWidth={d.lineWidth} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
            )}
            {isSelected && (
              <>
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={5.5}
                  fill="#131722"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={5.5}
                  fill="#131722"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
                <circle
                  cx={p3.x}
                  cy={p3.y}
                  r={5.5}
                  fill="#131722"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_2')}
                />
              </>
            )}
          </g>
        );
      }

      // 3. Head and Shoulders (7-point TradingView pattern: Start, LS, Neck1, Head, Neck2, RS, End)
      case 'head_and_shoulders': {
        const polyPoints = sp.map((p) => `${p.x},${p.y}`).join(' ');
        const col = d.color && d.color !== DEFAULT_TOOL_COLOR ? d.color : '#2962ff';

        // Extended Neckline through sp[2] (Neck1) and sp[4] (Neck2)
        let neckStart = sp[0];
        let neckEnd = sp[sp.length - 1];
        if (sp.length >= 5 && Math.abs(sp[4].x - sp[2].x) > 1) {
          const slope = (sp[4].y - sp[2].y) / (sp[4].x - sp[2].x);
          const xMin = Math.min(...sp.map((p) => p.x)) - 15;
          const xMax = Math.max(...sp.map((p) => p.x)) + 15;
          neckStart = { x: xMin, y: sp[2].y + slope * (xMin - sp[2].x) };
          neckEnd = { x: xMax, y: sp[2].y + slope * (xMax - sp[2].x) };
        }

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all', touchAction: 'none' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <polyline
                points={polyPoints}
                fill="none"
                stroke="transparent"
                strokeWidth={24}
                style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}
            {/* Shaded Shoulders & Head triangles down to neckline */}
            {sp.length >= 3 && (
              <polygon points={`${sp[0].x},${sp[0].y} ${sp[1].x},${sp[1].y} ${sp[2].x},${sp[2].y}`} fill={col} opacity={0.16} pointerEvents="none" />
            )}
            {sp.length >= 5 && (
              <polygon points={`${sp[2].x},${sp[2].y} ${sp[3].x},${sp[3].y} ${sp[4].x},${sp[4].y}`} fill={col} opacity={0.16} pointerEvents="none" />
            )}
            {sp.length >= 7 && (
              <polygon points={`${sp[4].x},${sp[4].y} ${sp[5].x},${sp[5].y} ${sp[6].x},${sp[6].y}`} fill={col} opacity={0.16} pointerEvents="none" />
            )}
            {/* Connected pattern line */}
            <polyline
              points={polyPoints}
              fill="none"
              stroke={col}
              strokeWidth={d.lineWidth || 2}
              strokeLinejoin="round"
              strokeLinecap="round"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {/* Extended Neckline through Neck1 (2) and Neck2 (4) */}
            {sp.length >= 5 && (
              <line
                x1={neckStart.x}
                y1={neckStart.y}
                x2={neckEnd.x}
                y2={neckEnd.y}
                stroke={col}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                pointerEvents="none"
              />
            )}
            {/* Labels and handles */}
            {sp.map((p, idx) => {
              const label =
                idx === 1
                  ? 'Left Shoulder'
                  : idx === 3
                  ? 'Head'
                  : idx === 5
                  ? 'Right Shoulder'
                  : '';
              const neckY = sp.length >= 5 ? (sp[2].y + sp[4].y) / 2 : sp[0].y;
              const isAboveNeck = p.y <= neckY;

              return (
                <g key={idx}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isSelected ? 6 : 4}
                    fill={isSelected ? '#131722' : col}
                    stroke={isSelected ? '#2962ff' : col}
                    strokeWidth={2}
                    style={{ cursor: 'pointer', pointerEvents: isSelected ? 'all' : 'none', touchAction: 'none' }}
                    onPointerDown={isSelected ? (e) => startDrag(e, d, `handle_${idx}`) : undefined}
                  />
                  {label && (
                    <g transform={`translate(${p.x}, ${isAboveNeck ? p.y - 24 : p.y + 8})`} pointerEvents="none">
                      <rect
                        x={-label.length * 3.3 - 6}
                        y={0}
                        width={label.length * 6.6 + 12}
                        height={16}
                        rx={3}
                        fill={col}
                      />
                      <text
                        x={0}
                        y={11.5}
                        fill="#ffffff"
                        fontSize={10}
                        fontWeight={700}
                        textAnchor="middle"
                      >
                        {label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      }

      // 4. Fibonacci Retracement (100% TradingView Parity)
      case 'fibonacci': {
        const fibOpts = mergeFibOptions(d.extraData);
        const left = fibOpts.extendLeft ? 0 : Math.min(p1.x, p2.x);
        const right = fibOpts.extendRight ? 3000 : Math.max(p1.x, p2.x, left + 200);

        const pStartY = fibOpts.reverse ? p2.y : p1.y;
        const pEndY = fibOpts.reverse ? p1.y : p2.y;
        const pStartPrice = fibOpts.reverse ? d.points[1]?.price ?? 0 : d.points[0]?.price ?? 0;
        const pEndPrice = fibOpts.reverse ? d.points[0]?.price ?? 0 : d.points[1]?.price ?? 0;
        const deltaY = pStartY - pEndY;
        const deltaPrice = pStartPrice - pEndPrice;

        const enabledLevels = fibOpts.levels
          .filter((l) => l.enabled)
          .sort((a, b) => a.value - b.value);

        const topY = Math.min(p1.y, p2.y);
        const bottomY = Math.max(p1.y, p2.y);

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all', touchAction: 'none' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {!isPreview && (
              <rect
                x={Math.min(p1.x, p2.x)}
                y={topY}
                width={Math.max(200, Math.abs(p2.x - p1.x))}
                height={Math.max(10, bottomY - topY)}
                fill="transparent"
                style={{ cursor: isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
                onPointerDown={(e) => startDrag(e, d, 'move_body')}
              />
            )}

            {/* Shaded Background Bands between consecutive levels */}
            {fibOpts.showBackground &&
              enabledLevels.slice(0, -1).map((lvl, i) => {
                const nextLvl = enabledLevels[i + 1];
                const y1 = pEndY + deltaY * lvl.value;
                const y2 = pEndY + deltaY * nextLvl.value;
                return (
                  <rect
                    key={`band-${lvl.id}`}
                    x={left}
                    y={Math.min(y1, y2)}
                    width={right - left}
                    height={Math.max(1, Math.abs(y2 - y1))}
                    fill={nextLvl.color}
                    fillOpacity={fibOpts.backgroundOpacity}
                    pointerEvents="none"
                  />
                );
              })}

            {/* Diagonal Trend Line */}
            {fibOpts.showTrendLine && (
              <line
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke={fibOpts.trendLineColor}
                strokeWidth={1}
                strokeDasharray="4 4"
                pointerEvents="none"
              />
            )}

            {/* Levels */}
            {enabledLevels.map((fib) => {
              const y = pEndY + deltaY * fib.value;
              const lvlPrice = pEndPrice + deltaPrice * fib.value;
              const lvlStr =
                fibOpts.levelsFormat === 'percent'
                  ? `${(fib.value * 100).toFixed(2)}%`
                  : `${fib.value}`;
              const textParts: string[] = [];
              if (fibOpts.showLevels) textParts.push(lvlStr);
              if (fibOpts.showPrices) textParts.push(`(${formatDrawPrice(lvlPrice)})`);
              const labelText = textParts.join(' ');
              const textX =
                fibOpts.labelsAlign === 'center'
                  ? (left + right) / 2
                  : fibOpts.labelsAlign === 'right'
                  ? Math.min(right - 6, Math.max(p1.x, p2.x, left + 200) - 6)
                  : Math.max(left + 6, Math.min(p1.x, p2.x) + 6);
              const anchor =
                fibOpts.labelsAlign === 'center'
                  ? 'middle'
                  : fibOpts.labelsAlign === 'right'
                  ? 'end'
                  : 'start';

              return (
                <g key={fib.id}>
                  <line
                    x1={left}
                    y1={y}
                    x2={right}
                    y2={y}
                    stroke={fib.color}
                    strokeWidth={d.lineWidth || 1}
                    strokeDasharray={d.lineStyle === 'dashed' ? '6 4' : d.lineStyle === 'dotted' ? '2 3' : undefined}
                    pointerEvents="none"
                  />
                  {labelText && (
                    <text
                      x={textX}
                      y={y - 4}
                      fill={fib.color}
                      fontSize={10.5}
                      fontWeight={600}
                      textAnchor={anchor}
                      pointerEvents="none"
                    >
                      {labelText}
                    </text>
                  )}
                </g>
              );
            })}
            {isSelected && (
              <>
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={6}
                  fill="#131722"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={6}
                  fill="#131722"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
              </>
            )}
          </g>
        );
      }

      // 5. Shapes (Rectangle / Circle / Triangle)
      case 'rectangle': {
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const width = Math.abs(p2.x - p1.x);
        const height = Math.abs(p2.y - p1.y);

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            <rect
              x={x}
              y={y}
              width={width}
              height={height}
              fill="transparent"
              stroke={d.color}
              strokeWidth={d.lineWidth}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <>
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={6}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={6}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
              </>
            )}
          </g>
        );
      }

      case 'circle': {
        const cx = (p1.x + p2.x) / 2;
        const cy = (p1.y + p2.y) / 2;
        const rx = Math.abs(p2.x - p1.x) / 2;
        const ry = Math.abs(p2.y - p1.y) / 2;

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            <ellipse
              cx={cx}
              cy={cy}
              rx={rx}
              ry={ry}
              fill="transparent"
              stroke={d.color}
              strokeWidth={d.lineWidth}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {isSelected && (
              <>
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={6}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={6}
                  fill="#ffffff"
                  stroke="var(--tv-accent)"
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
              </>
            )}
          </g>
        );
      }

      // 6. Long and Short Position (Risk/Reward)
      case 'long_position':
      case 'short_position': {
        const isLong = d.tool === 'long_position';
        const entryPrice = d.points[0]?.price ?? 50000;
        const entryY = p1.y;

        let targetPrice: number;
        let stopPrice: number;
        if (d.points.length >= 3 && d.points[2]?.price !== undefined) {
          targetPrice = d.points[1]?.price ?? (isLong ? entryPrice * 1.03 : entryPrice * 0.97);
          stopPrice = d.points[2].price;
        } else if (d.points.length >= 2 && d.points[1]?.price !== undefined) {
          targetPrice = d.points[1].price;
          const diff = Math.abs(targetPrice - entryPrice) || entryPrice * 0.02;
          stopPrice = isLong ? entryPrice - diff / 2 : entryPrice + diff / 2;
        } else {
          targetPrice = isLong ? entryPrice * 1.03 : entryPrice * 0.97;
          stopPrice = isLong ? entryPrice * 0.985 : entryPrice * 1.015;
        }

        const targetPt = d.points[1] ? getScreenPoint({ ...d.points[1], price: targetPrice }) : { x: p1.x + 160, y: isLong ? p1.y - 80 : p1.y + 80 };
        const stopPt = d.points[2] ? getScreenPoint({ ...d.points[2], price: stopPrice }) : { x: p1.x + 160, y: isLong ? p1.y + 40 : p1.y - 40 };

        const leftX = Math.min(p1.x, targetPt.x);
        const width = Math.max(120, Math.abs(targetPt.x - p1.x) || 160);
        const rightX = leftX + width;
        const centerX = leftX + width / 2;

        const targetY = targetPt.y;
        const stopY = stopPt.y;

        const targetTopY = Math.min(entryY, targetY);
        const targetHeight = Math.max(1, Math.abs(entryY - targetY));

        const stopTopY = Math.min(entryY, stopY);
        const stopHeight = Math.max(1, Math.abs(entryY - stopY));

        const profitDiff = Math.abs(targetPrice - entryPrice);
        const lossDiff = Math.abs(entryPrice - stopPrice);

        const profitPct = entryPrice > 0 ? (profitDiff / entryPrice) * 100 : 0;
        const lossPct = entryPrice > 0 ? (lossDiff / entryPrice) * 100 : 0;

        const profitTicks = calcDrawTicks(profitDiff, entryPrice);
        const lossTicks = calcDrawTicks(lossDiff, entryPrice);

        const rr = lossDiff > 0 ? (profitDiff / lossDiff).toFixed(2) : '0.00';

        const ed = (d.extraData || {}) as Record<string, any>;
        const targetColor = ed.targetColor || '#089981';
        const stopColor = ed.stopColor || '#f23645';
        const lineColor = ed.lineColor || '#787b86';
        const textColor = ed.textColor || '#ffffff';
        const fontSize = typeof ed.fontSize === 'number' ? ed.fontSize : 10.5;
        const showPriceLabels = ed.showPriceLabels !== false;
        const alwaysShowStats = Boolean(ed.alwaysShowStats);
        const compactMode = Boolean(ed.compactMode);
        const accountSize = typeof ed.accountSize === 'number' && ed.accountSize > 0 ? ed.accountSize : 1000;
        const riskValue = typeof ed.riskValue === 'number' && ed.riskValue > 0 ? ed.riskValue : 25;
        const riskType: 'percent' | 'currency' = ed.riskType === 'percent' ? 'percent' : 'currency';

        const riskAmount = riskType === 'percent' ? (accountSize * riskValue) / 100 : riskValue;
        const qty = lossDiff > 0 ? riskAmount / lossDiff : 0;
        const profitAmount = qty * profitDiff;
        const lossAmount = qty * lossDiff;
        const qtyStr = qty >= 100 ? qty.toFixed(2) : qty >= 1 ? qty.toFixed(3) : qty.toFixed(4);

        const lastCandleClose = candles && candles.length > 0 ? candles[candles.length - 1].close : entryPrice;
        const openPnl = isLong ? (lastCandleClose - entryPrice) * qty : (entryPrice - lastCandleClose) * qty;
        const openPnlStr = openPnl.toFixed(2);
        const qtyDisplay = qty >= 100 ? Math.round(qty).toString() : qty >= 1 ? qty.toFixed(2) : qty.toFixed(4);

        const targetLabelY = isLong ? Math.max(8, targetTopY - 26) : targetTopY + targetHeight + 6;
        const stopLabelY = isLong ? stopTopY + stopHeight + 6 : Math.max(8, stopTopY - 26);
        const targetLabelText = compactMode
          ? `Target: ${formatDrawPrice(profitDiff)} (${profitPct.toFixed(2)}%)`
          : `Target: ${formatDrawPrice(profitDiff)} (${profitPct.toFixed(2)}%) ${profitTicks}, Amount: ${(accountSize + profitAmount).toFixed(2)}`;
        const stopLabelText = compactMode
          ? `Stop: ${formatDrawPrice(lossDiff)} (${lossPct.toFixed(2)}%)`
          : `Stop: ${formatDrawPrice(lossDiff)} (${lossPct.toFixed(2)}%) ${lossTicks}, Amount: ${Math.max(0, accountSize - lossAmount).toFixed(2)}`;
        const entryLine1 = `Open P&L: ${openPnlStr}, Qty: ${qtyDisplay}`;
        const entryLine2 = `Risk/Reward Ratio: ${rr}`;
        const targetPillW = Math.max(180, targetLabelText.length * (fontSize * 0.6) + 22);
        const stopPillW = Math.max(180, stopLabelText.length * (fontSize * 0.6) + 22);
        const entryPillW = compactMode ? 120 : Math.max(170, Math.max(entryLine1.length, entryLine2.length) * (fontSize * 0.6) + 24);
        const entryPillH = compactMode ? 22 : 34;
        const entryPillFill = openPnl >= 0 ? targetColor : stopColor;
        const showStats = alwaysShowStats || isSelected;

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all', touchAction: 'none' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {/* Target Area Hitbox (no outer border, fill rendered behind candles) */}
            <rect
              x={leftX}
              y={targetTopY}
              width={width}
              height={targetHeight}
              fill="transparent"
              stroke="none"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />

            {/* Stop Loss Area Hitbox (no outer border, fill rendered behind candles) */}
            <rect
              x={leftX}
              y={stopTopY}
              width={width}
              height={stopHeight}
              fill="transparent"
              stroke="none"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab', touchAction: 'none' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />

            {/* Solid Entry Line (TradingView style) */}
            <line
              x1={leftX}
              y1={entryY}
              x2={rightX}
              y2={entryY}
              stroke={lineColor}
              strokeWidth={1}
              pointerEvents="none"
            />

            {/* Target Label Pill (outer edge, TradingView style) */}
            {showStats && showPriceLabels && (
              <g transform={`translate(${centerX}, ${targetLabelY})`} pointerEvents="none">
                <rect
                  x={-targetPillW / 2}
                  y={0}
                  width={targetPillW}
                  height={20}
                  rx={3}
                  fill={targetColor}
                  fillOpacity={0.94}
                />
                <text
                  x={0}
                  y={13.5}
                  fill={textColor}
                  fontSize={fontSize}
                  fontWeight={600}
                  textAnchor="middle"
                >
                  {targetLabelText}
                </text>
              </g>
            )}

            {/* Stop Loss Label Pill (outer edge, TradingView style) */}
            {showStats && showPriceLabels && (
              <g transform={`translate(${centerX}, ${stopLabelY})`} pointerEvents="none">
                <rect
                  x={-stopPillW / 2}
                  y={0}
                  width={stopPillW}
                  height={20}
                  rx={3}
                  fill={stopColor}
                  fillOpacity={0.94}
                />
                <text
                  x={0}
                  y={13.5}
                  fill={textColor}
                  fontSize={fontSize}
                  fontWeight={600}
                  textAnchor="middle"
                >
                  {stopLabelText}
                </text>
              </g>
            )}

            {/* Entry / Open P&L / Qty / Risk-Reward Pill (2-line TradingView style) */}
            {showStats && (
              <g transform={`translate(${centerX}, ${entryY - entryPillH / 2})`} pointerEvents="none">
                <rect
                  x={-entryPillW / 2}
                  y={0}
                  width={entryPillW}
                  height={entryPillH}
                  rx={4}
                  fill={entryPillFill}
                  fillOpacity={0.82}
                  stroke="rgba(255, 255, 255, 0.45)"
                  strokeWidth={1}
                />
                {compactMode ? (
                  <text
                    x={0}
                    y={14.5}
                    fill={textColor}
                    fontSize={fontSize}
                    fontWeight={600}
                    textAnchor="middle"
                  >
                    {`R/R: ${rr}`}
                  </text>
                ) : (
                  <>
                    <text
                      x={0}
                      y={13.5}
                      fill={textColor}
                      fontSize={fontSize}
                      fontWeight={600}
                      textAnchor="middle"
                    >
                      {entryLine1}
                    </text>
                    <text
                      x={0}
                      y={27}
                      fill={textColor}
                      fontSize={fontSize}
                      fontWeight={600}
                      textAnchor="middle"
                    >
                      {entryLine2}
                    </text>
                  </>
                )}
              </g>
            )}

            {/* TradingView Corner/Edge Handles when Selected */}
            {isSelected && (
              <>
                {/* Top-Left Target Rounded Square Handle */}
                <rect
                  x={leftX - 5}
                  y={targetY - 5}
                  width={10}
                  height={10}
                  rx={2}
                  fill="#131722"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'ns-resize', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'pos_target')}
                />
                {/* Bottom-Left Stop Loss Rounded Square Handle */}
                <rect
                  x={leftX - 5}
                  y={stopY - 5}
                  width={10}
                  height={10}
                  rx={2}
                  fill="#131722"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'ns-resize', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'pos_stop')}
                />
                {/* Right Edge Width Rounded Square Handle */}
                <rect
                  x={rightX - 5}
                  y={entryY - 5}
                  width={10}
                  height={10}
                  rx={2}
                  fill="#131722"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'ew-resize', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'pos_width')}
                />
                {/* Left Edge Entry Circle Handle */}
                <circle
                  cx={leftX}
                  cy={entryY}
                  r={5}
                  fill="#131722"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'move', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'move_body')}
                />
              </>
            )}
          </g>
        );
      }

      // 7. Price Range & Date/Price Range (TradingView exact tool)
      case 'price_range':
      case 'date_price_range': {
        const x = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        const w = Math.max(1, rightX - x);
        const y = Math.min(p1.y, p2.y);
        const bottomY = Math.max(p1.y, p2.y);
        const h = Math.max(1, bottomY - y);
        const centerX = x + w / 2;

        const cp1 = d.points[0];
        const cp2 = d.points[1];
        const rawDiff = cp1 && cp2 && cp1.price !== undefined && cp2.price !== undefined
          ? cp2.price - cp1.price
          : 0;
        const isUp = rawDiff >= 0;
        const priceDiff = (isUp ? '+' : '-') + formatDrawPrice(Math.abs(rawDiff));
        const pricePct = cp1 && cp2 && cp1.price !== undefined && cp2.price !== undefined && cp1.price > 0
          ? ((isUp ? '+' : '') + ((rawDiff / cp1.price) * 100).toFixed(2))
          : '0.00';
        const ticks = calcDrawTicks(rawDiff, cp1?.price ?? 1);

        let barCount = 1;
        let durationStr = '';
        if (cp1 && cp2 && cp1.time !== undefined && cp2.time !== undefined) {
          const t1 = Math.min(cp1.time, cp2.time);
          const t2 = Math.max(cp1.time, cp2.time);
          const diffSec = t2 - t1;

          if (candles && candles.length > 0) {
            barCount = Math.max(1, candles.filter((c) => {
              const ct = typeof c.time === 'number' ? c.time : 0;
              return ct >= t1 && ct <= t2;
            }).length);
          } else {
            barCount = Math.max(1, Math.round(diffSec / 3600));
          }

          if (diffSec >= 86400) {
            const days = Math.floor(diffSec / 86400);
            const hrs = Math.floor((diffSec % 86400) / 3600);
            durationStr = hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
          } else if (diffSec >= 3600) {
            const hrs = Math.floor(diffSec / 3600);
            const mins = Math.floor((diffSec % 3600) / 60);
            durationStr = mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
          } else {
            const mins = Math.max(1, Math.floor(diffSec / 60));
            durationStr = `${mins}m`;
          }
        }

        const dirColor =
          d.color && d.color !== DEFAULT_TOOL_COLOR
            ? d.color
            : isUp
            ? '#2962ff'
            : '#f23645';
        const strokeW = Math.max(1, Math.min(4, d.lineWidth || 1.5));
        const dashArr = d.lineStyle === 'dashed' ? '5 4' : d.lineStyle === 'dotted' ? '2 3' : undefined;
        const isDatePrice = d.tool === 'date_price_range';
        const priceLabelText = `${priceDiff} (${pricePct}%) ${ticks}`;
        const dateLabelText = isDatePrice ? `${barCount} bars${durationStr ? `, ${durationStr}` : ''}` : '';
        const badgeW = Math.max(84, Math.round(Math.max(priceLabelText.length, dateLabelText.length) * 6.8 + 20));
        const badgeH = isDatePrice ? 40 : 24;
        const badgeY = isUp ? Math.max(6, y - badgeH - 6) : bottomY + 6;
        const arrowSize = Math.min(7, Math.max(2.5, h * 0.45));

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {/* Transparent Hitbox (shaded fill rendered behind candles) */}
            <rect
              x={x - (w < 16 ? 8 : 0)}
              y={y - (h < 12 ? 6 : 0)}
              width={Math.max(16, w)}
              height={Math.max(12, h)}
              fill="transparent"
              stroke="none"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />

            {/* Top Boundary Line */}
            <line
              x1={x}
              y1={y}
              x2={rightX}
              y2={y}
              stroke={dirColor}
              strokeWidth={strokeW}
              strokeDasharray={dashArr}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />

            {/* Bottom Boundary Line */}
            <line
              x1={x}
              y1={bottomY}
              x2={rightX}
              y2={bottomY}
              stroke={dirColor}
              strokeWidth={strokeW}
              strokeDasharray={dashArr}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />

            {/* Center Vertical Solid Arrow Line (TradingView Price Range style) */}
            <line
              x1={centerX}
              y1={y}
              x2={centerX}
              y2={bottomY}
              stroke={dirColor}
              strokeWidth={strokeW}
              pointerEvents="none"
            />
            {/* Open Chevron Arrowhead pointing in direction of price movement */}
            {h >= 3 && (isUp ? (
              <polyline
                points={`${centerX - arrowSize},${y + arrowSize + 1} ${centerX},${y} ${centerX + arrowSize},${y + arrowSize + 1}`}
                fill="none"
                stroke={dirColor}
                strokeWidth={strokeW}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ) : (
              <polyline
                points={`${centerX - arrowSize},${bottomY - arrowSize - 1} ${centerX},${bottomY} ${centerX + arrowSize},${bottomY - arrowSize - 1}`}
                fill="none"
                stroke={dirColor}
                strokeWidth={strokeW}
                strokeLinecap="round"
                strokeLinejoin="round"
                pointerEvents="none"
              />
            ))}

            {/* TradingView Outside Measurement Badge */}
            <g transform={`translate(${centerX}, ${badgeY})`} pointerEvents="none">
              <rect
                x={-badgeW / 2}
                y={0}
                width={badgeW}
                height={badgeH}
                rx={4}
                fill={dirColor}
                fillOpacity={0.95}
                style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.4))' }}
              />
              <text
                x={0}
                y={isDatePrice ? 15 : 15.5}
                fill="#ffffff"
                fontSize={11.5}
                fontWeight={600}
                fontFamily="-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif"
                textAnchor="middle"
              >
                {priceLabelText}
              </text>
              {isDatePrice && (
                <text
                  x={0}
                  y={31}
                  fill="rgba(255,255,255,0.92)"
                  fontSize={10.5}
                  fontWeight={500}
                  fontFamily="-apple-system, BlinkMacSystemFont, 'Trebuchet MS', Roboto, Ubuntu, sans-serif"
                  textAnchor="middle"
                >
                  {dateLabelText}
                </text>
              )}
            </g>

            {/* TradingView 2 Endpoint Anchor Handles when Selected */}
            {isSelected && (
              <>
                <circle
                  cx={p1.x}
                  cy={p1.y}
                  r={5.5}
                  fill="#131722"
                  stroke={dirColor}
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_0')}
                />
                <circle
                  cx={p2.x}
                  cy={p2.y}
                  r={5.5}
                  fill="#131722"
                  stroke={dirColor}
                  strokeWidth={2}
                  style={{ cursor: 'pointer', pointerEvents: 'all', touchAction: 'none' }}
                  onPointerDown={(e) => startDrag(e, d, 'handle_1')}
                />
              </>
            )}
          </g>
        );
      }

      // 7b. Fixed Range Volume Profile (TradingView FRVP)
      case 'fixed_range_volume_profile': {
        const opts = mergeFrvpOptions(d.extraData);
        const cp1 = d.points[0];
        const cp2 = d.points[1] || d.points[0];
        const t1 = cp1?.time ?? 0;
        const t2 = cp2?.time ?? t1;

        const svgWidth = containerRef.current?.clientWidth || 1200;
        const leftX = Math.min(p1.x, p2.x);
        const rightX = Math.max(p1.x, p2.x);
        const rawWidth = Math.max(24, rightX - leftX);
        const boxRightX = opts.extendRight ? Math.max(rightX, svgWidth - 65) : rightX;
        const effectiveWidth = Math.max(24, boxRightX - leftX);

        const vp = calculateFixedRangeVolumeProfile(candles, t1, t2, opts);

        const toY = (price: number, fallback: number): number => {
          if (mainSeries) {
            try {
              const py = mainSeries.priceToCoordinate(price);
              if (py !== null && !isNaN(py)) return py;
            } catch {}
          }
          return fallback;
        };

        const toDash = (st?: string) =>
          st === 'dashed' ? '5 4' : st === 'dotted' ? '2 3' : undefined;

        if (!vp) {
          const fallbackY = Math.min(p1.y, p2.y);
          const fallbackH = Math.max(40, Math.abs(p2.y - p1.y));
          return (
            <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
              <rect
                x={leftX}
                y={fallbackY}
                width={rawWidth}
                height={fallbackH}
                fill="rgba(41, 98, 255, 0.08)"
                stroke="#2962ff"
                strokeWidth={1}
                strokeDasharray="4 4"
                style={{ cursor: isPreview ? 'default' : 'grab' }}
                onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
              />
              <text
                x={leftX + rawWidth / 2}
                y={fallbackY + fallbackH / 2}
                fill="#787b86"
                fontSize={10}
                textAnchor="middle"
              >
                Select candles for Volume Profile
              </text>
            </g>
          );
        }

        const topY = toY(vp.rangeHigh, Math.min(p1.y, p2.y));
        const bottomY = toY(vp.rangeLow, Math.max(p1.y, p2.y));
        const boxHeight = Math.max(8, Math.abs(bottomY - topY));
        const pocY = toY(vp.pocPrice, (topY + bottomY) / 2);
        const vahY = toY(vp.vahPrice, topY + boxHeight * 0.2);
        const valY = toY(vp.valPrice, bottomY - boxHeight * 0.2);

        const maxBarSpan = Math.max(18, effectiveWidth * (Math.min(100, Math.max(10, opts.widthPct)) / 100));
        const pocLineEndX = opts.extendPocRight || opts.extendRight ? Math.max(rightX, svgWidth - 65) : boxRightX;
        const vaLineEndX = opts.extendVaRight || opts.extendRight ? Math.max(rightX, svgWidth - 65) : boxRightX;

        const buildDevPoints = (pts: { time: number; price: number }[]) =>
          pts
            .map((pt) => {
              const sx = timeToScreenCoordinate(pt.time, chart, candles);
              const sy = mainSeries?.priceToCoordinate(pt.price);
              if (sx === null || sy === null || isNaN(sx) || isNaN(sy as number)) return null;
              return `${sx},${sy}`;
            })
            .filter(Boolean)
            .join(' ');

        const devPocStr = opts.showDevelopingPOC ? buildDevPoints(vp.developingPoc) : '';
        const devVahStr = opts.showDevelopingVA ? buildDevPoints(vp.developingVah) : '';
        const devValStr = opts.showDevelopingVA ? buildDevPoints(vp.developingVal) : '';

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            {/* Optional Histogram Background Box */}
            {opts.showHistogramBox && (
              <rect
                x={leftX}
                y={Math.min(topY, bottomY)}
                width={effectiveWidth}
                height={boxHeight}
                fill={opts.histogramBoxColor || '#2962ff'}
                fillOpacity={0.05}
                stroke={opts.histogramBoxColor || '#2962ff'}
                strokeOpacity={0.28}
                strokeWidth={1}
                strokeDasharray="3 3"
                style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
              />
            )}

            {/* Vertical Start & End Boundary Lines */}
            <line
              x1={leftX}
              y1={Math.min(topY, bottomY)}
              x2={leftX}
              y2={Math.max(topY, bottomY)}
              stroke="#2962ff"
              strokeOpacity={isSelected ? 0.85 : 0.35}
              strokeWidth={1}
              strokeDasharray="3 3"
              style={{ cursor: 'ew-resize' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'price_left') : undefined}
            />
            <line
              x1={rightX}
              y1={Math.min(topY, bottomY)}
              x2={rightX}
              y2={Math.max(topY, bottomY)}
              stroke="#2962ff"
              strokeOpacity={isSelected ? 0.85 : 0.35}
              strokeWidth={1}
              strokeDasharray="3 3"
              style={{ cursor: 'ew-resize' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'price_right') : undefined}
            />

            {/* Volume Profile Histogram Bars */}
            {opts.showVolumeProfile &&
              vp.rows.map((row) => {
                const y1 = toY(row.priceHigh, topY);
                const y2 = toY(row.priceLow, bottomY);
                const barTop = Math.min(y1, y2);
                const rowH = Math.max(1.5, Math.abs(y2 - y1) - 1);

                const upCol = row.inValueArea ? opts.valueAreaUpColor : opts.upVolumeColor;
                const upOp = row.inValueArea ? opts.valueAreaUpOpacity : opts.upVolumeOpacity;
                const downCol = row.inValueArea ? opts.valueAreaDownColor : opts.downVolumeColor;
                const downOp = row.inValueArea ? opts.valueAreaDownOpacity : opts.downVolumeOpacity;

                if (opts.volumeType === 'Delta') {
                  const deltaW = (Math.abs(row.deltaVolume) / vp.maxAbsDelta) * maxBarSpan;
                  const isPosDelta = row.deltaVolume >= 0;
                  const barX = opts.placement === 'Right' ? boxRightX - deltaW : leftX;
                  return (
                    <g key={row.index} pointerEvents="none">
                      <rect
                        x={barX}
                        y={barTop}
                        width={Math.max(0.5, deltaW)}
                        height={rowH}
                        fill={isPosDelta ? '#089981' : '#f23645'}
                        fillOpacity={row.inValueArea ? 0.82 : 0.42}
                      />
                      {opts.values && rowH >= 9 && deltaW > 12 && (
                        <text
                          x={opts.placement === 'Right' ? barX - 4 : barX + deltaW + 4}
                          y={barTop + rowH / 2 + 3}
                          fill={opts.valuesColor || '#d1d4dc'}
                          fontSize={8.5}
                          textAnchor={opts.placement === 'Right' ? 'end' : 'start'}
                        >
                          {formatCompactVolume(row.deltaVolume)}
                        </text>
                      )}
                    </g>
                  );
                }

                if (opts.volumeType === 'Total') {
                  const totalW = (row.totalVolume / vp.maxRowVolume) * maxBarSpan;
                  const barX = opts.placement === 'Right' ? boxRightX - totalW : leftX;
                  return (
                    <g key={row.index} pointerEvents="none">
                      <rect
                        x={barX}
                        y={barTop}
                        width={Math.max(0.5, totalW)}
                        height={rowH}
                        fill={upCol}
                        fillOpacity={upOp}
                      />
                      {opts.values && rowH >= 9 && totalW > 12 && (
                        <text
                          x={opts.placement === 'Right' ? barX - 4 : barX + totalW + 4}
                          y={barTop + rowH / 2 + 3}
                          fill={opts.valuesColor || '#d1d4dc'}
                          fontSize={8.5}
                          textAnchor={opts.placement === 'Right' ? 'end' : 'start'}
                        >
                          {formatCompactVolume(row.totalVolume)}
                        </text>
                      )}
                    </g>
                  );
                }

                // Default: Up/Down split bars
                const totalW = (row.totalVolume / vp.maxRowVolume) * maxBarSpan;
                const upW = row.totalVolume > 0 ? totalW * (row.upVolume / row.totalVolume) : 0;
                const downW = Math.max(0, totalW - upW);

                const upX = opts.placement === 'Right' ? boxRightX - upW : leftX;
                const downX = opts.placement === 'Right' ? boxRightX - upW - downW : leftX + upW;

                return (
                  <g key={row.index} pointerEvents="none">
                    {upW > 0.2 && (
                      <rect
                        x={upX}
                        y={barTop}
                        width={upW}
                        height={rowH}
                        fill={upCol}
                        fillOpacity={upOp}
                      />
                    )}
                    {downW > 0.2 && (
                      <rect
                        x={downX}
                        y={barTop}
                        width={downW}
                        height={rowH}
                        fill={downCol}
                        fillOpacity={downOp}
                      />
                    )}
                    {opts.values && rowH >= 9 && totalW > 12 && (
                      <text
                        x={opts.placement === 'Right' ? boxRightX - totalW - 4 : leftX + totalW + 4}
                        y={barTop + rowH / 2 + 3}
                        fill={opts.valuesColor || '#d1d4dc'}
                        fontSize={8.5}
                        textAnchor={opts.placement === 'Right' ? 'end' : 'start'}
                      >
                        {formatCompactVolume(row.totalVolume)}
                      </text>
                    )}
                  </g>
                );
              })}

            {/* Developing Value Area Lines */}
            {opts.showDevelopingVA && devVahStr && (
              <polyline
                points={devVahStr}
                fill="none"
                stroke={opts.developingVaColor || '#00bcd4'}
                strokeWidth={1}
                strokeDasharray="3 3"
                pointerEvents="none"
              />
            )}
            {opts.showDevelopingVA && devValStr && (
              <polyline
                points={devValStr}
                fill="none"
                stroke={opts.developingVaColor || '#00bcd4'}
                strokeWidth={1}
                strokeDasharray="3 3"
                pointerEvents="none"
              />
            )}

            {/* Developing POC Line */}
            {opts.showDevelopingPOC && devPocStr && (
              <polyline
                points={devPocStr}
                fill="none"
                stroke={opts.developingPocColor || '#ff9800'}
                strokeWidth={opts.developingPocWidth || 1.5}
                pointerEvents="none"
              />
            )}

            {/* VAH & VAL Horizontal Lines */}
            {opts.showVA && (
              <>
                <line
                  x1={leftX}
                  y1={vahY}
                  x2={vaLineEndX}
                  y2={vahY}
                  stroke={opts.vahColor || '#2962ff'}
                  strokeWidth={opts.vaLineWidth || 1}
                  strokeDasharray={toDash(opts.vaLineStyle)}
                  pointerEvents="none"
                />
                <line
                  x1={leftX}
                  y1={valY}
                  x2={vaLineEndX}
                  y2={valY}
                  stroke={opts.valColor || '#2962ff'}
                  strokeWidth={opts.vaLineWidth || 1}
                  strokeDasharray={toDash(opts.vaLineStyle)}
                  pointerEvents="none"
                />
                {opts.showLabels && (
                  <>
                    <rect
                      x={vaLineEndX - 88}
                      y={vahY - 14}
                      width={86}
                      height={14}
                      rx={3}
                      fill={opts.vahColor || '#2962ff'}
                      fillOpacity={0.9}
                      pointerEvents="none"
                    />
                    <text
                      x={vaLineEndX - 45}
                      y={vahY - 4}
                      fill="#ffffff"
                      fontSize={9}
                      fontWeight={700}
                      textAnchor="middle"
                      pointerEvents="none"
                    >
                      VAH {vp.vahPrice.toFixed(2)}
                    </text>

                    <rect
                      x={vaLineEndX - 88}
                      y={valY + 2}
                      width={86}
                      height={14}
                      rx={3}
                      fill={opts.valColor || '#2962ff'}
                      fillOpacity={0.9}
                      pointerEvents="none"
                    />
                    <text
                      x={vaLineEndX - 45}
                      y={valY + 12}
                      fill="#ffffff"
                      fontSize={9}
                      fontWeight={700}
                      textAnchor="middle"
                      pointerEvents="none"
                    >
                      VAL {vp.valPrice.toFixed(2)}
                    </text>
                  </>
                )}
              </>
            )}

            {/* Point of Control (POC) Line */}
            {opts.showPOC && (
              <>
                <line
                  x1={leftX}
                  y1={pocY}
                  x2={pocLineEndX}
                  y2={pocY}
                  stroke={opts.pocColor || '#f23645'}
                  strokeWidth={opts.pocLineWidth || 2}
                  strokeDasharray={toDash(opts.pocLineStyle)}
                  pointerEvents="none"
                />
                {opts.showLabels && (
                  <>
                    <rect
                      x={pocLineEndX - 88}
                      y={pocY - 8}
                      width={86}
                      height={16}
                      rx={3}
                      fill={opts.pocColor || '#f23645'}
                      pointerEvents="none"
                    />
                    <text
                      x={pocLineEndX - 45}
                      y={pocY + 3}
                      fill="#ffffff"
                      fontSize={9.5}
                      fontWeight={700}
                      textAnchor="middle"
                      pointerEvents="none"
                    >
                      POC {vp.pocPrice.toFixed(2)}
                    </text>
                  </>
                )}
              </>
            )}

            {/* Interactive Hit Target for Dragging Whole Range */}
            {!opts.showHistogramBox && (
              <rect
                x={leftX}
                y={Math.min(topY, bottomY)}
                width={rawWidth}
                height={boxHeight}
                fill="transparent"
                style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
                onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
              />
            )}

            {/* Selection Anchor Handles */}
            {isSelected && (
              <>
                <circle
                  cx={leftX}
                  cy={(topY + bottomY) / 2}
                  r={6}
                  fill="#ffffff"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'ew-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'price_left')}
                />
                <circle
                  cx={rightX}
                  cy={(topY + bottomY) / 2}
                  r={6}
                  fill="#ffffff"
                  stroke="#2962ff"
                  strokeWidth={2}
                  style={{ cursor: 'ew-resize', pointerEvents: 'all' }}
                  onPointerDown={(e) => startDrag(e, d, 'price_right')}
                />
              </>
            )}
          </g>
        );
      }

      // 8. Measure (Ruler) & Date Range
      case 'measure':
      case 'date_range': {
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.max(1, Math.abs(p2.x - p1.x));
        const h = Math.max(1, Math.abs(p2.y - p1.y));
        const cp1 = d.points[0];
        const cp2 = d.points[1];
        const rawDiff = cp1 && cp2 && cp1.price !== undefined && cp2.price !== undefined
          ? cp2.price - cp1.price
          : 0;
        const isUp = rawDiff >= 0;
        const priceDiff = (isUp ? '+' : '') + rawDiff.toFixed(2);
        const pricePct = cp1 && cp2 && cp1.price !== undefined && cp2.price !== undefined && cp1.price > 0
          ? ((isUp ? '+' : '') + ((rawDiff / cp1.price) * 100).toFixed(2))
          : '0.00';

        // Calculate bar count and elapsed time
        let barCount = 1;
        let durationStr = '';
        if (cp1 && cp2 && cp1.time !== undefined && cp2.time !== undefined) {
          const t1 = Math.min(cp1.time, cp2.time);
          const t2 = Math.max(cp1.time, cp2.time);
          const diffSec = t2 - t1;

          if (candles && candles.length > 0) {
            barCount = Math.max(1, candles.filter((c) => {
              const ct = typeof c.time === 'number' ? c.time : 0;
              return ct >= t1 && ct <= t2;
            }).length);
          } else {
            barCount = Math.max(1, Math.round(diffSec / 3600));
          }

          if (diffSec >= 86400) {
            const days = Math.floor(diffSec / 86400);
            const hrs = Math.floor((diffSec % 86400) / 3600);
            durationStr = hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
          } else if (diffSec >= 3600) {
            const hrs = Math.floor(diffSec / 3600);
            const mins = Math.floor((diffSec % 3600) / 60);
            durationStr = mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
          } else {
            const mins = Math.max(1, Math.floor(diffSec / 60));
            durationStr = `${mins}m`;
          }
        }

        const boxColor = d.color && d.color !== DEFAULT_TOOL_COLOR ? d.color : '#2962ff';

        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill="transparent"
              stroke={boxColor}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {/* Horizontal Center Arrow */}
            <line
              x1={x}
              y1={y + h / 2}
              x2={x + w}
              y2={y + h / 2}
              stroke={boxColor}
              strokeWidth={1.5}
              pointerEvents="none"
            />
            <polygon
              points={`${x + w},${y + h / 2} ${x + w - 7},${y + h / 2 - 4} ${x + w - 7},${y + h / 2 + 4}`}
              fill={boxColor}
              pointerEvents="none"
            />
            {/* Outside Measurement Badge (below box, TradingView style) */}
            <rect
              x={x + w / 2 - 78}
              y={y + h + 6}
              width={156}
              height={24}
              rx={4}
              fill={boxColor}
              fillOpacity={0.94}
              pointerEvents="none"
              style={{ filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.45))' }}
            />
            <text
              x={x + w / 2}
              y={y + h + 21.5}
              fill="#ffffff"
              fontSize={11}
              fontWeight={600}
              textAnchor="middle"
              pointerEvents="none"
            >
              {barCount} bars{durationStr ? `, ${durationStr}` : ''}
            </text>
          </g>
        );
      }

      // 7. Andrews Pitchfork
      case 'pitchfork': {
        const p3 = sp[2] || { x: p2.x, y: p2.y + 60 };
        const midP = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 };
        const dx = midP.x - p1.x;
        const dy = midP.y - p1.y;
        const extX = midP.x + dx * 2;
        const extY = midP.y + dy * 2;
        const upExtX = p2.x + dx * 2;
        const upExtY = p2.y + dy * 2;
        const lowExtX = p3.x + dx * 2;
        const lowExtY = p3.y + dy * 2;

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <polygon
              points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${upExtX},${upExtY} ${lowExtX},${lowExtY} ${p3.x},${p3.y}`}
              fill="transparent"
              stroke="none"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            <line x1={p1.x} y1={p1.y} x2={extX} y2={extY} stroke={d.color} strokeWidth={d.lineWidth} strokeDasharray={d.lineStyle === 'dashed' ? '4 4' : undefined} />
            <line x1={p2.x} y1={p2.y} x2={p3.x} y2={p3.y} stroke={d.color} strokeWidth={1} strokeDasharray="2 2" />
            <line x1={p2.x} y1={p2.y} x2={upExtX} y2={upExtY} stroke={d.color} strokeWidth={d.lineWidth} />
            <line x1={p3.x} y1={p3.y} x2={lowExtX} y2={lowExtY} stroke={d.color} strokeWidth={d.lineWidth} />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
                <circle cx={p3.x} cy={p3.y} r={7} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_2')} />
              </>
            )}
          </g>
        );
      }

      // 8. Trend-Based Fib Extension
      case 'fib_extension': {
        const p3 = sp[2] || p2;
        const height = Math.abs(p2.y - p1.y);
        const direction = p2.y < p1.y ? -1 : 1;
        const leftX = Math.min(p1.x, p2.x, p3.x);
        const rightX = Math.max(p1.x, p2.x, p3.x) + 300;

        const EXT_LEVELS = [
          { level: 0.0, label: '0.0 (0%)', color: '#787b86' },
          { level: 0.382, label: '0.382 (38.2%)', color: '#ff9800' },
          { level: 0.618, label: '0.618 (61.8%)', color: '#089981' },
          { level: 1.0, label: '1.0 (100%)', color: '#2962ff' },
          { level: 1.618, label: '1.618 (161.8%)', color: '#f23645' },
        ];

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={d.color} strokeWidth={1} strokeDasharray="3 3" />
            <line x1={p2.x} y1={p2.y} x2={p3.x} y2={p3.y} stroke={d.color} strokeWidth={1} strokeDasharray="3 3" />
            {EXT_LEVELS.map(({ level, label, color }) => {
              const y = p3.y + direction * height * level;
              return (
                <g key={level}>
                  <line x1={leftX} y1={y} x2={rightX} y2={y} stroke={color} strokeWidth={1.5} />
                  <text x={rightX - 8} y={y - 4} fill={color} fontSize={10} fontWeight={600} textAnchor="end" pointerEvents="none">
                    {label}
                  </text>
                </g>
              );
            })}
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
                <circle cx={p3.x} cy={p3.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_2')} />
              </>
            )}
          </g>
        );
      }

      // 9. Fib Channel
      case 'fib_channel': {
        const p3 = sp[2] || { x: p1.x, y: p1.y + 40 };
        const offY = p3.y - p1.y;
        const RATIOS = [0.0, 0.382, 0.5, 0.618, 1.0];

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <polygon
              points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p2.x},${p2.y + offY} ${p1.x},${p1.y + offY}`}
              fill="transparent"
              stroke="none"
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
            {RATIOS.map((r) => (
              <line key={r} x1={p1.x} y1={p1.y + offY * r} x2={p2.x} y2={p2.y + offY * r} stroke={d.color} strokeWidth={r === 0 || r === 1 ? d.lineWidth : 1} strokeDasharray={r > 0 && r < 1 ? '3 3' : undefined} />
            ))}
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
                <circle cx={p3.x} cy={p3.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_2')} />
              </>
            )}
          </g>
        );
      }

      // 10. Gann Box
      case 'gann_box': {
        const minX = Math.min(p1.x, p2.x);
        const maxX = Math.max(p1.x, p2.x);
        const minY = Math.min(p1.y, p2.y);
        const maxY = Math.max(p1.y, p2.y);
        const w = maxX - minX;
        const h = maxY - minY;

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <rect x={minX} y={minY} width={w} height={h} fill="transparent" stroke={d.color} strokeWidth={d.lineWidth} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            <line x1={minX} y1={minY} x2={maxX} y2={maxY} stroke={d.color} strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
            <line x1={minX} y1={maxY} x2={maxX} y2={minY} stroke={d.color} strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
            <line x1={minX + w * 0.5} y1={minY} x2={minX + w * 0.5} y2={maxY} stroke={d.color} strokeWidth={1} opacity={0.4} />
            <line x1={minX} y1={minY + h * 0.5} x2={maxX} y2={minY + h * 0.5} stroke={d.color} strokeWidth={1} opacity={0.4} />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={6} fill="#ffffff" stroke="var(--tv-accent)" strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
              </>
            )}
          </g>
        );
      }

      // 11. Double Top / Bottom Pattern
      case 'double_top': {
        const polyPoints = sp.map((p) => `${p.x},${p.y}`).join(' ');
        const neckY = sp[2]?.y ?? p1.y;
        const leftX = Math.min(...sp.map((p) => p.x));
        const rightX = Math.max(...sp.map((p) => p.x)) + 60;

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <polygon points={polyPoints} fill="transparent" stroke="none" />
            <polyline points={polyPoints} fill="none" stroke={d.color} strokeWidth={d.lineWidth} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            <line x1={leftX} y1={neckY} x2={rightX} y2={neckY} stroke="#ff9800" strokeWidth={1.5} strokeDasharray="4 4" />
            <text x={rightX - 6} y={neckY - 4} fill="#ff9800" fontSize={10} fontWeight={700} textAnchor="end">Neckline</text>
            {sp.map((p, idx) => {
              const label = idx === 1 ? 'Top 1' : idx === 3 ? 'Top 2' : idx === 2 ? 'Valley' : idx === 4 ? 'Break' : '';
              return (
                <g key={idx}>
                  <circle cx={p.x} cy={p.y} r={isSelected ? 6 : 4} fill={isSelected ? '#ffffff' : d.color} stroke={d.color} strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: isSelected ? 'all' : 'none' }} onMouseDown={isSelected ? (e) => startDrag(e, d, `handle_${idx}`) : undefined} />
                  {label && (
                    <text x={p.x} y={idx === 1 || idx === 3 ? p.y - 10 : p.y + 16} fill="#ffffff" fontSize={10} fontWeight={700} textAnchor="middle" pointerEvents="none">
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        );
      }

      // 12. Elliott Impulse Wave (12345 - 6 points: 0,1,2,3,4,5)
      case 'elliott_impulse': {
        const polyPoints = sp.map((p) => `${p.x},${p.y}`).join(' ');
        const LABELS = ['(0)', '(1)', '(2)', '(3)', '(4)', '(5)'];

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all', touchAction: 'none' }} {...getDrawingHandlers(d, isPreview)}>
            <polyline points={polyPoints} fill="none" stroke={d.color} strokeWidth={d.lineWidth} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab', touchAction: 'none' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            {sp.map((p, idx) => (
              <g key={idx}>
                <circle cx={p.x} cy={p.y} r={10} fill="#1e222d" stroke={d.color} strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: isSelected ? 'all' : 'none', touchAction: 'none' }} onPointerDown={isSelected ? (e) => startDrag(e, d, `handle_${idx}`) : undefined} />
                <text x={p.x} y={p.y + 3.5} fill="#ffffff" fontSize={9} fontWeight={700} textAnchor="middle" pointerEvents="none">
                  {LABELS[idx] || `${idx}`}
                </text>
              </g>
            ))}
          </g>
        );
      }

      // 13. Elliott Correction Wave (ABC - 4 points: 0,A,B,C)
      case 'elliott_correction': {
        const polyPoints = sp.map((p) => `${p.x},${p.y}`).join(' ');
        const LABELS = ['(0)', '(A)', '(B)', '(C)'];

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all', touchAction: 'none' }} {...getDrawingHandlers(d, isPreview)}>
            <polyline points={polyPoints} fill="none" stroke={d.color} strokeWidth={d.lineWidth} style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab', touchAction: 'none' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            {sp.map((p, idx) => (
              <g key={idx}>
                <circle cx={p.x} cy={p.y} r={10} fill="#1e222d" stroke={d.color} strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: isSelected ? 'all' : 'none', touchAction: 'none' }} onPointerDown={isSelected ? (e) => startDrag(e, d, `handle_${idx}`) : undefined} />
                <text x={p.x} y={p.y + 3.5} fill="#ffffff" fontSize={9} fontWeight={700} textAnchor="middle" pointerEvents="none">
                  {LABELS[idx] || `${idx}`}
                </text>
              </g>
            ))}
          </g>
        );
      }

      // 14. Forecast Target
      case 'forecast': {
        const isBullish = p2.y < p1.y;
        const color = isBullish ? '#089981' : '#f23645';
        const priceDiff = d.points[0]?.price && d.points[1]?.price ? (d.points[1].price - d.points[0].price).toFixed(2) : '0';
        const pctDiff = d.points[0]?.price && d.points[1]?.price ? (((d.points[1].price - d.points[0].price) / d.points[0].price) * 100).toFixed(2) : '0';

        return (
          <g key={d.id} style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }} {...getDrawingHandlers(d, isPreview)}>
            <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={color} strokeWidth={2} strokeDasharray="4 4" style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }} onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined} />
            <rect x={p2.x - 45} y={p2.y - 13} width={90} height={26} rx={4} fill={color} />
            <text x={p2.x} y={p2.y + 4} fill="#ffffff" fontSize={11} fontWeight={700} textAnchor="middle" pointerEvents="none">
              {isBullish ? '+' : ''}{pctDiff}%
            </text>
            <circle cx={p1.x} cy={p1.y} r={5} fill={color} />
            {isSelected && (
              <>
                <circle cx={p1.x} cy={p1.y} r={7} fill="#ffffff" stroke={color} strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_0')} />
                <circle cx={p2.x} cy={p2.y} r={7} fill="#ffffff" stroke={color} strokeWidth={2} style={{ cursor: 'pointer', pointerEvents: 'all' }} onPointerDown={(e) => startDrag(e, d, 'handle_1')} />
              </>
            )}
          </g>
        );
      }

      // Default fallback for any other tools
      default: {
        return (
          <g
            key={d.id}
            style={{ pointerEvents: isLockedForPointer(d, isPreview) ? 'none' : 'all' }}
            {...getDrawingHandlers(d, isPreview)}
          >
            <line
              x1={p1.x}
              y1={p1.y}
              x2={p2.x}
              y2={p2.y}
              stroke={d.color}
              strokeWidth={d.lineWidth}
              style={{ cursor: isPreview ? 'default' : isDragging ? 'grabbing' : 'grab' }}
              onPointerDown={!isPreview ? (e) => startDrag(e, d, 'move_body') : undefined}
            />
          </g>
        );
      }
    }
  };

  const renderDrawingFill = (d: DrawingElement): React.ReactNode => {
    if (!isFillOpacityTool(d.tool) || d.points.length < 2) return null;
    const sp = d.points.map((p) => getScreenPoint(p));
    const p1 = sp[0];
    const p2 = sp[1];
    if (!p1 || !p2) return null;
    const bgOpacity = d.fillOpacity ?? getDefaultFillOpacity(d.tool);

    switch (d.tool) {
      case 'long_position':
      case 'short_position': {
        const isLong = d.tool === 'long_position';
        const entryPrice = d.points[0]?.price ?? 50000;
        const entryY = p1.y;
        let targetPrice: number;
        let stopPrice: number;
        if (d.points.length >= 3 && d.points[2]?.price !== undefined) {
          targetPrice = d.points[1]?.price ?? (isLong ? entryPrice * 1.03 : entryPrice * 0.97);
          stopPrice = d.points[2].price;
        } else if (d.points.length >= 2 && d.points[1]?.price !== undefined) {
          targetPrice = d.points[1].price;
          const diff = Math.abs(targetPrice - entryPrice) || entryPrice * 0.02;
          stopPrice = isLong ? entryPrice - diff / 2 : entryPrice + diff / 2;
        } else {
          targetPrice = isLong ? entryPrice * 1.03 : entryPrice * 0.97;
          stopPrice = isLong ? entryPrice * 0.985 : entryPrice * 1.015;
        }
        const targetPt = d.points[1]
          ? getScreenPoint({ ...d.points[1], price: targetPrice })
          : { x: p1.x + 160, y: isLong ? p1.y - 80 : p1.y + 80 };
        const stopPt = d.points[2]
          ? getScreenPoint({ ...d.points[2], price: stopPrice })
          : { x: p1.x + 160, y: isLong ? p1.y + 40 : p1.y - 40 };
        const leftX = Math.min(p1.x, targetPt.x);
        const width = Math.max(120, Math.abs(targetPt.x - p1.x) || 160);
        const targetTopY = Math.min(entryY, targetPt.y);
        const targetHeight = Math.max(1, Math.abs(entryY - targetPt.y));
        const stopTopY = Math.min(entryY, stopPt.y);
        const stopHeight = Math.max(1, Math.abs(entryY - stopPt.y));
        const ed = (d.extraData || {}) as Record<string, any>;
        const tColor = ed.targetColor || '#089981';
        const sColor = ed.stopColor || '#f23645';
        const tOpacity = typeof ed.targetOpacity === 'number' ? ed.targetOpacity : bgOpacity;
        const sOpacity = typeof ed.stopOpacity === 'number' ? ed.stopOpacity : bgOpacity;
        return (
          <g key={`fill-${d.id}`}>
            <rect x={leftX} y={targetTopY} width={width} height={targetHeight} fill={tColor} fillOpacity={tOpacity} />
            <rect x={leftX} y={stopTopY} width={width} height={stopHeight} fill={sColor} fillOpacity={sOpacity} />
          </g>
        );
      }
      case 'price_range':
      case 'date_price_range': {
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.max(1, Math.abs(p2.x - p1.x));
        const h = Math.max(1, Math.abs(p2.y - p1.y));
        const rawDiff =
          d.points[0]?.price !== undefined && d.points[1]?.price !== undefined
            ? d.points[1].price - d.points[0].price
            : 0;
        const isUp = rawDiff >= 0;
        const dirColor =
          d.color && d.color !== DEFAULT_TOOL_COLOR ? d.color : isUp ? '#2962ff' : '#f23645';
        return <rect key={`fill-${d.id}`} x={x} y={y} width={w} height={h} fill={dirColor} fillOpacity={bgOpacity} />;
      }
      case 'measure':
      case 'date_range': {
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.max(1, Math.abs(p2.x - p1.x));
        const h = Math.max(1, Math.abs(p2.y - p1.y));
        const boxColor = d.color && d.color !== DEFAULT_TOOL_COLOR ? d.color : '#2962ff';
        return <rect key={`fill-${d.id}`} x={x} y={y} width={w} height={h} fill={boxColor} fillOpacity={bgOpacity} />;
      }
      case 'rectangle':
      case 'gann_box': {
        const x = Math.min(p1.x, p2.x);
        const y = Math.min(p1.y, p2.y);
        const w = Math.abs(p2.x - p1.x);
        const h = Math.abs(p2.y - p1.y);
        return <rect key={`fill-${d.id}`} x={x} y={y} width={w} height={h} fill={d.color} fillOpacity={bgOpacity} />;
      }
      case 'circle': {
        const cx = (p1.x + p2.x) / 2;
        const cy = (p1.y + p2.y) / 2;
        const rx = Math.abs(p2.x - p1.x) / 2;
        const ry = Math.abs(p2.y - p1.y) / 2;
        return <ellipse key={`fill-${d.id}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={d.color} fillOpacity={bgOpacity} />;
      }
      case 'parallel_channel':
      case 'fib_channel': {
        const p3 = sp[2] || { x: p1.x, y: p1.y + 40 };
        const offY = p3.y - p1.y;
        return (
          <polygon
            key={`fill-${d.id}`}
            points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p2.x},${p2.y + offY} ${p1.x},${p1.y + offY}`}
            fill={d.color}
            fillOpacity={bgOpacity}
          />
        );
      }
      case 'triangle': {
        const p3 = sp[2] || { x: (p1.x + p2.x) / 2, y: Math.min(p1.y, p2.y) - 50 };
        return (
          <polygon
            key={`fill-${d.id}`}
            points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
            fill={d.color}
            fillOpacity={bgOpacity}
          />
        );
      }
      case 'pitchfork': {
        const p3 = sp[2] || { x: p2.x, y: p2.y + 60 };
        const midP = { x: (p2.x + p3.x) / 2, y: (p2.y + p3.y) / 2 };
        const dx = midP.x - p1.x;
        const dy = midP.y - p1.y;
        const upExtX = p2.x + dx * 2;
        const upExtY = p2.y + dy * 2;
        const lowExtX = p3.x + dx * 2;
        const lowExtY = p3.y + dy * 2;
        return (
          <polygon
            key={`fill-${d.id}`}
            points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${upExtX},${upExtY} ${lowExtX},${lowExtY} ${p3.x},${p3.y}`}
            fill={d.color}
            fillOpacity={bgOpacity}
          />
        );
      }
      case 'double_top': {
        const polyPoints = sp.map((p) => `${p.x},${p.y}`).join(' ');
        return <polygon key={`fill-${d.id}`} points={polyPoints} fill={d.color} fillOpacity={bgOpacity} />;
      }
      case 'curve': {
        if (bgOpacity <= 0) return null;
        const midPt = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const p3 = sp[2] || midPt;
        const ctrl = {
          x: 2 * p3.x - 0.5 * (p1.x + p2.x),
          y: 2 * p3.y - 0.5 * (p1.y + p2.y),
        };
        return (
          <path
            key={`fill-${d.id}`}
            d={`M ${p1.x} ${p1.y} Q ${ctrl.x} ${ctrl.y} ${p2.x} ${p2.y} Z`}
            fill={d.color}
            fillOpacity={bgOpacity}
          />
        );
      }
      case 'path': {
        if (bgOpacity <= 0 || sp.length < 3) return null;
        const polyPoints = sp.map((p) => `${p.x},${p.y}`).join(' ');
        return <polygon key={`fill-${d.id}`} points={polyPoints} fill={d.color} fillOpacity={bgOpacity} />;
      }
      default:
        return null;
    }
  };

  const previewDrawing: DrawingElement | null =
    isDrawing && currentPoints.length >= 2
      ? {
          id: 'preview',
          tool: activeTool,
          points: currentPoints,
          color: getStoredToolPreferences(activeTool).color || DEFAULT_TOOL_COLOR,
          lineWidth: getStoredToolPreferences(activeTool).lineWidth || DEFAULT_TOOL_WIDTH,
          lineStyle: getStoredToolPreferences(activeTool).lineStyle || DEFAULT_TOOL_STYLE,
          fillOpacity: isFillOpacityTool(activeTool)
            ? getStoredToolPreferences(activeTool).fillOpacity ?? getDefaultFillOpacity(activeTool)
            : undefined,
        }
      : null;

  if (drawingsHidden && !isCreationMode) return null;

  const rightScaleWidth = chart ? Math.max(48, Math.round(chart.priceScale('right').width())) : 68;
  const bottomScaleHeight = chart ? Math.max(22, Math.round(chart.timeScale().height())) : 26;
  const plotWidthCss = `calc(100% - ${rightScaleWidth}px)`;
  const plotHeightCss = `calc(100% - ${bottomScaleHeight}px)`;

  return (
    <>
      {/* Background Fills SVG (zIndex 1: behind chart canvas so candles stay 100% crisp on top!) */}
      <svg
        className="tv-drawing-svg-fills"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: plotWidthCss,
          height: plotHeightCss,
          pointerEvents: 'none',
          zIndex: 1,
        }}
      >
        {(!drawingsHidden || isCreationMode) && drawings.map((d) => renderDrawingFill(d))}
        {previewDrawing && renderDrawingFill(previewDrawing)}
      </svg>

      {/* Foreground Interactive SVG (zIndex 20: clipped to plot area so Right Price Scale & Time Scale stay 100% interactive) */}
      <svg
        ref={containerRef}
        className="tv-drawing-svg-overlay"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: plotWidthCss,
          height: plotHeightCss,
          pointerEvents: isCreationMode || activeTool === 'eraser' ? 'all' : 'none',
          touchAction: isCreationMode || activeTool === 'eraser' ? 'none' : 'auto',
          cursor: isCreationMode ? 'crosshair' : activeTool === 'eraser' ? 'crosshair' : 'default',
          zIndex: 20,
        }}
        onPointerDown={(e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          if (isCreationMode) {
            try { e.currentTarget.setPointerCapture(e.pointerId); } catch {}
          }
          beginCreateAtClientXY(e.clientX, e.clientY, e.target);
        }}
        onPointerMove={(e) => {
          moveCreateAtClientXY(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {}
          endCreateAtClientXY(e.clientX, e.clientY);
        }}
        onPointerCancel={() => {
          isDrawingRef.current = false;
          currentPointsRef.current = [];
          setIsDrawing(false);
          setCurrentPoints([]);
        }}
        onDoubleClick={handleSvgDoubleClick}
      >
        {/* Existing committed drawings */}
        {(!drawingsHidden || isCreationMode) && drawings.map((d) => renderDrawing(d, false))}

        {/* Live in-progress preview */}
        {previewDrawing && renderDrawing(previewDrawing, true)}
      </svg>

      {/* Finish Path floating pill (for mobile/touch & desktop convenience) */}
      {isDrawing && activeTool === 'path' && currentPoints.length >= 3 && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 55,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '5px 10px',
            borderRadius: 6,
            backgroundColor: 'rgba(30, 34, 45, 0.94)',
            border: '1px solid var(--tv-accent)',
            boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
            color: '#d1d4dc',
            fontSize: 11,
            fontWeight: 600,
            pointerEvents: 'all',
          }}
        >
          <span>Double-click or press Enter to finish</span>
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            style={{ height: 22, padding: '0 8px', fontSize: 11 }}
            onClick={(e) => {
              e.stopPropagation();
              commitMultiPointDrawing(currentPoints.slice(0, -1));
            }}
          >
            Done
          </button>
        </div>
      )}

      {/* Floating Draggable Toolbar for active selected drawing */}
      {!drawingsLocked && renderFloatingToolbar()}
    </>
  );
};
