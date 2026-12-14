import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useDoubleTap } from '../../utils/doubleTap';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  LineSeries,
  HistogramSeries,
  ColorType,
  LineStyle,
  UTCTimestamp,
} from 'lightweight-charts';
import { Eye, EyeOff, Settings, X as LucideX, ChevronDown } from 'lucide-react';
import { Candle, DrawingElement, DrawingTool, IndicatorConfig, Point, Timeframe } from '../../types';
import { DrawingOverlay, timeToScreenCoordinate, safeLogicalToCoordinate } from './DrawingOverlay';
import {
  calculateRSI,
  calculateRsiMa,
  calculateMACD,
  calculateStochastic,
  calculateStochRSI,
  calculateCCI,
  calculateWilliamsR,
  calculateROC,
  calculateMomentum,
  calculateAwesomeOscillator,
  calculateTRIX,
  calculateKST,
  calculateVolumeOscillator,
  calculateCHOP,
  calculateAroon,
  calculateATR,
  calculateMFI,
  calculateADX,
  calculateCMF,
  calculateOBV,
} from '../../services/indicators';
import {
  getCleanIanaTimezone,
  formatChartTickMark,
  formatChartCrosshairTime,
} from '../../services/timezone';

interface SubIndicatorPaneProps {
  indicator: IndicatorConfig;
  candles: Candle[];
  isDarkMode: boolean;
  mainChart: IChartApi | null;
  height: number;
  onResizeHeight: (newHeight: number) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onConfigureIndicator?: (indicator: IndicatorConfig) => void;
  onToggleIndicatorVisibility?: (id: string) => void;
  onRemoveIndicator?: (id: string) => void;
  timezone?: string;
  timeframe?: Timeframe;
  activeDrawingTool?: DrawingTool;
  drawings?: DrawingElement[];
  onAddDrawing?: (drawing: DrawingElement) => void;
  onUpdateDrawing?: (drawing: DrawingElement, options?: { skipHistory?: boolean; prevOverride?: DrawingElement }) => void;
  onDeleteDrawing?: (id: string) => void;
  onCloneDrawing?: (id: string) => void;
  drawingsHidden?: boolean;
  drawingsLocked?: boolean;
  onResetTool?: () => void;
  magnetMode?: boolean;
  onOpenDrawingSettings?: (drawing: DrawingElement) => void;
  symbolName?: string;
  selectedDrawingId?: string | null;
  onSelectDrawingId?: (id: string | null) => void;
  onDrawingContextMenu?: (e: React.MouseEvent, drawing: DrawingElement) => void;
  onPaneContextMenu?: (e: React.MouseEvent, price: number) => void;
}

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

export const SubIndicatorPane: React.FC<SubIndicatorPaneProps> = ({
  indicator,
  candles,
  isDarkMode,
  mainChart,
  height,
  onResizeHeight,
  isCollapsed,
  onToggleCollapse,
  onConfigureIndicator,
  onToggleIndicatorVisibility,
  onRemoveIndicator,
  timezone,
  timeframe,
  activeDrawingTool = 'crosshair',
  drawings = [],
  onAddDrawing,
  onUpdateDrawing,
  onDeleteDrawing,
  onCloneDrawing,
  drawingsHidden = false,
  drawingsLocked = false,
  onResetTool,
  magnetMode = false,
  onOpenDrawingSettings,
  symbolName,
  selectedDrawingId,
  onSelectDrawingId,
  onDrawingContextMenu,
  onPaneContextMenu,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartWrapperRef = useRef<HTMLDivElement | null>(null);
  const subChartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<any>[]>([]);
  const isDraggingResizerRef = useRef(false);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const [rangeRevision, setRangeRevision] = useState(0);

  const findLockedPaneDrawingNearClient = (clientX: number, clientY: number, maxDist = 18): DrawingElement | null => {
    if (drawingsHidden || drawingsLocked || !containerRef.current || !subChartRef.current || !seriesRef.current[0]) {
      return null;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const cx = clientX - rect.left;
    const cy = clientY - rect.top;
    const toPt = (p: Point) => {
      let x = 0;
      let y = 0;
      try {
        if (p.time !== undefined) {
          const sx = timeToScreenCoordinate(p.time, subChartRef.current!, candles);
          if (sx !== null && !isNaN(sx)) x = sx;
        } else if (p.logical !== undefined) {
          const sx = safeLogicalToCoordinate(p.logical, subChartRef.current!);
          if (sx !== null && !isNaN(sx)) x = sx;
        }
        if (p.price !== undefined) {
          const sy = seriesRef.current[0].priceToCoordinate(p.price);
          if (sy !== null && !isNaN(sy)) y = sy;
        }
      } catch {}
      return { x, y };
    };
    const distSeg = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
      const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
      if (l2 === 0) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
      return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
    };
    for (let i = drawings.length - 1; i >= 0; i--) {
      const d = drawings[i];
      if (!d.locked || !d.points || d.points.length === 0) continue;
      const sp = d.points.map(toPt);
      const p1 = sp[0];
      const p2 = sp[1] || sp[0];
      let dist = 9999;
      if (d.tool === 'horizontal') dist = Math.abs(cy - p1.y);
      else if (d.tool === 'vertical') dist = Math.abs(cx - p1.x);
      else if (d.tool === 'trendline' || d.tool === 'info_line' || d.tool === 'ray' || d.tool === 'extended_line') {
        dist = distSeg(cx, cy, p1.x, p1.y, p2.x, p2.y);
      } else if (
        d.tool === 'rectangle' ||
        d.tool === 'price_range' ||
        d.tool === 'date_price_range' ||
        d.tool === 'date_range' ||
        d.tool === 'measure'
      ) {
        const l = Math.min(p1.x, p2.x) - 6;
        const r = Math.max(p1.x, p2.x) + 6;
        const t = Math.min(p1.y, p2.y) - 6;
        const b = Math.max(p1.y, p2.y) + 6;
        dist = cx >= l && cx <= r && cy >= t && cy <= b ? 0 : Math.hypot(cx - p1.x, cy - p1.y);
      } else if (d.tool === 'curve') {
        const p3 = sp[2] || { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const ctrl = {
          x: 2 * p3.x - 0.5 * (p1.x + p2.x),
          y: 2 * p3.y - 0.5 * (p1.y + p2.y),
        };
        let prev = p1;
        for (let tStep = 1; tStep <= 16; tStep++) {
          const t = tStep / 16;
          const u = 1 - t;
          const pt = {
            x: u * u * p1.x + 2 * u * t * ctrl.x + t * t * p2.x,
            y: u * u * p1.y + 2 * u * t * ctrl.y + t * t * p2.y,
          };
          dist = Math.min(dist, distSeg(cx, cy, prev.x, prev.y, pt.x, pt.y));
          prev = pt;
        }
      } else if (sp.length > 1) {
        for (let j = 0; j < sp.length - 1; j++) {
          dist = Math.min(dist, distSeg(cx, cy, sp[j].x, sp[j].y, sp[j + 1].x, sp[j + 1].y));
        }
      } else {
        dist = Math.hypot(cx - p1.x, cy - p1.y);
      }
      if (dist <= maxDist) return d;
    }
    return null;
  };

  const [values, setValues] = useState<{
    rsi?: number;
    rsiMa?: number;
    macd?: number;
    signal?: number;
    hist?: number;
    generic?: number;
  }>({});

  const [rsiBandsCoords, setRsiBandsCoords] = useState<{ upperY: number; lowerY: number } | null>(null);
  const [isPaneSelected, setIsPaneSelected] = useState(false);

  useEffect(() => {
    if (!isPaneSelected) return;
    const handleDocClick = (e: MouseEvent) => {
      if (containerRef.current && containerRef.current.parentElement && !containerRef.current.parentElement.contains(e.target as Node)) {
        setIsPaneSelected(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)) return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        onRemoveIndicator?.(indicator.id);
        setIsPaneSelected(false);
      } else if (e.key === 'Escape') {
        setIsPaneSelected(false);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [isPaneSelected, indicator.id, onRemoveIndicator]);

  // Initialize sub-chart instance
  useEffect(() => {
    if (!containerRef.current) return;

    const bg = isDarkMode ? '#131722' : '#ffffff';
    const text = isDarkMode ? '#787b86' : '#131722';
    const border = isDarkMode ? '#2a2e39' : '#e0e3eb';
    const ianaTz = getCleanIanaTimezone(timezone);

    const subChart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: bg },
        textColor: text,
        attributionLogo: false,
      },
      localization: {
        locale: 'en-US',
        dateFormat: "dd MMM 'yy",
        timeFormatter: (time: any) => formatChartCrosshairTime(time, ianaTz, timeframe),
      },
      grid: {
        vertLines: { color: isDarkMode ? '#1e222d' : '#f0f3fa' },
        horzLines: { color: isDarkMode ? '#1e222d' : '#f0f3fa' },
      },
      rightPriceScale: {
        borderColor: border,
        autoScale: true,
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      timeScale: {
        borderColor: border,
        timeVisible: true,
        tickMarkFormatter: (time: any, tickMarkType: any) => formatChartTickMark(time, tickMarkType, ianaTz),
      },
      kineticScroll: {
        touch: true,
        mouse: false,
      },
    });

    subChartRef.current = subChart;
    seriesRef.current = [];

    if (indicator.type === 'RSI') {
      const isRsiVisible = indicator.visible !== false && indicator.showRsiLine !== false;
      const rsiSeries = subChart.addSeries(LineSeries, {
        color: isRsiVisible ? indicator.color || '#7e57c2' : 'transparent',
        lineWidth: (indicator.rsiLineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.rsiLineStyle),
        priceLineVisible: false,
        lastValueVisible: indicator.showLabelsOnPriceScale !== false && indicator.visible !== false,
      });

      let rsiMaSeries: any = null;
      if (indicator.showRsiMa !== false) {
        rsiMaSeries = subChart.addSeries(LineSeries, {
          color: indicator.visible !== false ? indicator.rsiMaColor || '#ffeb3b' : 'transparent',
          lineWidth: (indicator.rsiMaLineWidth as any) || 1,
          lineStyle: getLineStyle(indicator.rsiMaLineStyle),
          priceLineVisible: false,
          lastValueVisible: indicator.showLabelsOnPriceScale !== false && indicator.visible !== false,
        });
      }

      if (indicator.showUpperBand !== false) {
        rsiSeries.createPriceLine({
          price: indicator.upperBandValue ?? 70,
          color: indicator.upperBandColor || '#787b86',
          lineWidth: 1,
          lineStyle: getLineStyle(indicator.upperBandLineStyle || 'dashed'),
          axisLabelVisible: indicator.showLabelsOnPriceScale !== false,
          title: '',
        });
      }

      if (indicator.showMiddleBand !== false) {
        rsiSeries.createPriceLine({
          price: indicator.middleBandValue ?? 50,
          color: indicator.middleBandColor || '#787b86',
          lineWidth: 1,
          lineStyle: getLineStyle(indicator.middleBandLineStyle || 'dashed'),
          axisLabelVisible: indicator.showLabelsOnPriceScale !== false,
          title: '',
        });
      }

      if (indicator.showLowerBand !== false) {
        rsiSeries.createPriceLine({
          price: indicator.lowerBandValue ?? 30,
          color: indicator.lowerBandColor || '#787b86',
          lineWidth: 1,
          lineStyle: getLineStyle(indicator.lowerBandLineStyle || 'dashed'),
          axisLabelVisible: indicator.showLabelsOnPriceScale !== false,
          title: '',
        });
      }

      seriesRef.current = rsiMaSeries ? [rsiSeries, rsiMaSeries] : [rsiSeries];
    } else if (indicator.type === 'MACD') {
      const showSig = indicator.showSignalLine !== false;
      const showHist = indicator.showHistogram !== false;
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const macdLine = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#2962ff' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      const signalLine = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false && showSig ? indicator.signalColor || '#ff6d00' : 'transparent',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: showAxis && showSig,
      });
      const histSeries = subChart.addSeries(HistogramSeries, {
        color: indicator.histogramUpColor || '#26a69a',
        visible: indicator.visible !== false && showHist,
        priceLineVisible: false,
        lastValueVisible: false,
      });

      if (indicator.showZeroLine !== false) {
        macdLine.createPriceLine({
          price: 0,
          color: '#787b86',
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: false,
          title: '',
        });
      }

      seriesRef.current = [macdLine, signalLine, histSeries];
    } else if (indicator.type === 'StochRSI') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const kSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#2962ff' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      const dSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false && indicator.showSignalLine !== false ? indicator.signalColor || '#ff6d00' : 'transparent',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: showAxis && indicator.showSignalLine !== false,
      });
      if (indicator.showBands !== false) {
        kSeries.createPriceLine({ price: indicator.bandUpperValue ?? 80, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
        kSeries.createPriceLine({ price: indicator.bandLowerValue ?? 20, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
      }
      seriesRef.current = [kSeries, dSeries];
    } else if (indicator.type === 'CCI') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const cciSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#2962ff' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      if (indicator.showBands !== false) {
        cciSeries.createPriceLine({ price: indicator.bandUpperValue ?? 100, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
        cciSeries.createPriceLine({ price: indicator.bandMiddleValue ?? 0, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: '' });
        cciSeries.createPriceLine({ price: indicator.bandLowerValue ?? -100, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
      }
      seriesRef.current = [cciSeries];
    } else if (indicator.type === 'WilliamsR') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const wrSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#7e57c2' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      if (indicator.showBands !== false) {
        wrSeries.createPriceLine({ price: indicator.bandUpperValue ?? -20, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
        wrSeries.createPriceLine({ price: indicator.bandLowerValue ?? -80, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
      }
      seriesRef.current = [wrSeries];
    } else if (indicator.type === 'ATR') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const atrSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#b71c1c' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      seriesRef.current = [atrSeries];
    } else if (indicator.type === 'MFI') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const mfiSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#7e57c2' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      if (indicator.showBands !== false) {
        mfiSeries.createPriceLine({ price: indicator.bandUpperValue ?? 80, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
        mfiSeries.createPriceLine({ price: indicator.bandLowerValue ?? 20, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
      }
      seriesRef.current = [mfiSeries];
    } else if (indicator.type === 'ADX') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const adxSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#f23645' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      const plusDiSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.upperColor || '#2962ff' : 'transparent',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      const minusDiSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.lowerColor || '#ff9800' : 'transparent',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      seriesRef.current = [adxSeries, plusDiSeries, minusDiSeries];
    } else if (indicator.type === 'CMF') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const cmfSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#43a047' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      if (indicator.showZeroLine !== false) {
        cmfSeries.createPriceLine({ price: 0, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: '' });
      }
      seriesRef.current = [cmfSeries];
    } else if (indicator.type === 'Stochastic' || indicator.type === 'KST' || indicator.type === 'Aroon') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const line1 = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#2962ff' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      const line2 = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false && indicator.showSignalLine !== false ? indicator.signalColor || '#ff6d00' : 'transparent',
        lineWidth: 1,
        priceLineVisible: false,
        lastValueVisible: showAxis && indicator.showSignalLine !== false,
      });
      if (indicator.type === 'Stochastic' && indicator.showBands !== false) {
        line1.createPriceLine({ price: indicator.bandUpperValue ?? 80, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
        line1.createPriceLine({ price: indicator.bandLowerValue ?? 20, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
      }
      if (indicator.type === 'KST' && indicator.showZeroLine !== false) {
        line1.createPriceLine({ price: 0, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: '' });
      }
      seriesRef.current = [line1, line2];
    } else if (indicator.type === 'AwesomeOscillator') {
      const aoSeries = subChart.addSeries(HistogramSeries, {
        color: indicator.histogramUpColor || '#26a69a',
        visible: indicator.visible !== false,
        priceLineVisible: false,
        lastValueVisible: indicator.showLabelsOnPriceScale !== false && indicator.visible !== false,
      });
      seriesRef.current = [aoSeries];
    } else if (
      indicator.type === 'ROC' ||
      indicator.type === 'Momentum' ||
      indicator.type === 'TRIX' ||
      indicator.type === 'VolumeOscillator' ||
      indicator.type === 'CHOP'
    ) {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const line = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#2962ff' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      if (indicator.type === 'CHOP' && indicator.showBands !== false) {
        line.createPriceLine({ price: indicator.bandUpperValue ?? 61.8, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
        line.createPriceLine({ price: indicator.bandLowerValue ?? 38.2, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: showAxis, title: '' });
      } else if (indicator.showZeroLine !== false) {
        line.createPriceLine({ price: 0, color: '#787b86', lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: '' });
      }
      seriesRef.current = [line];
    } else if (indicator.type === 'OBV') {
      const showAxis = indicator.showLabelsOnPriceScale !== false && indicator.visible !== false;
      const obvSeries = subChart.addSeries(LineSeries, {
        color: indicator.visible !== false ? indicator.color || '#2962ff' : 'transparent',
        lineWidth: (indicator.lineWidth as any) || 2,
        lineStyle: getLineStyle(indicator.lineStyle),
        priceLineVisible: false,
        lastValueVisible: showAxis,
      });
      seriesRef.current = [obvSeries];
    }

    let isSyncing = false;
    // Bidirectional range sync (guarded against echo loops)
    const onMainRangeChange = (range: any) => {
      if (range && subChartRef.current && !isSyncing) {
        isSyncing = true;
        try {
          subChartRef.current.timeScale().setVisibleLogicalRange(range);
        } catch {}
        requestAnimationFrame(() => {
          isSyncing = false;
        });
      }
    };

    if (mainChart) {
      mainChart.timeScale().subscribeVisibleLogicalRangeChange(onMainRangeChange);
      requestAnimationFrame(() => {
        try {
          const currRange = mainChart.timeScale().getVisibleLogicalRange();
          if (currRange && subChartRef.current) {
            isSyncing = true;
            subChartRef.current.timeScale().setVisibleLogicalRange(currRange);
            requestAnimationFrame(() => {
              isSyncing = false;
            });
          }
        } catch {}
      });
    }

    const onSubRangeChange = (range: any) => {
      setRangeRevision((r) => (r + 1) % 1000000);
      if (range && mainChart && !isSyncing) {
        isSyncing = true;
        try {
          mainChart.timeScale().setVisibleLogicalRange(range);
        } catch {}
        setTimeout(() => {
          isSyncing = false;
        }, 20);
      }
    };
    subChart.timeScale().subscribeVisibleLogicalRangeChange(onSubRangeChange);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === containerRef.current && subChartRef.current) {
          const w = Math.floor(entry.contentRect.width);
          const h = Math.floor(entry.contentRect.height);
          if (w > 20 && h > 20) {
            subChartRef.current.applyOptions({ width: w, height: h });
            setRangeRevision((r) => (r + 1) % 1000000);
          }
        }
      }
    });
    ro.observe(containerRef.current);

    return () => {
      if (mainChart) {
        try {
          mainChart.timeScale().unsubscribeVisibleLogicalRangeChange(onMainRangeChange);
        } catch {}
      }
      ro.disconnect();
      subChart.remove();
      subChartRef.current = null;
      seriesRef.current = [];
    };
  }, [indicator ? JSON.stringify(indicator) : null, isDarkMode, mainChart]);

  // Update timezone and time scale formatters
  useEffect(() => {
    if (!subChartRef.current) return;
    const ianaTz = getCleanIanaTimezone(timezone);
    subChartRef.current.applyOptions({
      localization: {
        locale: 'en-US',
        dateFormat: "dd MMM 'yy",
        timeFormatter: (time: any) => formatChartCrosshairTime(time, ianaTz, timeframe),
      },
      timeScale: {
        tickMarkFormatter: (time: any, tickMarkType: any) => formatChartTickMark(time, tickMarkType, ianaTz),
      },
    });
  }, [timezone, timeframe]);

  // Update Series Data (padded with leading whitespace bars so logical index === main chart candle index)
  useEffect(() => {
    if (!subChartRef.current || candles.length === 0 || seriesRef.current.length === 0) return;

    const alignToCandles = <T extends { time: number }>(
      pts: T[],
      buildPoint: (p: T, idx: number) => any
    ) => {
      const map = new Map<number, any>();
      for (let i = 0; i < pts.length; i++) {
        map.set(pts[i].time, buildPoint(pts[i], i));
      }
      return candles.map((c) => map.get(c.time) || { time: c.time as UTCTimestamp });
    };

    try {
      if (indicator.type === 'RSI') {
        const rsiData = calculateRSI(candles, indicator.period ?? 14, indicator.rsiSource || 'close');
        seriesRef.current[0]?.setData(
          alignToCandles(rsiData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );

        const lastRsi = rsiData.length > 0 ? rsiData[rsiData.length - 1].value : undefined;
        let lastMa: number | undefined = undefined;

        if (indicator.showRsiMa !== false && seriesRef.current[1]) {
          const maData = calculateRsiMa(
            rsiData,
            indicator.rsiMaType || 'SMA',
            indicator.rsiMaLength ?? 14,
            indicator.rsiMaBbStdDev ?? 2
          );
          seriesRef.current[1]?.setData(
            alignToCandles(maData.ma, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
          );
          if (maData.ma.length > 0) {
            lastMa = maData.ma[maData.ma.length - 1].value;
          }
        }
        setValues({ rsi: lastRsi, rsiMa: lastMa });

        setTimeout(() => {
          if (seriesRef.current[0] && containerRef.current) {
            try {
              const u = seriesRef.current[0].priceToCoordinate(indicator.upperBandValue ?? 70);
              const l = seriesRef.current[0].priceToCoordinate(indicator.lowerBandValue ?? 30);
              if (u !== null && l !== null && isFinite(u) && isFinite(l)) {
                setRsiBandsCoords({ upperY: Math.min(u, l), lowerY: Math.max(u, l) });
              }
            } catch {}
          }
        }, 50);
      } else if (indicator.type === 'MACD') {
        const macdData = calculateMACD(
          candles,
          indicator.periodFast ?? 12,
          indicator.periodSlow ?? 26,
          indicator.signalPeriod ?? 9
        );
        const upCol = indicator.histogramUpColor || '#26a69a';
        const downCol = indicator.histogramDownColor || '#ef5350';
        seriesRef.current[0]?.setData(
          alignToCandles(macdData, (d) => ({ time: d.time as UTCTimestamp, value: d.macd }))
        );
        seriesRef.current[1]?.setData(
          alignToCandles(macdData, (d) => ({ time: d.time as UTCTimestamp, value: d.signal }))
        );
        seriesRef.current[2]?.setData(
          alignToCandles(macdData, (d) => ({
            time: d.time as UTCTimestamp,
            value: d.histogram,
            color: d.histogram >= 0 ? upCol : downCol,
          }))
        );

        const lastPoint = macdData.length > 0 ? macdData[macdData.length - 1] : undefined;
        setValues({
          macd: lastPoint?.macd,
          signal: lastPoint?.signal,
          hist: lastPoint?.histogram,
        });
      } else if (indicator.type === 'StochRSI') {
        const sData = calculateStochRSI(
          candles,
          indicator.period ?? 14,
          indicator.stochLength ?? 14,
          indicator.kPeriod ?? 3,
          indicator.dPeriod ?? 3,
          indicator.source || 'close'
        );
        seriesRef.current[0]?.setData(
          alignToCandles(sData, (d) => ({ time: d.time as UTCTimestamp, value: d.k }))
        );
        seriesRef.current[1]?.setData(
          alignToCandles(sData, (d) => ({ time: d.time as UTCTimestamp, value: d.d }))
        );
        const last = sData.length > 0 ? sData[sData.length - 1] : undefined;
        setValues({ generic: last?.k });
      } else if (indicator.type === 'CCI') {
        const cciData = calculateCCI(candles, indicator.period ?? 20, indicator.source || 'hlc3');
        seriesRef.current[0]?.setData(
          alignToCandles(cciData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        const lastVal = cciData.length > 0 ? cciData[cciData.length - 1].value : undefined;
        setValues({ generic: lastVal });
      } else if (indicator.type === 'WilliamsR') {
        const wrData = calculateWilliamsR(candles, indicator.period ?? 14);
        seriesRef.current[0]?.setData(
          alignToCandles(wrData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        const lastVal = wrData.length > 0 ? wrData[wrData.length - 1].value : undefined;
        setValues({ generic: lastVal });
      } else if (indicator.type === 'ATR') {
        const atrData = calculateATR(candles, indicator.period ?? 14);
        seriesRef.current[0]?.setData(
          alignToCandles(atrData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        const lastVal = atrData.length > 0 ? atrData[atrData.length - 1].value : undefined;
        setValues({ generic: lastVal });
      } else if (indicator.type === 'MFI') {
        const mfiData = calculateMFI(candles, indicator.period ?? 14);
        seriesRef.current[0]?.setData(
          alignToCandles(mfiData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        const lastVal = mfiData.length > 0 ? mfiData[mfiData.length - 1].value : undefined;
        setValues({ generic: lastVal });
      } else if (indicator.type === 'ADX') {
        const adxData = calculateADX(candles, indicator.period ?? 14, indicator.signalPeriod ?? 14);
        seriesRef.current[0]?.setData(
          alignToCandles(adxData, (d) => ({ time: d.time as UTCTimestamp, value: d.adx }))
        );
        seriesRef.current[1]?.setData(
          alignToCandles(adxData, (d) => ({ time: d.time as UTCTimestamp, value: d.plusDI }))
        );
        seriesRef.current[2]?.setData(
          alignToCandles(adxData, (d) => ({ time: d.time as UTCTimestamp, value: d.minusDI }))
        );
        const last = adxData.length > 0 ? adxData[adxData.length - 1] : undefined;
        setValues({ generic: last?.adx });
      } else if (indicator.type === 'CMF') {
        const cmfData = calculateCMF(candles, indicator.period ?? 20);
        seriesRef.current[0]?.setData(
          alignToCandles(cmfData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        const lastVal = cmfData.length > 0 ? cmfData[cmfData.length - 1].value : undefined;
        setValues({ generic: lastVal });
      } else if (indicator.type === 'Stochastic') {
        const sData = calculateStochastic(candles, indicator.period ?? 14, indicator.kPeriod ?? 1, indicator.dPeriod ?? 3);
        seriesRef.current[0]?.setData(
          alignToCandles(sData, (d) => ({ time: d.time as UTCTimestamp, value: d.k }))
        );
        seriesRef.current[1]?.setData(
          alignToCandles(sData, (d) => ({ time: d.time as UTCTimestamp, value: d.d }))
        );
        setValues({ generic: sData.length > 0 ? sData[sData.length - 1].k : undefined });
      } else if (indicator.type === 'KST') {
        const kData = calculateKST(candles);
        seriesRef.current[0]?.setData(
          alignToCandles(kData, (d) => ({ time: d.time as UTCTimestamp, value: d.k }))
        );
        seriesRef.current[1]?.setData(
          alignToCandles(kData, (d) => ({ time: d.time as UTCTimestamp, value: d.d }))
        );
        setValues({ generic: kData.length > 0 ? kData[kData.length - 1].k : undefined });
      } else if (indicator.type === 'Aroon') {
        const aData = calculateAroon(candles, indicator.period ?? 14);
        seriesRef.current[0]?.setData(
          alignToCandles(aData, (d) => ({ time: d.time as UTCTimestamp, value: d.k }))
        );
        seriesRef.current[1]?.setData(
          alignToCandles(aData, (d) => ({ time: d.time as UTCTimestamp, value: d.d }))
        );
        setValues({ generic: aData.length > 0 ? aData[aData.length - 1].k : undefined });
      } else if (indicator.type === 'AwesomeOscillator') {
        const aoData = calculateAwesomeOscillator(candles);
        const upCol = indicator.histogramUpColor || '#26a69a';
        const downCol = indicator.histogramDownColor || '#ef5350';
        seriesRef.current[0]?.setData(
          alignToCandles(aoData, (d, idx) => ({
            time: d.time as UTCTimestamp,
            value: d.value,
            color: idx === 0 || d.value >= aoData[idx - 1].value ? upCol : downCol,
          }))
        );
        setValues({ generic: aoData.length > 0 ? aoData[aoData.length - 1].value : undefined });
      } else if (indicator.type === 'ROC') {
        const rocData = calculateROC(candles, indicator.period ?? 9, indicator.source || 'close');
        seriesRef.current[0]?.setData(
          alignToCandles(rocData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        setValues({ generic: rocData.length > 0 ? rocData[rocData.length - 1].value : undefined });
      } else if (indicator.type === 'Momentum') {
        const momData = calculateMomentum(candles, indicator.period ?? 10, indicator.source || 'close');
        seriesRef.current[0]?.setData(
          alignToCandles(momData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        setValues({ generic: momData.length > 0 ? momData[momData.length - 1].value : undefined });
      } else if (indicator.type === 'TRIX') {
        const trixData = calculateTRIX(candles, indicator.period ?? 18);
        seriesRef.current[0]?.setData(
          alignToCandles(trixData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        setValues({ generic: trixData.length > 0 ? trixData[trixData.length - 1].value : undefined });
      } else if (indicator.type === 'VolumeOscillator') {
        const voData = calculateVolumeOscillator(candles, indicator.periodFast ?? 5, indicator.periodSlow ?? 10);
        seriesRef.current[0]?.setData(
          alignToCandles(voData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        setValues({ generic: voData.length > 0 ? voData[voData.length - 1].value : undefined });
      } else if (indicator.type === 'CHOP') {
        const chopData = calculateCHOP(candles, indicator.period ?? 14);
        seriesRef.current[0]?.setData(
          alignToCandles(chopData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        setValues({ generic: chopData.length > 0 ? chopData[chopData.length - 1].value : undefined });
      } else if (indicator.type === 'OBV') {
        const obvData = calculateOBV(candles);
        seriesRef.current[0]?.setData(
          alignToCandles(obvData, (d) => ({ time: d.time as UTCTimestamp, value: d.value }))
        );
        const lastVal = obvData.length > 0 ? obvData[obvData.length - 1].value : undefined;
        setValues({ generic: lastVal });
      }

      // Lock rightPriceScale width to match mainChart pixel-for-pixel
      if (mainChart && subChartRef.current) {
        try {
          const mainScaleW = Math.ceil(mainChart.priceScale('right').width());
          if (mainScaleW > 30) {
            subChartRef.current.priceScale('right').applyOptions({ minimumWidth: mainScaleW });
          }
        } catch {}
      }
    } catch (e) {
      console.error('Error updating sub-indicator series data:', e);
    }
  }, [candles, indicator ? JSON.stringify(indicator) : null]);

  // Handle Height & Collapsed change layout
  useEffect(() => {
    if (!subChartRef.current || !containerRef.current) return;
    const timer = setTimeout(() => {
      if (containerRef.current && subChartRef.current) {
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        if (w > 20 && h > 20) {
          subChartRef.current.applyOptions({ width: w, height: h });
        }
      }
    }, 40);
    return () => clearTimeout(timer);
  }, [height, isCollapsed]);

  // Drag resizer handler
  const handleResizerMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingResizerRef.current = true;
    const startY = e.clientY;
    const startHeight = height;

    const onMouseMove = (moveEvent: MouseEvent) => {
      if (!isDraggingResizerRef.current) return;
      const delta = startY - moveEvent.clientY; // Drag UP increases subpane height
      const newHeight = Math.round(Math.min(500, Math.max(60, startHeight + delta)));
      onResizeHeight(newHeight);
    };

    const onMouseUp = () => {
      isDraggingResizerRef.current = false;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleResizerTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 0) return;
    const touch = e.touches[0];
    const startY = touch.clientY;
    const startHeight = height;

    const onTouchMove = (moveEvent: TouchEvent) => {
      if (moveEvent.touches.length === 0) return;
      const delta = startY - moveEvent.touches[0].clientY;
      const newHeight = Math.round(Math.min(500, Math.max(60, startHeight + delta)));
      onResizeHeight(newHeight);
    };

    const onTouchEnd = () => {
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
    };

    document.addEventListener('touchmove', onTouchMove, { passive: true });
    document.addEventListener('touchend', onTouchEnd);
  };

  const paneDoubleTap = useDoubleTap<HTMLDivElement>((_cx, _cy, e) => {
    e.stopPropagation();
    onConfigureIndicator?.(indicator);
  });

  return (
    <div
      ref={chartWrapperRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        flexShrink: 0,
        position: 'relative',
      }}
    >
      {/* Resizer Divider Bar above each sub-pane */}
      <div
        className="tv-pane-resizer"
        onMouseDown={handleResizerMouseDown}
        onTouchStart={handleResizerTouchStart}
        title="Drag up or down to resize indicator pane"
      >
        <div className="tv-pane-resizer-handle" />
      </div>

      {/* Sub-pane Container */}
      <div
        className="tv-subpane-container"
        style={{
          height: isCollapsed ? 28 : `${height}px`,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: isDarkMode ? '#131722' : '#ffffff',
          transition: 'height 0.15s ease',
        }}
      >
        {/* Header Bar */}
        <div
          className="tv-subpane-header"
          style={{
            position: 'absolute',
            top: 4,
            left: 8,
            right: 68,
            zIndex: 10,
            fontSize: 11,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            userSelect: 'none',
            backgroundColor: isDarkMode ? 'rgba(19, 23, 34, 0.75)' : 'rgba(255, 255, 255, 0.75)',
            padding: '2px 6px',
            borderRadius: 4,
            backdropFilter: 'blur(3px)',
            pointerEvents: 'auto',
          }}
        >
          {/* Left: Collapse toggle, Dot, Title, Inputs, Values */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {/* Collapse / Expand Chevron Button */}
            <button
              className="tv-legend-btn"
              style={{ padding: 1 }}
              onClick={onToggleCollapse}
              title={isCollapsed ? 'Expand pane' : 'Collapse pane'}
            >
              <ChevronDown
                size={13}
                style={{
                  transform: isCollapsed ? 'rotate(-90deg)' : 'none',
                  transition: 'transform 0.15s ease',
                  color: 'var(--tv-text-secondary)',
                }}
              />
            </button>

            {/* Color dot */}
            <div
              className="tv-ind-dot"
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                backgroundColor: indicator.color || (indicator.type === 'MACD' ? '#2962ff' : '#7e57c2'),
                flexShrink: 0,
              }}
            />

            {/* Title & Inputs */}
            <span
              style={{
                fontWeight: 600,
                color: 'var(--tv-text-primary)',
                cursor: 'pointer',
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onConfigureIndicator?.(indicator);
              }}
              title="Double-click to open indicator settings"
            >
              {indicator.name.split(' (')[0]}
              {indicator.type === 'RSI' && indicator.showInputsInStatusLine !== false && (
                <span style={{ fontWeight: 400, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>
                  ({indicator.period ?? 14}, {indicator.rsiSource || 'close'}
                  {indicator.showRsiMa !== false
                    ? `, ${indicator.rsiMaType || 'SMA'}, ${indicator.rsiMaLength ?? 14}`
                    : ''})
                </span>
              )}
              {indicator.type === 'MACD' && (
                <span style={{ fontWeight: 400, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>
                  ({indicator.periodFast ?? 12}, {indicator.periodSlow ?? 26}, {indicator.signalPeriod ?? 9})
                </span>
              )}
              {indicator.type === 'CCI' && (
                <span style={{ fontWeight: 400, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>
                  ({indicator.period ?? 20})
                </span>
              )}
              {indicator.type === 'WilliamsR' && (
                <span style={{ fontWeight: 400, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>
                  ({indicator.period ?? 14})
                </span>
              )}
              {indicator.type === 'ATR' && (
                <span style={{ fontWeight: 400, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>
                  ({indicator.period ?? 14})
                </span>
              )}
            </span>

            {/* Live Numerical Values */}
            {indicator.type === 'RSI' && indicator.showValuesInStatusLine !== false && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600 }}>
                {indicator.showRsiLine !== false && values.rsi !== undefined && (
                  <span style={{ color: indicator.color || '#7e57c2' }}>
                    {formatIndValue(values.rsi, indicator.precision)}
                  </span>
                )}
                {indicator.showRsiMa !== false && values.rsiMa !== undefined && (
                  <span style={{ color: indicator.rsiMaColor || '#ffeb3b' }}>
                    {formatIndValue(values.rsiMa, indicator.precision)}
                  </span>
                )}
              </div>
            )}

            {indicator.type === 'MACD' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 600 }}>
                {values.macd !== undefined && (
                  <span style={{ color: indicator.color || '#2962ff' }}>
                    {formatIndValue(values.macd, indicator.precision)}
                  </span>
                )}
                {values.signal !== undefined && (
                  <span style={{ color: '#ff9800' }}>
                    {formatIndValue(values.signal, indicator.precision)}
                  </span>
                )}
                {values.hist !== undefined && (
                  <span style={{ color: values.hist >= 0 ? '#089981' : '#f23645' }}>
                    {formatIndValue(values.hist, indicator.precision)}
                  </span>
                )}
              </div>
            )}

            {indicator.type !== 'RSI' && indicator.type !== 'MACD' && values.generic !== undefined && (
              <span style={{ color: indicator.color || 'var(--tv-text-primary)', fontWeight: 600 }}>
                {formatIndValue(values.generic, indicator.precision)}
              </span>
            )}
          </div>

          {/* Right Action buttons */}
          <div className="tv-legend-ind-actions" style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <button
              className="tv-legend-btn"
              onClick={(e) => {
                e.stopPropagation();
                onToggleIndicatorVisibility?.(indicator.id);
              }}
              title={indicator.visible ? 'Hide indicator' : 'Show indicator'}
            >
              {indicator.visible ? <Eye size={12} /> : <EyeOff size={12} />}
            </button>
            <button
              className="tv-legend-btn"
              onClick={(e) => {
                e.stopPropagation();
                onConfigureIndicator?.(indicator);
              }}
              title="Indicator Settings"
            >
              <Settings size={12} />
            </button>
            <button
              className="tv-legend-btn"
              onClick={(e) => {
                e.stopPropagation();
                onRemoveIndicator?.(indicator.id);
              }}
              title="Remove Indicator"
            >
              <LucideX size={12} />
            </button>
          </div>
        </div>

        {/* Chart Canvas */}
        <div
          ref={containerRef}
          onPointerDown={(e) => {
            pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
            setIsPaneSelected(true);
            onSelectDrawingId?.(null);
          }}
          onPointerUp={(e) => {
            if (pointerDownPosRef.current) {
              const moved = Math.hypot(
                e.clientX - pointerDownPosRef.current.x,
                e.clientY - pointerDownPosRef.current.y
              );
              if (moved <= 6) {
                const lockedHit = findLockedPaneDrawingNearClient(e.clientX, e.clientY, 16);
                if (lockedHit) {
                  onSelectDrawingId?.(lockedHit.id);
                }
              }
            }
            pointerDownPosRef.current = null;
          }}
          onContextMenu={(e) => {
            const lockedHit = findLockedPaneDrawingNearClient(e.clientX, e.clientY, 18);
            if (lockedHit) {
              onDrawingContextMenu?.(e, lockedHit);
              return;
            }
            if (onPaneContextMenu && containerRef.current && seriesRef.current[0]) {
              e.preventDefault();
              e.stopPropagation();
              const rect = containerRef.current.getBoundingClientRect();
              const val = seriesRef.current[0].coordinateToPrice(e.clientY - rect.top);
              onPaneContextMenu(e, typeof val === 'number' && !isNaN(val) ? val : 0);
            }
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onConfigureIndicator?.(indicator);
          }}
          {...paneDoubleTap}
          style={{
            width: '100%',
            height: '100%',
            display: isCollapsed ? 'none' : 'block',
            outline: isPaneSelected ? '1px solid var(--tv-accent)' : undefined,
          }}
        />

        {/* Sub-pane Drawing Tools Overlay */}
        {!isCollapsed && subChartRef.current && seriesRef.current[0] && (
          <DrawingOverlay
            activeTool={activeDrawingTool}
            drawings={drawings}
            onAddDrawing={(d) => onAddDrawing?.({ ...d, paneId: indicator.id })}
            onUpdateDrawing={(d, opts) =>
              onUpdateDrawing?.({ ...d, paneId: d.paneId || indicator.id }, opts)
            }
            onDeleteDrawing={onDeleteDrawing}
            onCloneDrawing={onCloneDrawing}
            drawingsHidden={drawingsHidden}
            drawingsLocked={drawingsLocked}
            onDrawingCompleted={onResetTool}
            chart={subChartRef.current}
            mainSeries={seriesRef.current[0]}
            rangeRevision={rangeRevision}
            onDrawingContextMenu={onDrawingContextMenu}
            selectedDrawingId={selectedDrawingId}
            onSelectDrawingId={onSelectDrawingId}
            magnetMode={magnetMode}
            candles={candles}
            onOpenDrawingSettings={onOpenDrawingSettings}
            symbolName={symbolName}
          />
        )}

        {/* RSI Specific Overlays */}
        {!isCollapsed && indicator.type === 'RSI' && indicator.visible !== false && (
          <div
            className="tv-rsi-bands-overlay"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 55,
              bottom: 0,
              pointerEvents: 'none',
              zIndex: 1,
            }}
          >
            {rsiBandsCoords ? (
              <>
                {indicator.showOverboughtFill !== false && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: Math.max(0, rsiBandsCoords.upperY),
                      background: `linear-gradient(to bottom, ${hexToRgba(indicator.overboughtFillColor || '#26a69a', 0.22)}, transparent)`,
                    }}
                  />
                )}
                {indicator.showBackgroundFill !== false && (
                  <div
                    style={{
                      position: 'absolute',
                      top: Math.max(0, rsiBandsCoords.upperY),
                      left: 0,
                      right: 0,
                      height: Math.max(0, rsiBandsCoords.lowerY - rsiBandsCoords.upperY),
                      backgroundColor: hexToRgba(indicator.backgroundFillColor || '#7e57c2', 0.12),
                    }}
                  />
                )}
                {indicator.showOversoldFill !== false && (
                  <div
                    style={{
                      position: 'absolute',
                      top: rsiBandsCoords.lowerY,
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: `linear-gradient(to top, ${hexToRgba(indicator.oversoldFillColor || '#ef5350', 0.22)}, transparent)`,
                    }}
                  />
                )}
              </>
            ) : (
              <>
                {indicator.showOverboughtFill !== false && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '30%',
                      background: `linear-gradient(to bottom, ${hexToRgba(indicator.overboughtFillColor || '#26a69a', 0.18)}, transparent)`,
                    }}
                  />
                )}
                {indicator.showBackgroundFill !== false && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '30%',
                      left: 0,
                      right: 0,
                      height: '40%',
                      backgroundColor: hexToRgba(indicator.backgroundFillColor || '#7e57c2', 0.12),
                    }}
                  />
                )}
                {indicator.showOversoldFill !== false && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '70%',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      background: `linear-gradient(to top, ${hexToRgba(indicator.oversoldFillColor || '#ef5350', 0.18)}, transparent)`,
                    }}
                  />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
