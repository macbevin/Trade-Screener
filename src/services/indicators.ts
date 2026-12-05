import { Candle } from '../types';

export interface IndicatorPoint {
  time: number;
  value: number;
}

export interface BollingerBandPoint {
  time: number;
  upper: number;
  middle: number;
  lower: number;
}

export interface MACDPoint {
  time: number;
  macd: number;
  signal: number;
  histogram: number;
}

export interface StochRSIPoint {
  time: number;
  k: number;
  d: number;
}

export interface ChannelPoint {
  time: number;
  upper: number;
  middle: number;
  lower: number;
}

// Simple Moving Average
export function calculateSMA(
  candles: Candle[],
  period: number = 20,
  source: string = 'close'
): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length < period) return result;

  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += getCandleSourcePrice(candles[i], source);
    if (i >= period) {
      sum -= getCandleSourcePrice(candles[i - period], source);
    }
    if (i >= period - 1) {
      result.push({
        time: candles[i].time,
        value: sum / period,
      });
    }
  }
  return result;
}

// Exponential Moving Average
export function calculateEMA(
  candles: Candle[],
  period: number = 20,
  source: string = 'close'
): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length < period) return result;

  const k = 2 / (period + 1);
  let ema =
    candles.slice(0, period).reduce((acc, c) => acc + getCandleSourcePrice(c, source), 0) / period;

  result.push({
    time: candles[period - 1].time,
    value: ema,
  });

  for (let i = period; i < candles.length; i++) {
    ema = getCandleSourcePrice(candles[i], source) * k + ema * (1 - k);
    result.push({
      time: candles[i].time,
      value: ema,
    });
  }
  return result;
}

// Weighted Moving Average (WMA)
export function calculateWMA(
  candles: Candle[],
  period: number = 20,
  source: string = 'close'
): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length < period) return result;

  const weightSum = (period * (period + 1)) / 2;

  for (let i = period - 1; i < candles.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += getCandleSourcePrice(candles[i - period + 1 + j], source) * (j + 1);
    }
    result.push({
      time: candles[i].time,
      value: sum / weightSum,
    });
  }
  return result;
}

// Volume Weighted Average Price (VWAP) - Resets at each UTC session day boundary like TradingView
export function calculateVWAP(candles: Candle[], source: string = 'hlc3'): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  let cumulativeTypicalVolume = 0;
  let cumulativeVolume = 0;
  let currentDay = -1;

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const day = Math.floor(c.time / 86400);
    if (day !== currentDay) {
      currentDay = day;
      cumulativeTypicalVolume = 0;
      cumulativeVolume = 0;
    }
    const typicalPrice = getCandleSourcePrice(c, source);
    cumulativeTypicalVolume += typicalPrice * c.volume;
    cumulativeVolume += c.volume;

    const vwap = cumulativeVolume > 0 ? cumulativeTypicalVolume / cumulativeVolume : typicalPrice;
    result.push({
      time: c.time,
      value: vwap,
    });
  }
  return result;
}

// Bollinger Bands
export function calculateBollingerBands(
  candles: Candle[],
  period: number = 20,
  stdDevMultiplier: number = 2,
  source: string = 'close'
): BollingerBandPoint[] {
  const result: BollingerBandPoint[] = [];
  if (candles.length < period) return result;

  for (let i = period - 1; i < candles.length; i++) {
    const slice = candles.slice(i - period + 1, i + 1);
    const vals = slice.map((c) => getCandleSourcePrice(c, source));
    const mean = vals.reduce((sum, v) => sum + v, 0) / period;
    const variance = vals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / period;
    const stdDev = Math.sqrt(variance);

    result.push({
      time: candles[i].time,
      upper: mean + stdDevMultiplier * stdDev,
      middle: mean,
      lower: mean - stdDevMultiplier * stdDev,
    });
  }
  return result;
}

// Average True Range (ATR)
export function calculateATR(candles: Candle[], period: number = 14): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length <= period) return result;

  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const tr = Math.max(
      candles[i].high - candles[i].low,
      Math.abs(candles[i].high - candles[i - 1].close),
      Math.abs(candles[i].low - candles[i - 1].close)
    );
    trs.push(tr);
  }

  let atr = trs.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result.push({
    time: candles[period].time,
    value: atr,
  });

  for (let i = period; i < trs.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
    result.push({
      time: candles[i + 1].time,
      value: atr,
    });
  }
  return result;
}

// Supertrend Indicator (exact TradingView ta.supertrend band latching)
export function calculateSupertrend(
  candles: Candle[],
  period: number = 10,
  multiplier: number = 3
): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length <= period) return result;
  const atrs = calculateATR(candles, period);
  const atrMap = new Map(atrs.map((a) => [a.time, a.value]));

  let direction = -1; // -1 = uptrend (lowerBand), 1 = downtrend (upperBand)
  let prevFinalUpper = 0;
  let prevFinalLower = 0;

  for (let i = period; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    const atr = atrMap.get(c.time) ?? (c.high - c.low);
    const hl2 = (c.high + c.low) / 2;

    const basicUpper = hl2 + multiplier * atr;
    const basicLower = hl2 - multiplier * atr;

    let finalUpper: number;
    let finalLower: number;
    if (i === period) {
      finalUpper = basicUpper;
      finalLower = basicLower;
      direction = c.close >= hl2 ? -1 : 1;
    } else {
      finalUpper = basicUpper < prevFinalUpper || prevClose > prevFinalUpper ? basicUpper : prevFinalUpper;
      finalLower = basicLower > prevFinalLower || prevClose < prevFinalLower ? basicLower : prevFinalLower;
      if (direction === 1) {
        direction = c.close > finalUpper ? -1 : 1;
      } else {
        direction = c.close < finalLower ? 1 : -1;
      }
    }

    prevFinalUpper = finalUpper;
    prevFinalLower = finalLower;

    result.push({
      time: c.time,
      value: direction === -1 ? finalLower : finalUpper,
    });
  }

  return result;
}

// Donchian Channels
export function calculateDonchianChannels(
  candles: Candle[],
  period: number = 20
): ChannelPoint[] {
  const result: ChannelPoint[] = [];
  if (candles.length < period) return result;

  for (let i = period - 1; i < candles.length; i++) {
    const slice = candles.slice(i - period + 1, i + 1);
    const upper = Math.max(...slice.map((c) => c.high));
    const lower = Math.min(...slice.map((c) => c.low));
    const middle = (upper + lower) / 2;

    result.push({
      time: candles[i].time,
      upper: Number(upper.toFixed(4)),
      middle: Number(middle.toFixed(4)),
      lower: Number(lower.toFixed(4)),
    });
  }
  return result;
}

// Keltner Channels (EMA + ATR multiplier)
export function calculateKeltnerChannels(
  candles: Candle[],
  period: number = 20,
  multiplier: number = 2
): ChannelPoint[] {
  const ema = calculateEMA(candles, period);
  const atr = calculateATR(candles, period);
  const atrMap = new Map(atr.map((a) => [a.time, a.value]));

  const result: ChannelPoint[] = [];
  for (const item of ema) {
    const a = atrMap.get(item.time) ?? item.value * 0.02;
    result.push({
      time: item.time,
      upper: Number((item.value + multiplier * a).toFixed(4)),
      middle: item.value,
      lower: Number((item.value - multiplier * a).toFixed(4)),
    });
  }
  return result;
}

export function getCandleSourcePrice(candle: Candle, source: string = 'close'): number {
  switch (source) {
    case 'open': return candle.open;
    case 'high': return candle.high;
    case 'low': return candle.low;
    case 'hl2': return (candle.high + candle.low) / 2;
    case 'hlc3': return (candle.high + candle.low + candle.close) / 3;
    case 'ohlc4': return (candle.open + candle.high + candle.low + candle.close) / 4;
    case 'close':
    default: return candle.close;
  }
}

// Relative Strength Index (RSI) with custom Source
export function calculateRSI(candles: Candle[], period: number = 14, source: string = 'close'): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length <= period) return result;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const diff = getCandleSourcePrice(candles[i], source) - getCandleSourcePrice(candles[i - 1], source);
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  let rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
  let rsi = 100 - 100 / (1 + rs);

  result.push({
    time: candles[period].time,
    value: Number(rsi.toFixed(2)),
  });

  for (let i = period + 1; i < candles.length; i++) {
    const diff = getCandleSourcePrice(candles[i], source) - getCandleSourcePrice(candles[i - 1], source);
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    rsi = 100 - 100 / (1 + rs);

    result.push({
      time: candles[i].time,
      value: Number(rsi.toFixed(2)),
    });
  }
  return result;
}

// Calculate Moving Average of RSI line (TradingView RSI-based MA)
export function calculateRsiMa(
  rsiPoints: IndicatorPoint[],
  maType: string = 'SMA',
  length: number = 14,
  _stdDev: number = 2
): { ma: IndicatorPoint[]; upper?: IndicatorPoint[]; lower?: IndicatorPoint[] } {
  const ma: IndicatorPoint[] = [];
  if (rsiPoints.length < length) return { ma };

  if (maType === 'EMA') {
    const k = 2 / (length + 1);
    let currentEMA = 0;
    for (let i = 0; i < length; i++) {
      currentEMA += rsiPoints[i].value;
    }
    currentEMA /= length;
    ma.push({ time: rsiPoints[length - 1].time, value: Number(currentEMA.toFixed(2)) });

    for (let i = length; i < rsiPoints.length; i++) {
      currentEMA = rsiPoints[i].value * k + currentEMA * (1 - k);
      ma.push({ time: rsiPoints[i].time, value: Number(currentEMA.toFixed(2)) });
    }
  } else if (maType === 'WMA') {
    const denom = (length * (length + 1)) / 2;
    for (let i = length - 1; i < rsiPoints.length; i++) {
      let sum = 0;
      for (let j = 0; j < length; j++) {
        sum += rsiPoints[i - length + 1 + j].value * (j + 1);
      }
      ma.push({ time: rsiPoints[i].time, value: Number((sum / denom).toFixed(2)) });
    }
  } else {
    // Default SMA
    let windowSum = 0;
    for (let i = 0; i < length; i++) {
      windowSum += rsiPoints[i].value;
    }
    ma.push({ time: rsiPoints[length - 1].time, value: Number((windowSum / length).toFixed(2)) });

    for (let i = length; i < rsiPoints.length; i++) {
      windowSum += rsiPoints[i].value - rsiPoints[i - length].value;
      ma.push({ time: rsiPoints[i].time, value: Number((windowSum / length).toFixed(2)) });
    }
  }

  return { ma };
}

// Moving Average Convergence Divergence (MACD)
export function calculateMACD(
  candles: Candle[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): MACDPoint[] {
  const fastEMA = calculateEMA(candles, fastPeriod);
  const slowEMA = calculateEMA(candles, slowPeriod);

  const fastMap = new Map(fastEMA.map((item) => [item.time, item.value]));
  const macdLine: { time: number; value: number }[] = [];

  for (const item of slowEMA) {
    const f = fastMap.get(item.time);
    if (f !== undefined) {
      macdLine.push({
        time: item.time,
        value: f - item.value,
      });
    }
  }

  if (macdLine.length < signalPeriod) return [];

  const k = 2 / (signalPeriod + 1);
  let signal = macdLine.slice(0, signalPeriod).reduce((acc, m) => acc + m.value, 0) / signalPeriod;

  const result: MACDPoint[] = [];
  result.push({
    time: macdLine[signalPeriod - 1].time,
    macd: macdLine[signalPeriod - 1].value,
    signal,
    histogram: macdLine[signalPeriod - 1].value - signal,
  });

  for (let i = signalPeriod; i < macdLine.length; i++) {
    signal = macdLine[i].value * k + signal * (1 - k);
    const macdVal = macdLine[i].value;
    result.push({
      time: macdLine[i].time,
      macd: macdVal,
      signal,
      histogram: macdVal - signal,
    });
  }

  return result;
}

// Commodity Channel Index (CCI)
export function calculateCCI(
  candles: Candle[],
  period: number = 20,
  source: string = 'hlc3'
): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length < period) return result;

  const typicalPrices = candles.map((c) => getCandleSourcePrice(c, source));

  for (let i = period - 1; i < candles.length; i++) {
    const slice = typicalPrices.slice(i - period + 1, i + 1);
    const smaTP = slice.reduce((a, b) => a + b, 0) / period;
    const meanDev = slice.reduce((a, b) => a + Math.abs(b - smaTP), 0) / period;

    const cci = meanDev === 0 ? 0 : (typicalPrices[i] - smaTP) / (0.015 * meanDev);
    result.push({
      time: candles[i].time,
      value: Number(cci.toFixed(2)),
    });
  }
  return result;
}

// Williams %R
export function calculateWilliamsR(candles: Candle[], period: number = 14): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length < period) return result;

  for (let i = period - 1; i < candles.length; i++) {
    const slice = candles.slice(i - period + 1, i + 1);
    const highestHigh = Math.max(...slice.map((c) => c.high));
    const lowestLow = Math.min(...slice.map((c) => c.low));
    const range = highestHigh - lowestLow;

    const wr = range === 0 ? -50 : ((highestHigh - candles[i].close) / range) * -100;
    result.push({
      time: candles[i].time,
      value: Number(wr.toFixed(2)),
    });
  }
  return result;
}

// On-Balance Volume (OBV)
export function calculateOBV(candles: Candle[]): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length === 0) return result;

  let currentOBV = 0;
  result.push({ time: candles[0].time, value: currentOBV });

  for (let i = 1; i < candles.length; i++) {
    if (candles[i].close > candles[i - 1].close) {
      currentOBV += candles[i].volume;
    } else if (candles[i].close < candles[i - 1].close) {
      currentOBV -= candles[i].volume;
    }
    result.push({
      time: candles[i].time,
      value: currentOBV,
    });
  }
  return result;
}

// Convert standard candles to Heikin-Ashi candlesticks
export function convertToHeikinAshi(candles: Candle[]): Candle[] {
  if (candles.length === 0) return [];
  const haCandles: Candle[] = [];

  let prevOpen = candles[0].open;
  let prevClose = candles[0].close;

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const haClose = (c.open + c.high + c.low + c.close) / 4;
    const haOpen = i === 0 ? (c.open + c.close) / 2 : (prevOpen + prevClose) / 2;
    const haHigh = Math.max(c.high, haOpen, haClose);
    const haLow = Math.min(c.low, haOpen, haClose);

    haCandles.push({
      time: c.time,
      open: Number(haOpen.toFixed(4)),
      high: Number(haHigh.toFixed(4)),
      low: Number(haLow.toFixed(4)),
      close: Number(haClose.toFixed(4)),
      volume: c.volume,
    });

    prevOpen = haOpen;
    prevClose = haClose;
  }

  return haCandles;
}

// Parabolic SAR
export function calculateParabolicSAR(
  candles: Candle[],
  start: number = 0.02,
  increment: number = 0.02,
  max: number = 0.2
): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length < 3) return result;

  let isUp = candles[1].close >= candles[0].close;
  let af = start;
  let ep = isUp ? Math.max(candles[0].high, candles[1].high) : Math.min(candles[0].low, candles[1].low);
  let sar = isUp ? candles[0].low : candles[0].high;

  result.push({ time: candles[0].time, value: Number(sar.toFixed(4)) });

  for (let i = 1; i < candles.length; i++) {
    const prevSar = sar;
    sar = prevSar + af * (ep - prevSar);

    if (isUp) {
      if (i >= 2) sar = Math.min(sar, candles[i - 1].low, candles[i - 2].low);
      if (candles[i].low < sar) {
        isUp = false;
        sar = ep;
        ep = candles[i].low;
        af = start;
      } else {
        if (candles[i].high > ep) {
          ep = candles[i].high;
          af = Math.min(max, af + increment);
        }
      }
    } else {
      if (i >= 2) sar = Math.max(sar, candles[i - 1].high, candles[i - 2].high);
      if (candles[i].high > sar) {
        isUp = true;
        sar = ep;
        ep = candles[i].high;
        af = start;
      } else {
        if (candles[i].low < ep) {
          ep = candles[i].low;
          af = Math.min(max, af + increment);
        }
      }
    }

    result.push({ time: candles[i].time, value: Number(sar.toFixed(4)) });
  }
  return result;
}

export interface IchimokuPoint {
  time: number;
  conversion: number | null;
  base: number | null;
  spanA: number | null;
  spanB: number | null;
  lagging: number | null;
}

// Ichimoku Cloud (exact TradingView Pine Script 9, 26, 52, 26 displacement + Kumo + Chikou)
export function calculateIchimokuCloud(
  candles: Candle[],
  conversionPeriod: number = 9,
  basePeriod: number = 26,
  spanBPeriod: number = 52,
  displacement: number = 26
): IchimokuPoint[] {
  if (candles.length === 0) return [];
  const offset = Math.max(0, displacement - 1);
  const stepSec =
    candles.length >= 2
      ? Math.max(1, candles[candles.length - 1].time - candles[candles.length - 2].time)
      : 86400;

  const midpoint = (endIdx: number, len: number): number | null => {
    if (endIdx < len - 1) return null;
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = endIdx - len + 1; j <= endIdx; j++) {
      if (candles[j].high > hi) hi = candles[j].high;
      if (candles[j].low < lo) lo = candles[j].low;
    }
    return (hi + lo) / 2;
  };

  const totalLen = candles.length + offset;
  const result: IchimokuPoint[] = new Array(totalLen);
  for (let i = 0; i < totalLen; i++) {
    const t =
      i < candles.length
        ? candles[i].time
        : candles[candles.length - 1].time + (i - candles.length + 1) * stepSec;
    result[i] = {
      time: t,
      conversion: null,
      base: null,
      spanA: null,
      spanB: null,
      lagging: null,
    };
  }

  for (let i = 0; i < candles.length; i++) {
    const conv = midpoint(i, conversionPeriod);
    const base = midpoint(i, basePeriod);
    const spanA = conv !== null && base !== null ? (conv + base) / 2 : null;
    const spanB = midpoint(i, spanBPeriod);

    result[i].conversion = conv;
    result[i].base = base;

    // Leading Spans projected forward by (displacement - 1) bars
    const fwdIdx = i + offset;
    if (fwdIdx < totalLen) {
      result[fwdIdx].spanA = spanA;
      result[fwdIdx].spanB = spanB;
    }

    // Lagging Span (Chikou) projected backward by (displacement - 1) bars
    const bwdIdx = i - offset;
    if (bwdIdx >= 0) {
      result[bwdIdx].lagging = candles[i].close;
    }
  }

  return result;
}

export interface StochRsiPoint {
  time: number;
  k: number;
  d: number;
}

// Stochastic RSI
export function calculateStochRSI(
  candles: Candle[],
  rsiLength: number = 14,
  stochLength: number = 14,
  kSmooth: number = 3,
  dSmooth: number = 3,
  source: string = 'close'
): StochRsiPoint[] {
  const rsi = calculateRSI(candles, rsiLength, source);
  if (rsi.length < stochLength) return [];

  const rawStoch: { time: number; val: number }[] = [];
  for (let i = stochLength - 1; i < rsi.length; i++) {
    const slice = rsi.slice(i - stochLength + 1, i + 1).map((p) => p.value);
    const minRsi = Math.min(...slice);
    const maxRsi = Math.max(...slice);
    const val = maxRsi === minRsi ? 50 : ((rsi[i].value - minRsi) / (maxRsi - minRsi)) * 100;
    rawStoch.push({ time: rsi[i].time, val });
  }

  const kArr: { time: number; k: number }[] = [];
  for (let i = kSmooth - 1; i < rawStoch.length; i++) {
    const avg = rawStoch.slice(i - kSmooth + 1, i + 1).reduce((s, p) => s + p.val, 0) / kSmooth;
    kArr.push({ time: rawStoch[i].time, k: Number(avg.toFixed(2)) });
  }

  const result: StochRsiPoint[] = [];
  for (let i = dSmooth - 1; i < kArr.length; i++) {
    const dAvg = kArr.slice(i - dSmooth + 1, i + 1).reduce((s, p) => s + p.k, 0) / dSmooth;
    result.push({ time: kArr[i].time, k: kArr[i].k, d: Number(dAvg.toFixed(2)) });
  }
  return result;
}

// Money Flow Index (MFI)
export function calculateMFI(candles: Candle[], period: number = 14): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length <= period) return result;

  const tp = candles.map((c) => (c.high + c.low + c.close) / 3);
  const posMF: number[] = [0];
  const negMF: number[] = [0];

  for (let i = 1; i < candles.length; i++) {
    const rawMF = tp[i] * candles[i].volume;
    if (tp[i] > tp[i - 1]) {
      posMF.push(rawMF);
      negMF.push(0);
    } else if (tp[i] < tp[i - 1]) {
      posMF.push(0);
      negMF.push(rawMF);
    } else {
      posMF.push(0);
      negMF.push(0);
    }
  }

  for (let i = period; i < candles.length; i++) {
    let sumPos = 0;
    let sumNeg = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sumPos += posMF[j];
      sumNeg += negMF[j];
    }
    const mfi = sumNeg === 0 ? 100 : 100 - 100 / (1 + sumPos / sumNeg);
    result.push({ time: candles[i].time, value: Number(mfi.toFixed(2)) });
  }
  return result;
}

export interface AdxPoint {
  time: number;
  adx: number;
  plusDI: number;
  minusDI: number;
}

// Average Directional Index (ADX)
export function calculateADX(candles: Candle[], diLength: number = 14, adxSmoothing: number = 14): AdxPoint[] {
  const result: AdxPoint[] = [];
  if (candles.length <= diLength + adxSmoothing) return result;

  const tr: number[] = [0];
  const plusDM: number[] = [0];
  const minusDM: number[] = [0];

  for (let i = 1; i < candles.length; i++) {
    const upMove = candles[i].high - candles[i - 1].high;
    const downMove = candles[i - 1].low - candles[i].low;
    plusDM.push(upMove > downMove && upMove > 0 ? upMove : 0);
    minusDM.push(downMove > upMove && downMove > 0 ? downMove : 0);
    tr.push(
      Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - candles[i - 1].close),
        Math.abs(candles[i].low - candles[i - 1].close)
      )
    );
  }

  let smTR = tr.slice(1, diLength + 1).reduce((a, b) => a + b, 0);
  let smPlus = plusDM.slice(1, diLength + 1).reduce((a, b) => a + b, 0);
  let smMinus = minusDM.slice(1, diLength + 1).reduce((a, b) => a + b, 0);

  const dxList: { time: number; dx: number; plusDI: number; minusDI: number }[] = [];
  for (let i = diLength; i < candles.length; i++) {
    if (i > diLength) {
      smTR = smTR - smTR / diLength + tr[i];
      smPlus = smPlus - smPlus / diLength + plusDM[i];
      smMinus = smMinus - smMinus / diLength + minusDM[i];
    }
    const pDI = smTR > 0 ? (smPlus / smTR) * 100 : 0;
    const mDI = smTR > 0 ? (smMinus / smTR) * 100 : 0;
    const dx = pDI + mDI > 0 ? (Math.abs(pDI - mDI) / (pDI + mDI)) * 100 : 0;
    dxList.push({ time: candles[i].time, dx, plusDI: pDI, minusDI: mDI });
  }

  if (dxList.length < adxSmoothing) return result;
  let adx = dxList.slice(0, adxSmoothing).reduce((s, d) => s + d.dx, 0) / adxSmoothing;
  result.push({
    time: dxList[adxSmoothing - 1].time,
    adx: Number(adx.toFixed(2)),
    plusDI: Number(dxList[adxSmoothing - 1].plusDI.toFixed(2)),
    minusDI: Number(dxList[adxSmoothing - 1].minusDI.toFixed(2)),
  });
  for (let i = adxSmoothing; i < dxList.length; i++) {
    adx = (adx * (adxSmoothing - 1) + dxList[i].dx) / adxSmoothing;
    result.push({
      time: dxList[i].time,
      adx: Number(adx.toFixed(2)),
      plusDI: Number(dxList[i].plusDI.toFixed(2)),
      minusDI: Number(dxList[i].minusDI.toFixed(2)),
    });
  }
  return result;
}

// Chaikin Money Flow (CMF)
export function calculateCMF(candles: Candle[], period: number = 20): IndicatorPoint[] {
  const result: IndicatorPoint[] = [];
  if (candles.length < period) return result;

  for (let i = period - 1; i < candles.length; i++) {
    let mfvSum = 0;
    let volSum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      const c = candles[j];
      const hl = c.high - c.low;
      const mfm = hl === 0 ? 0 : (c.close - c.low - (c.high - c.close)) / hl;
      mfvSum += mfm * c.volume;
      volSum += c.volume;
    }
    const cmf = volSum === 0 ? 0 : mfvSum / volSum;
    result.push({ time: candles[i].time, value: Number(cmf.toFixed(4)) });
  }
  return result;
}

function emaFromNumbers(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period || period < 1) return out;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  let ema = sum / period;
  out[period - 1] = ema;
  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

function wmaFromNumbers(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period || period < 1) return out;
  const weightSum = (period * (period + 1)) / 2;
  for (let i = period - 1; i < values.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += values[i - period + 1 + j] * (j + 1);
    }
    out[i] = sum / weightSum;
  }
  return out;
}

// Double EMA (DEMA = 2 * EMA - EMA(EMA))
export function calculateDEMA(candles: Candle[], period: number = 9, source: string = 'close'): IndicatorPoint[] {
  const vals = candles.map((c) => getCandleSourcePrice(c, source));
  const ema1 = emaFromNumbers(vals, period);
  const valid1: number[] = [];
  const validIdx: number[] = [];
  ema1.forEach((v, idx) => {
    if (v !== null) {
      valid1.push(v);
      validIdx.push(idx);
    }
  });
  const ema2 = emaFromNumbers(valid1, period);
  const res: IndicatorPoint[] = [];
  ema2.forEach((e2, i) => {
    if (e2 !== null) {
      const origIdx = validIdx[i];
      res.push({ time: candles[origIdx].time, value: Number((2 * valid1[i] - e2).toFixed(4)) });
    }
  });
  return res;
}

// Triple EMA (TEMA = 3*EMA1 - 3*EMA2 + EMA3)
export function calculateTEMA(candles: Candle[], period: number = 9, source: string = 'close'): IndicatorPoint[] {
  const vals = candles.map((c) => getCandleSourcePrice(c, source));
  const ema1 = emaFromNumbers(vals, period);
  const v1: number[] = [];
  const idx1: number[] = [];
  ema1.forEach((v, i) => {
    if (v !== null) { v1.push(v); idx1.push(i); }
  });
  const ema2 = emaFromNumbers(v1, period);
  const v2: number[] = [];
  const v1Match: number[] = [];
  const idx2: number[] = [];
  ema2.forEach((v, i) => {
    if (v !== null) { v2.push(v); v1Match.push(v1[i]); idx2.push(idx1[i]); }
  });
  const ema3 = emaFromNumbers(v2, period);
  const res: IndicatorPoint[] = [];
  ema3.forEach((e3, i) => {
    if (e3 !== null) {
      const origIdx = idx2[i];
      const val = 3 * v1Match[i] - 3 * v2[i] + e3;
      res.push({ time: candles[origIdx].time, value: Number(val.toFixed(4)) });
    }
  });
  return res;
}

// Hull Moving Average (HMA = WMA(2*WMA(n/2) - WMA(n), sqrt(n)))
export function calculateHMA(candles: Candle[], period: number = 9, source: string = 'close'): IndicatorPoint[] {
  const vals = candles.map((c) => getCandleSourcePrice(c, source));
  const half = Math.max(1, Math.floor(period / 2));
  const sqrtP = Math.max(1, Math.round(Math.sqrt(period)));
  const wmaHalf = wmaFromNumbers(vals, half);
  const wmaFull = wmaFromNumbers(vals, period);
  const diff: number[] = [];
  const diffIdx: number[] = [];
  for (let i = 0; i < vals.length; i++) {
    if (wmaHalf[i] !== null && wmaFull[i] !== null) {
      diff.push(2 * wmaHalf[i]! - wmaFull[i]!);
      diffIdx.push(i);
    }
  }
  const hma = wmaFromNumbers(diff, sqrtP);
  const res: IndicatorPoint[] = [];
  hma.forEach((v, i) => {
    if (v !== null) res.push({ time: candles[diffIdx[i]].time, value: Number(v.toFixed(4)) });
  });
  return res;
}

// Linear Regression Curve / Least Squares Moving Average (LSMA)
export function calculateLSMA(candles: Candle[], period: number = 25, source: string = 'close'): IndicatorPoint[] {
  const res: IndicatorPoint[] = [];
  if (candles.length < period || period < 2) return res;
  const vals = candles.map((c) => getCandleSourcePrice(c, source));
  const sumX = (period * (period - 1)) / 2;
  const sumX2 = ((period - 1) * period * (2 * period - 1)) / 6;
  const denom = period * sumX2 - sumX * sumX;
  for (let i = period - 1; i < vals.length; i++) {
    let sumY = 0;
    let sumXY = 0;
    for (let j = 0; j < period; j++) {
      const y = vals[i - period + 1 + j];
      sumY += y;
      sumXY += j * y;
    }
    const slope = denom === 0 ? 0 : (period * sumXY - sumX * sumY) / denom;
    const intercept = (sumY - slope * sumX) / period;
    const val = intercept + slope * (period - 1);
    res.push({ time: candles[i].time, value: Number(val.toFixed(4)) });
  }
  return res;
}

export interface PivotPointsResult {
  p: number;
  r1: number;
  s1: number;
  r2: number;
  s2: number;
  r3: number;
  s3: number;
}

// Traditional Pivot Points from lookback window
export function calculatePivotPoints(candles: Candle[], lookback: number = 24): PivotPointsResult | null {
  if (candles.length < 2) return null;
  const slice = candles.slice(Math.max(0, candles.length - lookback - 1), candles.length - 1);
  if (slice.length === 0) return null;
  const high = Math.max(...slice.map((c) => c.high));
  const low = Math.min(...slice.map((c) => c.low));
  const close = slice[slice.length - 1].close;
  const p = (high + low + close) / 3;
  return {
    p: Number(p.toFixed(4)),
    r1: Number((2 * p - low).toFixed(4)),
    s1: Number((2 * p - high).toFixed(4)),
    r2: Number((p + (high - low)).toFixed(4)),
    s2: Number((p - (high - low)).toFixed(4)),
    r3: Number((high + 2 * (p - low)).toFixed(4)),
    s3: Number((low - 2 * (high - p)).toFixed(4)),
  };
}

// Zig Zag
export function calculateZigZag(candles: Candle[], deviationPct: number = 5, depth: number = 10): IndicatorPoint[] {
  if (candles.length < depth) return [];
  const pivots: IndicatorPoint[] = [];
  let trend = 0; // 1 up, -1 down
  let lastPivotPrice = candles[0].close;
  let lastPivotTime = candles[0].time;
  const dev = deviationPct / 100;
  pivots.push({ time: lastPivotTime, value: lastPivotPrice });

  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    if (trend === 0) {
      if (c.high >= lastPivotPrice * (1 + dev)) {
        trend = 1;
        lastPivotPrice = c.high;
        lastPivotTime = c.time;
        pivots.push({ time: lastPivotTime, value: lastPivotPrice });
      } else if (c.low <= lastPivotPrice * (1 - dev)) {
        trend = -1;
        lastPivotPrice = c.low;
        lastPivotTime = c.time;
        pivots.push({ time: lastPivotTime, value: lastPivotPrice });
      }
    } else if (trend === 1) {
      if (c.high > lastPivotPrice) {
        lastPivotPrice = c.high;
        lastPivotTime = c.time;
        pivots[pivots.length - 1] = { time: lastPivotTime, value: lastPivotPrice };
      } else if (c.low <= lastPivotPrice * (1 - dev)) {
        trend = -1;
        lastPivotPrice = c.low;
        lastPivotTime = c.time;
        pivots.push({ time: lastPivotTime, value: lastPivotPrice });
      }
    } else {
      if (c.low < lastPivotPrice) {
        lastPivotPrice = c.low;
        lastPivotTime = c.time;
        pivots[pivots.length - 1] = { time: lastPivotTime, value: lastPivotPrice };
      } else if (c.high >= lastPivotPrice * (1 + dev)) {
        trend = 1;
        lastPivotPrice = c.high;
        lastPivotTime = c.time;
        pivots.push({ time: lastPivotTime, value: lastPivotPrice });
      }
    }
  }
  return pivots;
}

// Stochastic (%K, %D)
export function calculateStochastic(
  candles: Candle[],
  kLength: number = 14,
  kSmooth: number = 1,
  dSmooth: number = 3
): StochRsiPoint[] {
  if (candles.length < kLength) return [];
  const rawK: { time: number; val: number }[] = [];
  for (let i = kLength - 1; i < candles.length; i++) {
    const slice = candles.slice(i - kLength + 1, i + 1);
    const hi = Math.max(...slice.map((c) => c.high));
    const lo = Math.min(...slice.map((c) => c.low));
    const val = hi === lo ? 50 : ((candles[i].close - lo) / (hi - lo)) * 100;
    rawK.push({ time: candles[i].time, val });
  }
  const smoothK: { time: number; k: number }[] = [];
  for (let i = kSmooth - 1; i < rawK.length; i++) {
    const avg = rawK.slice(i - kSmooth + 1, i + 1).reduce((s, p) => s + p.val, 0) / kSmooth;
    smoothK.push({ time: rawK[i].time, k: Number(avg.toFixed(2)) });
  }
  const res: StochRsiPoint[] = [];
  for (let i = dSmooth - 1; i < smoothK.length; i++) {
    const dAvg = smoothK.slice(i - dSmooth + 1, i + 1).reduce((s, p) => s + p.k, 0) / dSmooth;
    res.push({ time: smoothK[i].time, k: smoothK[i].k, d: Number(dAvg.toFixed(2)) });
  }
  return res;
}

// Rate of Change (ROC)
export function calculateROC(candles: Candle[], period: number = 9, source: string = 'close'): IndicatorPoint[] {
  const res: IndicatorPoint[] = [];
  if (candles.length <= period) return res;
  for (let i = period; i < candles.length; i++) {
    const cur = getCandleSourcePrice(candles[i], source);
    const prev = getCandleSourcePrice(candles[i - period], source);
    const roc = prev === 0 ? 0 : ((cur - prev) / prev) * 100;
    res.push({ time: candles[i].time, value: Number(roc.toFixed(2)) });
  }
  return res;
}

// Momentum (MOM)
export function calculateMomentum(candles: Candle[], period: number = 10, source: string = 'close'): IndicatorPoint[] {
  const res: IndicatorPoint[] = [];
  if (candles.length <= period) return res;
  for (let i = period; i < candles.length; i++) {
    const cur = getCandleSourcePrice(candles[i], source);
    const prev = getCandleSourcePrice(candles[i - period], source);
    res.push({ time: candles[i].time, value: Number((cur - prev).toFixed(4)) });
  }
  return res;
}

// Awesome Oscillator (AO = SMA(hl2, 5) - SMA(hl2, 34))
export function calculateAwesomeOscillator(candles: Candle[]): IndicatorPoint[] {
  const res: IndicatorPoint[] = [];
  if (candles.length < 34) return res;
  const hl2 = candles.map((c) => (c.high + c.low) / 2);
  for (let i = 33; i < candles.length; i++) {
    const sma5 = hl2.slice(i - 4, i + 1).reduce((a, b) => a + b, 0) / 5;
    const sma34 = hl2.slice(i - 33, i + 1).reduce((a, b) => a + b, 0) / 34;
    res.push({ time: candles[i].time, value: Number((sma5 - sma34).toFixed(4)) });
  }
  return res;
}

// TRIX (1-period ROC of triple-smoothed EMA in %)
export function calculateTRIX(candles: Candle[], period: number = 18): IndicatorPoint[] {
  const vals = candles.map((c) => Math.log(Math.max(1e-8, c.close)));
  const e1 = emaFromNumbers(vals, period);
  const v1: number[] = [];
  const idx1: number[] = [];
  e1.forEach((v, i) => { if (v !== null) { v1.push(v); idx1.push(i); } });
  const e2 = emaFromNumbers(v1, period);
  const v2: number[] = [];
  const idx2: number[] = [];
  e2.forEach((v, i) => { if (v !== null) { v2.push(v); idx2.push(idx1[i]); } });
  const e3 = emaFromNumbers(v2, period);
  const res: IndicatorPoint[] = [];
  let prev: number | null = null;
  e3.forEach((v, i) => {
    if (v !== null) {
      if (prev !== null) {
        res.push({ time: candles[idx2[i]].time, value: Number(((v - prev) * 10000).toFixed(2)) });
      }
      prev = v;
    }
  });
  return res;
}

// Know Sure Thing (KST)
export function calculateKST(candles: Candle[]): StochRsiPoint[] {
  if (candles.length < 45) return [];
  const roc = (len: number, idx: number) => {
    if (idx < len) return 0;
    const prev = candles[idx - len].close;
    return prev === 0 ? 0 : ((candles[idx].close - prev) / prev) * 100;
  };
  const smaAt = (arr: number[], end: number, len: number) => {
    const start = Math.max(0, end - len + 1);
    let s = 0;
    for (let j = start; j <= end; j++) s += arr[j];
    return s / (end - start + 1);
  };
  const r1 = candles.map((_, i) => roc(10, i));
  const r2 = candles.map((_, i) => roc(15, i));
  const r3 = candles.map((_, i) => roc(20, i));
  const r4 = candles.map((_, i) => roc(30, i));
  const kstArr: { time: number; k: number }[] = [];
  for (let i = 39; i < candles.length; i++) {
    const kst =
      smaAt(r1, i, 10) * 1 +
      smaAt(r2, i, 10) * 2 +
      smaAt(r3, i, 10) * 3 +
      smaAt(r4, i, 15) * 4;
    kstArr.push({ time: candles[i].time, k: Number(kst.toFixed(2)) });
  }
  const res: StochRsiPoint[] = [];
  for (let i = 8; i < kstArr.length; i++) {
    const sig = kstArr.slice(i - 8, i + 1).reduce((s, p) => s + p.k, 0) / 9;
    res.push({ time: kstArr[i].time, k: kstArr[i].k, d: Number(sig.toFixed(2)) });
  }
  return res;
}

// Volume Oscillator (% difference between short & long volume EMA)
export function calculateVolumeOscillator(
  candles: Candle[],
  shortLen: number = 5,
  longLen: number = 10
): IndicatorPoint[] {
  const vols = candles.map((c) => c.volume);
  const eShort = emaFromNumbers(vols, shortLen);
  const eLong = emaFromNumbers(vols, longLen);
  const res: IndicatorPoint[] = [];
  for (let i = 0; i < candles.length; i++) {
    if (eShort[i] !== null && eLong[i] !== null && eLong[i]! !== 0) {
      const vo = ((eShort[i]! - eLong[i]!) / eLong[i]!) * 100;
      res.push({ time: candles[i].time, value: Number(vo.toFixed(2)) });
    }
  }
  return res;
}

// Choppiness Index (CHOP)
export function calculateCHOP(candles: Candle[], period: number = 14): IndicatorPoint[] {
  const res: IndicatorPoint[] = [];
  if (candles.length <= period) return res;
  const tr: number[] = [0];
  for (let i = 1; i < candles.length; i++) {
    tr.push(
      Math.max(
        candles[i].high - candles[i].low,
        Math.abs(candles[i].high - candles[i - 1].close),
        Math.abs(candles[i].low - candles[i - 1].close)
      )
    );
  }
  const logLen = Math.log10(period);
  for (let i = period; i < candles.length; i++) {
    let sumTR = 0;
    let hi = -Infinity;
    let lo = Infinity;
    for (let j = i - period + 1; j <= i; j++) {
      sumTR += tr[j];
      if (candles[j].high > hi) hi = candles[j].high;
      if (candles[j].low < lo) lo = candles[j].low;
    }
    const range = hi - lo;
    const chop = range <= 0 || sumTR <= 0 ? 50 : (100 * Math.log10(sumTR / range)) / logLen;
    res.push({ time: candles[i].time, value: Number(chop.toFixed(2)) });
  }
  return res;
}

// Aroon (Up & Down)
export function calculateAroon(candles: Candle[], period: number = 14): StochRsiPoint[] {
  const res: StochRsiPoint[] = [];
  if (candles.length <= period) return res;
  for (let i = period; i < candles.length; i++) {
    let highIdx = i - period;
    let lowIdx = i - period;
    for (let j = i - period; j <= i; j++) {
      if (candles[j].high >= candles[highIdx].high) highIdx = j;
      if (candles[j].low <= candles[lowIdx].low) lowIdx = j;
    }
    const aroonUp = ((period - (i - highIdx)) / period) * 100;
    const aroonDown = ((period - (i - lowIdx)) / period) * 100;
    res.push({ time: candles[i].time, k: Number(aroonUp.toFixed(2)), d: Number(aroonDown.toFixed(2)) });
  }
  return res;
}
