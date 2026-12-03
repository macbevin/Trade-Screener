import { Candle, DEFAULT_FRVP_OPTIONS, VolumeProfileOptions } from '../types';

export interface VolumeProfileRow {
  index: number;
  priceLow: number;
  priceHigh: number;
  midPrice: number;
  upVolume: number;
  downVolume: number;
  totalVolume: number;
  deltaVolume: number;
  inValueArea: boolean;
}

export interface DevelopingPoint {
  time: number;
  price: number;
}

export interface VolumeProfileResult {
  rows: VolumeProfileRow[];
  rangeLow: number;
  rangeHigh: number;
  pocIndex: number;
  pocPrice: number;
  vahIndex: number;
  vahPrice: number;
  valIndex: number;
  valPrice: number;
  maxRowVolume: number;
  maxAbsDelta: number;
  totalVolume: number;
  candleCount: number;
  developingPoc: DevelopingPoint[];
  developingVah: DevelopingPoint[];
  developingVal: DevelopingPoint[];
}

export function formatCompactVolume(vol: number): string {
  const abs = Math.abs(vol);
  const sign = vol < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)}K`;
  if (abs >= 1) return `${sign}${abs.toFixed(0)}`;
  return `${sign}${abs.toFixed(2)}`;
}

export function mergeFrvpOptions(extraData?: Record<string, any>): VolumeProfileOptions {
  return {
    ...DEFAULT_FRVP_OPTIONS,
    ...(extraData || {}),
  };
}

function computeValueArea(
  totals: number[],
  pocIdx: number,
  targetPct: number
): { valIdx: number; vahIdx: number } {
  const n = totals.length;
  if (n === 0) return { valIdx: 0, vahIdx: 0 };

  const totalSum = totals.reduce((a, b) => a + b, 0);
  if (totalSum <= 0) return { valIdx: pocIdx, vahIdx: pocIdx };

  const targetVol = totalSum * Math.min(1, Math.max(0.01, targetPct / 100));
  let vaSum = totals[pocIdx];
  let low = pocIdx;
  let high = pocIdx;

  // TradingView Value Area algorithm: compare up to 2 adjacent rows above vs below
  while (vaSum < targetVol && (low > 0 || high < n - 1)) {
    const up1 = high + 1 < n ? totals[high + 1] : -1;
    const up2 = high + 2 < n ? totals[high + 2] : 0;
    const down1 = low - 1 >= 0 ? totals[low - 1] : -1;
    const down2 = low - 2 >= 0 ? totals[low - 2] : 0;

    if (up1 < 0 && down1 < 0) break;

    const upPair = up1 >= 0 ? up1 + up2 : -1;
    const downPair = down1 >= 0 ? down1 + down2 : -1;

    if (upPair >= downPair && high + 1 < n) {
      high += 1;
      vaSum += totals[high];
      if (vaSum < targetVol && high + 1 < n && up2 > 0) {
        high += 1;
        vaSum += totals[high];
      }
    } else if (low - 1 >= 0) {
      low -= 1;
      vaSum += totals[low];
      if (vaSum < targetVol && low - 1 >= 0 && down2 > 0) {
        low -= 1;
        vaSum += totals[low];
      }
    } else if (high + 1 < n) {
      high += 1;
      vaSum += totals[high];
    } else {
      break;
    }
  }

  return { valIdx: low, vahIdx: high };
}

export function calculateFixedRangeVolumeProfile(
  candles: Candle[],
  startTime: number,
  endTime: number,
  options: VolumeProfileOptions
): VolumeProfileResult | null {
  if (!candles || candles.length === 0) return null;

  const tMin = Math.min(startTime, endTime);
  const tMax = Math.max(startTime, endTime);

  const rangeCandles = candles.filter((c) => {
    const t = typeof c.time === 'number' ? c.time : 0;
    return t >= tMin && t <= tMax;
  });

  if (rangeCandles.length === 0) return null;

  let rangeLow = Infinity;
  let rangeHigh = -Infinity;
  for (const c of rangeCandles) {
    if (c.low < rangeLow) rangeLow = c.low;
    if (c.high > rangeHigh) rangeHigh = c.high;
  }

  if (!isFinite(rangeLow) || !isFinite(rangeHigh)) return null;
  if (rangeHigh <= rangeLow) {
    rangeHigh = rangeLow * 1.002 + 0.0001;
  }

  // Determine number of rows
  const priceSpan = rangeHigh - rangeLow;
  let numRows = Math.round(options.rowSize || 24);
  if (options.rowsLayout === 'Ticks per Row') {
    const approxTick = rangeHigh > 1000 ? 0.5 : rangeHigh > 10 ? 0.01 : 0.0001;
    const stepPrice = Math.max(approxTick, (options.rowSize || 10) * approxTick);
    numRows = Math.round(priceSpan / stepPrice);
  }
  numRows = Math.max(5, Math.min(120, numRows));

  const rowHeight = priceSpan / numRows;
  const upArr = new Array<number>(numRows).fill(0);
  const downArr = new Array<number>(numRows).fill(0);
  const totalArr = new Array<number>(numRows).fill(0);

  const developingPoc: DevelopingPoint[] = [];
  const developingVah: DevelopingPoint[] = [];
  const developingVal: DevelopingPoint[] = [];

  const trackDeveloping = options.showDevelopingPOC || options.showDevelopingVA;

  for (let ci = 0; ci < rangeCandles.length; ci++) {
    const c = rangeCandles[ci];
    const vol = Math.max(0.0001, c.volume || 1);
    const isUp = c.close >= c.open;
    const cLow = Math.max(rangeLow, c.low);
    const cHigh = Math.min(rangeHigh, c.high);

    const startBin = Math.max(0, Math.min(numRows - 1, Math.floor((cLow - rangeLow) / rowHeight)));
    const endBin = Math.max(0, Math.min(numRows - 1, Math.floor((cHigh - rangeLow - 1e-12) / rowHeight)));

    if (startBin === endBin) {
      if (isUp) upArr[startBin] += vol;
      else downArr[startBin] += vol;
      totalArr[startBin] += vol;
    } else {
      const span = Math.max(1e-12, cHigh - cLow);
      for (let b = startBin; b <= endBin; b++) {
        const binLow = rangeLow + b * rowHeight;
        const binHigh = binLow + rowHeight;
        const overlap = Math.max(0, Math.min(cHigh, binHigh) - Math.max(cLow, binLow));
        const weight = overlap / span;
        const slice = vol * weight;
        if (isUp) upArr[b] += slice;
        else downArr[b] += slice;
        totalArr[b] += slice;
      }
    }

    if (trackDeveloping) {
      let curPocIdx = 0;
      let curMax = -1;
      for (let i = 0; i < numRows; i++) {
        if (totalArr[i] > curMax) {
          curMax = totalArr[i];
          curPocIdx = i;
        }
      }
      const pocMid = rangeLow + (curPocIdx + 0.5) * rowHeight;
      developingPoc.push({ time: c.time, price: pocMid });

      if (options.showDevelopingVA) {
        const { valIdx, vahIdx } = computeValueArea(totalArr, curPocIdx, options.valueAreaVolume);
        developingVah.push({ time: c.time, price: rangeLow + (vahIdx + 1) * rowHeight });
        developingVal.push({ time: c.time, price: rangeLow + valIdx * rowHeight });
      }
    }
  }

  let pocIndex = 0;
  let maxRowVolume = 0;
  let maxAbsDelta = 0;
  let totalVolume = 0;

  for (let i = 0; i < numRows; i++) {
    totalVolume += totalArr[i];
    if (totalArr[i] > maxRowVolume) {
      maxRowVolume = totalArr[i];
      pocIndex = i;
    }
    const absD = Math.abs(upArr[i] - downArr[i]);
    if (absD > maxAbsDelta) maxAbsDelta = absD;
  }

  const { valIdx, vahIdx } = computeValueArea(totalArr, pocIndex, options.valueAreaVolume);

  const rows: VolumeProfileRow[] = [];
  for (let i = 0; i < numRows; i++) {
    const priceLow = rangeLow + i * rowHeight;
    const priceHigh = priceLow + rowHeight;
    rows.push({
      index: i,
      priceLow,
      priceHigh,
      midPrice: (priceLow + priceHigh) / 2,
      upVolume: upArr[i],
      downVolume: downArr[i],
      totalVolume: totalArr[i],
      deltaVolume: upArr[i] - downArr[i],
      inValueArea: i >= valIdx && i <= vahIdx,
    });
  }

  return {
    rows,
    rangeLow,
    rangeHigh,
    pocIndex,
    pocPrice: rows[pocIndex]?.midPrice ?? (rangeLow + rangeHigh) / 2,
    vahIndex: vahIdx,
    vahPrice: rows[vahIdx]?.priceHigh ?? rangeHigh,
    valIndex: valIdx,
    valPrice: rows[valIdx]?.priceLow ?? rangeLow,
    maxRowVolume: maxRowVolume || 1,
    maxAbsDelta: maxAbsDelta || 1,
    totalVolume,
    candleCount: rangeCandles.length,
    developingPoc,
    developingVah,
    developingVal,
  };
}
