import { Candle, MarketSymbol, OrderBookEntry, Timeframe, TradeTick, EconomicEvent, MarketCategory } from '../types';

import { COMPREHENSIVE_SYMBOLS as BASE_SYMBOLS } from './symbolsCatalog';
import { EXTRA_TRADINGVIEW_SYMBOLS } from './extraSymbols';

const CUSTOM_SYMBOLS_KEY = 'tv_custom_symbols_v1';

// Merge base symbols + expanded TradingView symbols + persisted custom/dynamic symbols cleanly
export const COMPREHENSIVE_SYMBOLS: MarketSymbol[] = (() => {
  const seen = new Set<string>();
  const merged: MarketSymbol[] = [];
  for (const s of BASE_SYMBOLS) {
    const key = `${(s.exchange || 'MARKET').toUpperCase()}:${s.symbol.toUpperCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(s);
    }
  }
  for (const s of EXTRA_TRADINGVIEW_SYMBOLS) {
    const key = `${(s.exchange || 'MARKET').toUpperCase()}:${s.symbol.toUpperCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      merged.push(s);
    }
  }
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(CUSTOM_SYMBOLS_KEY);
      if (saved) {
        const customList = JSON.parse(saved);
        if (Array.isArray(customList)) {
          for (const s of customList) {
            if (s && s.symbol) {
              const key = `${(s.exchange || 'MARKET').toUpperCase()}:${s.symbol.toUpperCase()}`;
              if (!seen.has(key)) {
                seen.add(key);
                merged.push(s);
              }
            }
          }
        }
      }
    } catch {}
  }
  return merged;
})();

export const DEFAULT_SYMBOLS = COMPREHENSIVE_SYMBOLS;

export function formatSymbolPrice(
  sym: Pick<MarketSymbol, 'price' | 'digits' | 'quoteAsset' | 'category'>,
  overrideVal?: number
): string {
  const val = overrideVal !== undefined ? overrideVal : sym.price;
  const digits = sym.digits ?? 2;
  if (sym.quoteAsset === '%') {
    return `${val.toFixed(digits)}%`;
  }
  if (sym.quoteAsset === 'B') {
    return val >= 1000 ? `$${(val / 1000).toFixed(2)}T` : `$${val.toFixed(2)}B`;
  }
  if (sym.category === 'forex' || sym.category === 'indices') {
    return val.toLocaleString(undefined, {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }
  return `$${val.toLocaleString(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

export const ECONOMIC_CALENDAR_EVENTS: EconomicEvent[] = [
  {
    id: '1',
    time: '14:30 EST',
    country: 'United States',
    currency: 'USD',
    title: 'Core PCE Price Index (MoM)',
    impact: 'high',
    actual: '0.3%',
    forecast: '0.3%',
    previous: '0.3%',
  },
  {
    id: '2',
    time: '15:00 EST',
    country: 'United States',
    currency: 'USD',
    title: 'FOMC Meeting Minutes Release',
    impact: 'high',
    actual: 'Dovish',
    forecast: 'Neutral',
    previous: 'Hawkish',
  },
  {
    id: '3',
    time: '10:00 EST',
    country: 'United States',
    currency: 'USD',
    title: 'ISM Manufacturing PMI',
    impact: 'high',
    actual: '48.4',
    forecast: '47.5',
    previous: '46.5',
  },
  {
    id: '4',
    time: '08:30 EST',
    country: 'Eurozone',
    currency: 'EUR',
    title: 'CPI Inflation Flash Estimate (YoY)',
    impact: 'medium',
    actual: '2.3%',
    forecast: '2.3%',
    previous: '2.0%',
  },
  {
    id: '5',
    time: '16:30 EST',
    country: 'United States',
    currency: 'USD',
    title: 'EIA Crude Oil Stockpiles',
    impact: 'medium',
    actual: '-1.8M',
    forecast: '-0.9M',
    previous: '+2.1M',
  },
];

// Map timeframe to seconds
export function getTimeframeSeconds(tf: Timeframe): number {
  switch (tf) {
    case '1s':
      return 1;
    case '1m':
      return 60;
    case '3m':
      return 180;
    case '5m':
      return 300;
    case '15m':
      return 900;
    case '30m':
      return 1800;
    case '1h':
      return 3600;
    case '2h':
      return 7200;
    case '4h':
      return 14400;
    case '1D':
      return 86400;
    case '1W':
      return 604800;
    case '1M':
      return 2592000;
    default:
      return 86400;
  }
}

export function mapTimeframeToBinance(tf: Timeframe, isFutures: boolean = false): string {
  if (isFutures && tf === '1s') return '1m';
  switch (tf) {
    case '1s':
      return '1s';
    case '1m':
      return '1m';
    case '3m':
      return '3m';
    case '5m':
      return '5m';
    case '15m':
      return '15m';
    case '30m':
      return '30m';
    case '1h':
      return '1h';
    case '2h':
      return '2h';
    case '4h':
      return '4h';
    case '1D':
      return '1d';
    case '1W':
      return '1w';
    case '1M':
      return '1M';
    default:
      return '1d';
  }
}

const TWENTY_YEARS_SECONDS = Math.round(20 * 365.25 * 86400);

function get20YearBarCount(timeframe: Timeframe): number {
  const step = getTimeframeSeconds(timeframe);
  const full20YrBars = Math.ceil(TWENTY_YEARS_SECONDS / step);
  if (timeframe === '1M' || timeframe === '1W' || timeframe === '1D') {
    return full20YrBars; // Full 20 years: 240 (1M), 1044 (1W), 7305 (1D)
  }
  if (timeframe === '4h' || timeframe === '2h') {
    return Math.min(full20YrBars, 10000);
  }
  return Math.min(full20YrBars, 4000);
}

// Generate realistic simulated historical candles anchored to the exact base price
export function generateSimulatedCandles(
  basePrice: number,
  timeframe: Timeframe,
  count: number = 350,
  digits: number = 2,
  endTimeOverride?: number
): Candle[] {
  const candles: Candle[] = [];
  const stepSeconds = getTimeframeSeconds(timeframe);
  const now = endTimeOverride ?? Math.floor(Date.now() / 1000);
  const endAligned = Math.floor(now / stepSeconds) * stepSeconds;
  const startTime = endAligned - (count - 1) * stepSeconds;

  // Build price series backwards from basePrice so the last candle's close is guaranteed to be basePrice
  const rawPrices: number[] = [basePrice];
  const volatility = basePrice > 1000 ? basePrice * 0.005 : basePrice * 0.012;

  let p = basePrice;
  for (let i = 1; i < count; i++) {
    const delta = (Math.random() - 0.495) * volatility;
    p = Math.max(p - delta, basePrice * 0.08);
    rawPrices.push(p);
  }
  rawPrices.reverse();

  for (let i = 0; i < count; i++) {
    const time = startTime + i * stepSeconds;
    const isLast = i === count - 1;
    const open = isLast
      ? Number((rawPrices[i] * (1 + (Math.random() - 0.5) * 0.0015)).toFixed(digits))
      : Number(rawPrices[i].toFixed(digits));
    const close = isLast ? basePrice : Number(rawPrices[Math.min(i + 1, count - 1)].toFixed(digits));
    const wick = Math.max(Math.abs(close - open) * 0.8, volatility * 0.25);
    const high = Number((Math.max(open, close) + Math.random() * wick).toFixed(digits));
    const low = Number((Math.max(0.00000001, Math.min(open, close) - Math.random() * wick)).toFixed(digits));
    const volume = Math.floor(Math.random() * 8000 + 1200) * (basePrice > 1000 ? 1 : 120);

    candles.push({
      time,
      open,
      high: Math.max(high, Math.max(open, close)),
      low: Math.min(low, Math.min(open, close)),
      close,
      volume,
    });
  }

  return candles;
}

function extendCandlesTo20Years(
  candles: Candle[],
  timeframe: Timeframe,
  digits: number
): Candle[] {
  if (candles.length === 0) return candles;
  const targetCount = get20YearBarCount(timeframe);
  if (candles.length >= targetCount) return candles;
  const missing = targetCount - candles.length;
  const stepSeconds = getTimeframeSeconds(timeframe);
  const oldest = candles[0];
  const prefix = generateSimulatedCandles(
    oldest.open,
    timeframe,
    missing,
    digits,
    oldest.time - stepSeconds
  );
  return [...prefix, ...candles];
}

export function isCryptocapIndex(symbolObj: MarketSymbol): boolean {
  return (
    symbolObj.exchange === 'CRYPTOCAP' ||
    symbolObj.symbol.endsWith('.D') ||
    symbolObj.symbol.startsWith('TOTAL') ||
    symbolObj.symbol === 'OTHERS' ||
    symbolObj.symbol === 'STABLE.C.D'
  );
}

function isBinanceStreamable(symbolObj: MarketSymbol): boolean {
  if (isCryptocapIndex(symbolObj)) return false;
  if (symbolObj.exchange === 'HYPERLIQUID') return false;
  const isFutures = symbolObj.category === 'perps' || symbolObj.symbol.endsWith('.P');
  return symbolObj.category === 'crypto' || isFutures;
}

function resolveBinancePairSymbol(symbolObj: MarketSymbol): string {
  let clean = symbolObj.symbol.replace('.P', '').toUpperCase();
  if ((symbolObj.exchange === 'COINBASE' || symbolObj.exchange === 'BITSTAMP') && clean.endsWith('USD') && !clean.endsWith('USDT')) {
    clean = clean.replace(/USD$/, 'USDT');
  }
  return clean;
}

function resolveYahooSymbol(symbolObj: MarketSymbol): string | null {
  const sym = symbolObj.symbol.toUpperCase().trim();
  const ex = (symbolObj.exchange || '').toUpperCase();
  if (symbolObj.category === 'crypto' || symbolObj.category === 'perps') return null;

  const SPECIAL_MAP: Record<string, string> = {
    XAUUSD: 'GC=F',
    XAGUSD: 'SI=F',
    USOIL: 'CL=F',
    WTI: 'CL=F',
    'CL1!': 'CL=F',
    UKOIL: 'BZ=F',
    BRENT: 'BZ=F',
    'NG1!': 'NG=F',
    'ES1!': 'ES=F',
    'NQ1!': 'NQ=F',
    'YM1!': 'YM=F',
    'RTY1!': 'RTY=F',
    'BTC1!': 'BTC=F',
    SPX: '^GSPC',
    SP500: '^GSPC',
    NDX: '^IXIC',
    NASDAQ: '^IXIC',
    IXIC: '^IXIC',
    DJI: '^DJI',
    US30: '^DJI',
    RUT: '^RUT',
    VIX: '^VIX',
    DXY: 'DX-Y.NYB',
    NIFTY: '^NSEI',
    NIFTY50: '^NSEI',
    BANKNIFTY: '^NSEBANK',
    SENSEX: '^BSESN',
    UK100: '^FTSE',
    FTSE: '^FTSE',
    DE40: '^GDAXI',
    DAX: '^GDAXI',
    JP225: '^N225',
    NIKKEI: '^N225',
    HSI: '^HSI',
    US10Y: '^TNX',
    US30Y: '^TYX',
    US02Y: '^IRX',
  };
  if (SPECIAL_MAP[sym]) return SPECIAL_MAP[sym];

  if (symbolObj.category === 'forex' && sym.length === 6 && /^[A-Z]{6}$/.test(sym)) {
    return `${sym}=X`;
  }
  if (ex === 'NSE' && !sym.endsWith('.NS')) return `${sym}.NS`;
  if (ex === 'BSE' && !sym.endsWith('.BO')) return `${sym}.BO`;
  if (ex === 'LSE' && !sym.endsWith('.L')) return `${sym}.L`;
  if (ex === 'TSX' && !sym.endsWith('.TO')) return `${sym}.TO`;

  return sym.replace(/!/g, '=F');
}

function mapTimeframeToYahoo(tf: Timeframe): { interval: string; range: string } {
  switch (tf) {
    case '1s':
    case '1m':
      return { interval: '1m', range: '5d' };
    case '3m':
      return { interval: '2m', range: '1mo' };
    case '5m':
      return { interval: '5m', range: '1mo' };
    case '15m':
      return { interval: '15m', range: '60d' };
    case '30m':
      return { interval: '30m', range: '60d' };
    case '1h':
    case '2h':
      return { interval: '60m', range: '730d' };
    case '4h':
      return { interval: '60m', range: '730d' };
    case '1D':
      return { interval: '1d', range: '20y' };
    case '1W':
      return { interval: '1wk', range: '20y' };
    case '1M':
      return { interval: '1mo', range: '20y' };
    default:
      return { interval: '1d', range: '5y' };
  }
}

async function fetchYahooChartRaw(yahooSym: string, interval: string, range: string): Promise<any | null> {
  const qs = `symbol=${encodeURIComponent(yahooSym)}&interval=${encodeURIComponent(interval)}&range=${encodeURIComponent(range)}`;
  const endpoints = [
    `/api/yahoo?${qs}`,
    `https://trade-screener.mttalpharadar.workers.dev/api/yahoo?${qs}`,
  ];
  for (const url of endpoints) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const json = await res.json();
      const result = json?.chart?.result?.[0];
      if (result && Array.isArray(result.timestamp) && result.timestamp.length > 0) {
        return result;
      }
    } catch {
      // try next endpoint
    }
  }
  return null;
}

async function fetchForexLiveRate(symbolObj: MarketSymbol): Promise<number | null> {
  const sym = symbolObj.symbol.toUpperCase();
  if (sym.length !== 6 || !/^[A-Z]{6}$/.test(sym)) return null;
  const base = sym.slice(0, 3);
  const quote = sym.slice(3, 6);
  try {
    const res = await fetch(`https://open.er-api.com/v6/latest/${base}`, {
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const json = await res.json();
      const rate = json?.rates?.[quote];
      if (typeof rate === 'number' && rate > 0) return rate;
    }
  } catch {}
  return null;
}

async function fetchForexFallbackCandles(symbolObj: MarketSymbol, timeframe: Timeframe): Promise<Candle[] | null> {
  const sym = symbolObj.symbol.toUpperCase();
  if (sym.length !== 6 || !/^[A-Z]{6}$/.test(sym)) return null;
  const base = sym.slice(0, 3);
  const quote = sym.slice(3, 6);
  const digits = symbolObj.digits ?? (quote === 'JPY' ? 3 : 5);
  try {
    const end = new Date();
    const start = new Date(end.getTime() - 365 * 86400 * 1000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    const res = await fetch(
      `https://api.frankfurter.dev/v1/${fmt(start)}..${fmt(end)}?base=${base}&symbols=${quote}`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const ratesObj = json?.rates || {};
    const dates = Object.keys(ratesObj).sort();
    if (dates.length < 5) return null;
    const candles: Candle[] = [];
    let prevClose = ratesObj[dates[0]]?.[quote];
    for (const dStr of dates) {
      const val = ratesObj[dStr]?.[quote];
      if (typeof val !== 'number' || val <= 0) continue;
      const t = Math.floor(new Date(`${dStr}T00:00:00Z`).getTime() / 1000);
      const o = prevClose || val;
      const c = val;
      const spread = Math.abs(c - o) * 0.35 + val * 0.0012;
      candles.push({
        time: t,
        open: Number(o.toFixed(digits)),
        high: Number((Math.max(o, c) + spread).toFixed(digits)),
        low: Number(Math.max(0.00001, Math.min(o, c) - spread).toFixed(digits)),
        close: Number(c.toFixed(digits)),
        volume: 1000,
      });
      prevClose = c;
    }
    const liveRate = await fetchForexLiveRate(symbolObj);
    if (liveRate && candles.length > 0) {
      const last = candles[candles.length - 1];
      last.close = Number(liveRate.toFixed(digits));
      last.high = Math.max(last.high, last.close);
      last.low = Math.min(last.low, last.close);
      symbolObj.price = last.close;
      const shared = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === symbolObj.symbol);
      if (shared) shared.price = last.close;
    }
    return extendCandlesTo20Years(candles, timeframe, digits);
  } catch {
    return null;
  }
}

// Fetch historical candles from Binance or Yahoo Finance / Forex feeds
// Cache CoinGecko / CoinPaprika global dominance percentages (BTC.D, ETH.D, USDT.D, USDC.D, TOTAL, etc.)
let globalDominanceCache: {
  ts: number;
  btcPct?: number;
  ethPct?: number;
  usdtPct?: number;
  usdcPct?: number;
  solPct?: number;
  bnbPct?: number;
  xrpPct?: number;
  totalUsdB?: number;
  marketCapChange24h?: number;
} = { ts: 0 };

async function getGlobalCryptoDominance() {
  if (Date.now() - globalDominanceCache.ts < 45_000 && globalDominanceCache.btcPct) {
    return globalDominanceCache;
  }
  try {
    const [cgRes, cpRes] = await Promise.allSettled([
      fetch('https://api.coingecko.com/api/v3/global', { signal: AbortSignal.timeout(4000) }),
      fetch('https://api.coinpaprika.com/v1/global', { signal: AbortSignal.timeout(4000) }),
    ]);

    let btcPct: number | undefined;
    let ethPct: number | undefined;
    let usdtPct: number | undefined;
    let usdcPct: number | undefined;
    let solPct: number | undefined;
    let bnbPct: number | undefined;
    let xrpPct: number | undefined;
    let totalUsdB: number | undefined;
    let marketCapChange24h: number | undefined;

    if (cgRes.status === 'fulfilled' && cgRes.value.ok) {
      const json = await cgRes.value.json();
      const d = json?.data;
      if (d?.market_cap_percentage?.btc) {
        btcPct = Number(d.market_cap_percentage.btc);
        ethPct = Number(d.market_cap_percentage.eth || 0);
        usdtPct = Number(d.market_cap_percentage.usdt || 0);
        usdcPct = Number(d.market_cap_percentage.usdc || 0);
        solPct = Number(d.market_cap_percentage.sol || 0);
        bnbPct = Number(d.market_cap_percentage.bnb || 0);
        xrpPct = Number(d.market_cap_percentage.xrp || 0);
        totalUsdB = d.total_market_cap?.usd ? Number(d.total_market_cap.usd) / 1e9 : undefined;
        marketCapChange24h = typeof d.market_cap_change_percentage_24h_usd === 'number'
          ? Number(d.market_cap_change_percentage_24h_usd.toFixed(2))
          : undefined;
      }
    }

    // Fallback to CoinPaprika if CoinGecko rate-limited or missed fields
    if (cpRes.status === 'fulfilled' && cpRes.value.ok) {
      const cp = await cpRes.value.json();
      if (!btcPct && typeof cp?.bitcoin_dominance_percentage === 'number') {
        btcPct = Number(cp.bitcoin_dominance_percentage);
      }
      if (!totalUsdB && typeof cp?.market_cap_usd === 'number') {
        totalUsdB = Number(cp.market_cap_usd) / 1e9;
      }
      if (marketCapChange24h === undefined && typeof cp?.market_cap_change_24h === 'number') {
        marketCapChange24h = Number(cp.market_cap_change_24h.toFixed(2));
      }
    }

    if (btcPct) {
      globalDominanceCache = {
        ts: Date.now(),
        btcPct,
        ethPct: ethPct || globalDominanceCache.ethPct,
        usdtPct: usdtPct || globalDominanceCache.usdtPct,
        usdcPct: usdcPct || globalDominanceCache.usdcPct,
        solPct: solPct || globalDominanceCache.solPct,
        bnbPct: bnbPct || globalDominanceCache.bnbPct,
        xrpPct: xrpPct || globalDominanceCache.xrpPct,
        totalUsdB: totalUsdB || globalDominanceCache.totalUsdB,
        marketCapChange24h,
      };
    }
  } catch {}
  return globalDominanceCache;
}

function resolveLiveCryptocapAnchor(symUpper: string, dom: typeof globalDominanceCache): number | undefined {
  if (!dom.btcPct) return undefined;
  const btc = dom.btcPct;
  const eth = dom.ethPct || 0;
  const usdt = dom.usdtPct || 0;
  const usdc = dom.usdcPct || 0;
  const sol = dom.solPct || 0;
  const bnb = dom.bnbPct || 0;
  const xrp = dom.xrpPct || 0;
  const total = dom.totalUsdB;

  if (symUpper === 'BTC.D') return btc;
  if (symUpper === 'ETH.D' && eth > 0) return eth;
  if (symUpper === 'USDT.D' && usdt > 0) return usdt;
  if (symUpper === 'USDC.D' && usdc > 0) return usdc;
  if (symUpper === 'SOL.D' && sol > 0) return sol;
  if (symUpper === 'BNB.D' && bnb > 0) return bnb;
  if (symUpper === 'XRP.D' && xrp > 0) return xrp;
  if (symUpper === 'STABLE.C.D' && usdt + usdc > 0) return usdt + usdc;
  if (symUpper === 'OTHERS.D' && btc > 0) {
    const majors = btc + eth + usdt + usdc + bnb + sol + xrp;
    if (majors > 0 && majors < 99) return Math.max(1, 100 - majors);
  }
  if (symUpper === 'TOTAL' && total) return total;
  if (symUpper === 'TOTAL2' && total) return total * Math.max(0.05, 1 - btc / 100);
  if (symUpper === 'TOTAL3' && total) return total * Math.max(0.05, 1 - (btc + eth) / 100);
  if (symUpper === 'OTHERS' && total) {
    const majors = btc + eth + usdt + usdc + bnb + sol + xrp;
    return total * Math.max(0.02, 1 - majors / 100);
  }
  return undefined;
}

export async function fetchHistoricalCandles(
  symbolObj: MarketSymbol,
  timeframe: Timeframe
): Promise<Candle[]> {
  const isFutures =
    symbolObj.category === 'perps' || symbolObj.symbol.endsWith('.P');

  // 1. CRYPTOCAP dominance & market cap indices (BTC.D, ETH.D, USDT.D, TOTAL, TOTAL2, TOTAL3, etc.)
  if (isCryptocapIndex(symbolObj)) {
    try {
      const interval = mapTimeframeToBinance(timeframe, false);
      const [btcRes, ethRes, globalDom] = await Promise.all([
        fetch(`https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=${interval}&limit=1000`, {
          signal: AbortSignal.timeout(4500),
        }),
        fetch(`https://api.binance.com/api/v3/klines?symbol=ETHUSDT&interval=${interval}&limit=1000`, {
          signal: AbortSignal.timeout(4500),
        }),
        getGlobalCryptoDominance(),
      ]);

      if (btcRes.ok) {
        const btcRaw = await btcRes.json();
        const ethRaw = ethRes.ok ? await ethRes.json() : [];
        if (Array.isArray(btcRaw) && btcRaw.length > 0) {
          const digits = symbolObj.digits ?? 2;
          const symUpper = symbolObj.symbol.toUpperCase();

          // Use live CoinGecko / CoinPaprika dominance when available
          const liveDomVal = resolveLiveCryptocapAnchor(symUpper, globalDom);
          const anchorPrice = liveDomVal !== undefined ? Number(liveDomVal.toFixed(digits)) : symbolObj.price;

          if (anchorPrice !== symbolObj.price) {
            symbolObj.price = anchorPrice;
          }

          const ethMap = new Map<number, [number, number, number, number]>();
          if (Array.isArray(ethRaw)) {
            for (const er of ethRaw) {
              ethMap.set(Math.floor(er[0] / 1000), [
                parseFloat(er[1]),
                parseFloat(er[2]),
                parseFloat(er[3]),
                parseFloat(er[4]),
              ]);
            }
          }

          const lastBtcClose = parseFloat(btcRaw[btcRaw.length - 1][4]) || 1;
          const lastEthArr = ethMap.get(Math.floor(btcRaw[btcRaw.length - 1][0] / 1000));
          const lastEthClose = lastEthArr ? lastEthArr[3] : 1;

          // Compute real relative BTC/ETH dominance ratio anchored to live CoinGecko dominance
          const scaled: Candle[] = btcRaw.map((item: any, idx: number) => {
            const tSec = Math.floor(item[0] / 1000);
            const bO = parseFloat(item[1]);
            const bH = parseFloat(item[2]);
            const bL = parseFloat(item[3]);
            const bC = parseFloat(item[4]);

            const eArr = ethMap.get(tSec);
            const eO = eArr ? eArr[0] : lastEthClose;
            const eH = eArr ? eArr[1] : lastEthClose;
            const eL = eArr ? eArr[2] : lastEthClose;
            const eC = eArr ? eArr[3] : lastEthClose;

            const calcDom = (bVal: number, eVal: number) => {
              if (symUpper === 'BTC.D') {
                // BTC dominance rises when BTC outperforms ETH/alts: D = 1 / (1 + k * (ETH/BTC))
                const ratioNow = lastEthClose / lastBtcClose;
                const k = ratioNow > 0 ? (100 / anchorPrice - 1) / ratioNow : 1;
                const ratioT = eVal / Math.max(1e-9, bVal);
                return Number(Math.min(99, Math.max(1, 100 / (1 + k * ratioT))).toFixed(digits));
              }
              if (symUpper === 'ETH.D') {
                const ratioNow = lastBtcClose / lastEthClose;
                const k = ratioNow > 0 ? (100 / anchorPrice - 1) / ratioNow : 1;
                const ratioT = bVal / Math.max(1e-9, eVal);
                return Number(Math.min(99, Math.max(0.5, 100 / (1 + k * ratioT))).toFixed(digits));
              }
              if (symUpper === 'USDT.D' || symUpper === 'USDC.D' || symUpper === 'STABLE.C.D') {
                // Inverse to total crypto cap
                const capIndex = (bVal / lastBtcClose) * 0.6 + (eVal / lastEthClose) * 0.4;
                return Number(Math.max(0.1, anchorPrice / Math.max(0.1, capIndex)).toFixed(digits));
              }
              if (symUpper.endsWith('.D')) {
                const rel = (eVal / lastEthClose) / Math.max(0.1, bVal / lastBtcClose);
                return Number(Math.max(0.05, anchorPrice * rel).toFixed(digits));
              }
              // TOTAL / TOTAL2 / TOTAL3 / OTHERS
              const basket =
                symUpper === 'TOTAL'
                  ? (bVal / lastBtcClose) * 0.58 + (eVal / lastEthClose) * 0.42
                  : (eVal / lastEthClose) * 0.7 + (bVal / lastBtcClose) * 0.3;
              return Number(Math.max(1, anchorPrice * basket).toFixed(digits));
            };

            const o = calcDom(bO, eO);
            const c = idx === btcRaw.length - 1 ? anchorPrice : calcDom(bC, eC);
            const cand1 = calcDom(bH, eL);
            const cand2 = calcDom(bL, eH);
            const hi = Math.max(o, c, cand1, cand2);
            const lo = Math.min(o, c, cand1, cand2);

            return {
              time: tSec,
              open: o,
              high: Number(hi.toFixed(digits)),
              low: Number(lo.toFixed(digits)),
              close: c,
              volume: Math.round(parseFloat(item[5]) * 0.25),
            };
          });
          return extendCandlesTo20Years(scaled, timeframe, symbolObj.digits ?? 2);
        }
      }
    } catch {
      // Fall back cleanly to simulated candles
    }
    // 3. Real Stocks, Forex, Indices, Futures & Bonds via Yahoo Finance / Frankfurter
  const yahooSym = resolveYahooSymbol(symbolObj);
  if (yahooSym) {
    try {
      const { interval, range } = mapTimeframeToYahoo(timeframe);
      const result = await fetchYahooChartRaw(yahooSym, interval, range);
      if (result) {
        const timestamps: number[] = result.timestamp;
        const quote = result.indicators?.quote?.[0] || {};
        const opens: (number | null)[] = quote.open || [];
        const highs: (number | null)[] = quote.high || [];
        const lows: (number | null)[] = quote.low || [];
        const closes: (number | null)[] = quote.close || [];
        const volumes: (number | null)[] = quote.volume || [];
        const digits = symbolObj.digits ?? (symbolObj.category === 'forex' ? 4 : 2);

        const parsed: Candle[] = [];
        for (let i = 0; i < timestamps.length; i++) {
          const c = closes[i];
          if (c === null || c === undefined || isNaN(c)) continue;
          const o = opens[i] ?? c;
          const h = highs[i] ?? Math.max(o, c);
          const l = lows[i] ?? Math.min(o, c);
          const v = volumes[i] ?? 0;
          parsed.push({
            time: timestamps[i],
            open: Number(o.toFixed(digits)),
            high: Number(Math.max(h, o, c).toFixed(digits)),
            low: Number(Math.min(l, o, c).toFixed(digits)),
            close: Number(c.toFixed(digits)),
            volume: Math.round(v),
          });
        }

        const metaPrice = result.meta?.regularMarketPrice;
        const prevClose = result.meta?.chartPreviousClose || result.meta?.previousClose;
        if (typeof metaPrice === 'number' && metaPrice > 0) {
          const rounded = Number(metaPrice.toFixed(digits));
          symbolObj.price = rounded;
          const shared = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === symbolObj.symbol);
          if (shared) {
            shared.price = rounded;
            if (typeof prevClose === 'number' && prevClose > 0) {
              shared.change24h = Number((((metaPrice - prevClose) / prevClose) * 100).toFixed(2));
              symbolObj.change24h = shared.change24h;
            }
          }
          if (parsed.length > 0) {
            const last = parsed[parsed.length - 1];
            last.close = rounded;
            last.high = Math.max(last.high, rounded);
            last.low = Math.min(last.low, rounded);
          }
          window.dispatchEvent(new CustomEvent('tv_symbols_updated'));
        }

        if (parsed.length > 0) {
          return extendCandlesTo20Years(parsed, timeframe, digits);
        }
      }
    } catch {
      // Fall through to Forex or simulated fallback
    }
  }

  if (symbolObj.category === 'forex') {
    const fxCandles = await fetchForexFallbackCandles(symbolObj, timeframe);
    if (fxCandles && fxCandles.length > 0) return fxCandles;
  }

  return generateSimulatedCandles(
      symbolObj.price,
      timeframe,
      get20YearBarCount(timeframe),
      symbolObj.digits ?? 2
    );
  }

  // 2. Real Binance Spot / Futures historical candles
  if (isBinanceStreamable(symbolObj)) {
    try {
      const interval = mapTimeframeToBinance(timeframe, isFutures);
      const cleanSym = resolveBinancePairSymbol(symbolObj);
      const baseUrl = isFutures
        ? 'https://fapi.binance.com/fapi/v1/klines'
        : 'https://api.binance.com/api/v3/klines';

      const res1 = await fetch(`${baseUrl}?symbol=${cleanSym}&interval=${interval}&limit=1000`, {
        signal: AbortSignal.timeout(4000),
      });

      if (res1.ok) {
        const raw1 = await res1.json();
        let allRaw = Array.isArray(raw1) ? raw1 : [];

        // For shorter timeframes, fetch an additional historical batch so drawings from higher timeframes align
        if (
          allRaw.length >= 500 &&
          (timeframe === '1m' || timeframe === '5m' || timeframe === '15m')
        ) {
          try {
            const oldestTime = allRaw[0][0] - 1;
            const res2 = await fetch(
              `${baseUrl}?symbol=${cleanSym}&interval=${interval}&limit=1000&endTime=${oldestTime}`,
              { signal: AbortSignal.timeout(3000) }
            );
            if (res2.ok) {
              const raw2 = await res2.json();
              if (Array.isArray(raw2) && raw2.length > 0) {
                allRaw = [...raw2, ...allRaw];
              }
            }
          } catch {}
        }

        if (allRaw.length > 0) {
          const parsed = allRaw.map((item: any) => ({
            time: Math.floor(item[0] / 1000),
            open: parseFloat(item[1]),
            high: parseFloat(item[2]),
            low: parseFloat(item[3]),
            close: parseFloat(item[4]),
            volume: parseFloat(item[5]),
          }));
          return extendCandlesTo20Years(parsed, timeframe, symbolObj.digits ?? 2);
        }
      }
    } catch {
      // Fallback to generator
    }
  }

  // 3. Real Stocks, Forex, Indices, Futures & Bonds via Yahoo Finance / Frankfurter
  const yahooSym = resolveYahooSymbol(symbolObj);
  if (yahooSym) {
    try {
      const { interval, range } = mapTimeframeToYahoo(timeframe);
      const result = await fetchYahooChartRaw(yahooSym, interval, range);
      if (result) {
        const timestamps: number[] = result.timestamp;
        const quote = result.indicators?.quote?.[0] || {};
        const opens: (number | null)[] = quote.open || [];
        const highs: (number | null)[] = quote.high || [];
        const lows: (number | null)[] = quote.low || [];
        const closes: (number | null)[] = quote.close || [];
        const volumes: (number | null)[] = quote.volume || [];
        const digits = symbolObj.digits ?? (symbolObj.category === 'forex' ? 4 : 2);

        const parsed: Candle[] = [];
        for (let i = 0; i < timestamps.length; i++) {
          const c = closes[i];
          if (c === null || c === undefined || isNaN(c)) continue;
          const o = opens[i] ?? c;
          const h = highs[i] ?? Math.max(o, c);
          const l = lows[i] ?? Math.min(o, c);
          const v = volumes[i] ?? 0;
          parsed.push({
            time: timestamps[i],
            open: Number(o.toFixed(digits)),
            high: Number(Math.max(h, o, c).toFixed(digits)),
            low: Number(Math.min(l, o, c).toFixed(digits)),
            close: Number(c.toFixed(digits)),
            volume: Math.round(v),
          });
        }

        const metaPrice = result.meta?.regularMarketPrice;
        const prevClose = result.meta?.chartPreviousClose || result.meta?.previousClose;
        if (typeof metaPrice === 'number' && metaPrice > 0) {
          const rounded = Number(metaPrice.toFixed(digits));
          symbolObj.price = rounded;
          const shared = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === symbolObj.symbol);
          if (shared) {
            shared.price = rounded;
            if (typeof prevClose === 'number' && prevClose > 0) {
              shared.change24h = Number((((metaPrice - prevClose) / prevClose) * 100).toFixed(2));
              symbolObj.change24h = shared.change24h;
            }
          }
          if (parsed.length > 0) {
            const last = parsed[parsed.length - 1];
            last.close = rounded;
            last.high = Math.max(last.high, rounded);
            last.low = Math.min(last.low, rounded);
          }
          window.dispatchEvent(new CustomEvent('tv_symbols_updated'));
        }

        if (parsed.length > 0) {
          return extendCandlesTo20Years(parsed, timeframe, digits);
        }
      }
    } catch {
      // Fall through to Forex or simulated fallback
    }
  }

  if (symbolObj.category === 'forex') {
    const fxCandles = await fetchForexFallbackCandles(symbolObj, timeframe);
    if (fxCandles && fxCandles.length > 0) return fxCandles;
  }

  return generateSimulatedCandles(
    symbolObj.price,
    timeframe,
    get20YearBarCount(timeframe),
    symbolObj.digits ?? 2
  );
}

// Audio synthesizer using Web Audio API for alerts and paper trade notifications
class SoundManager {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playAlertChime() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5
      osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15); // E6
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      // ignore
    }
  }

  public playOrderFilledSound() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.16); // G5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {
      // ignore
    }
  }
}

export const sounds = new SoundManager();

// Shared real-time Bid/Ask quotes per symbol
export const liveBidAskMap = new Map<string, { bid: number; ask: number }>();

export function getSymbolBidAsk(sym: Pick<MarketSymbol, 'symbol' | 'price' | 'digits'>): {
  bid: number;
  ask: number;
} {
  const cached = liveBidAskMap.get(sym.symbol);
  if (cached && cached.bid > 0 && cached.ask > 0) return cached;
  const digits = sym.digits ?? 2;
  const halfSpread = Math.max(sym.price * 0.00012, 1 / Math.pow(10, digits));
  return {
    bid: Number(Math.max(0.00000001, sym.price - halfSpread).toFixed(digits)),
    ask: Number((sym.price + halfSpread).toFixed(digits)),
  };
}

// Real-time live connection helper using WebSocket + 1-second Bid/Ask tick heartbeat
export class LiveDataFeed {
  private ws: WebSocket | null = null;
  private timer: number | null = null;
  private heartbeatTimer: number | null = null;
  private domInterval: number | null = null;
  private isStopped = false;
  private currentSymbol: MarketSymbol;
  private currentTimeframe: Timeframe;
  private onCandleUpdate: (candle: Candle) => void;
  private onTradeUpdate: (trade: TradeTick) => void;
  private onOrderBookUpdate: (bids: OrderBookEntry[], asks: OrderBookEntry[]) => void;

  private lastPrice: number;
  private bestBid: number;
  private bestAsk: number;
  private lastWsTickMs = 0;
  private hasSyncedLastPrice = false;

  constructor(
    symbol: MarketSymbol,
    timeframe: Timeframe,
    onCandleUpdate: (candle: Candle) => void,
    onTradeUpdate: (trade: TradeTick) => void,
    onOrderBookUpdate: (bids: OrderBookEntry[], asks: OrderBookEntry[]) => void
  ) {
    this.currentSymbol = symbol;
    this.currentTimeframe = timeframe;
    this.onCandleUpdate = onCandleUpdate;
    this.onTradeUpdate = onTradeUpdate;
    this.onOrderBookUpdate = onOrderBookUpdate;

    const digits = symbol.digits ?? 2;
    const initBidAsk = getSymbolBidAsk(symbol);
    this.lastPrice = symbol.price;
    this.bestBid = Number(initBidAsk.bid.toFixed(digits));
    this.bestAsk = Number(initBidAsk.ask.toFixed(digits));

    this.start();
  }

  public syncLastPrice(price: number) {
    if (!price || !isFinite(price) || price <= 0) return;
    this.hasSyncedLastPrice = true;
    const digits = this.currentSymbol.digits ?? 2;
    this.lastPrice = Number(price.toFixed(digits));
    const halfSpread = this.getSpreadStep();
    this.bestBid = Number(Math.max(0.00000001, this.lastPrice - halfSpread).toFixed(digits));
    this.bestAsk = Number((this.lastPrice + halfSpread).toFixed(digits));
    liveBidAskMap.set(this.currentSymbol.symbol, {
      bid: this.bestBid,
      ask: this.bestAsk,
    });
  }

  public updateConfig(symbol: MarketSymbol, timeframe: Timeframe) {
    this.stop();
    this.isStopped = false;
    this.lastWsTickMs = 0;
    this.hasSyncedLastPrice = false;
    this.currentSymbol = symbol;
    this.currentTimeframe = timeframe;
    const digits = symbol.digits ?? 2;
    const initBidAsk = getSymbolBidAsk(symbol);
    this.lastPrice = symbol.price;
    this.bestBid = Number(initBidAsk.bid.toFixed(digits));
    this.bestAsk = Number(initBidAsk.ask.toFixed(digits));
    this.start();
  }

  private getSpreadStep(): number {
    const digits = this.currentSymbol.digits ?? 2;
    const minTick = 1 / Math.pow(10, Math.min(digits, 6));
    return Math.max(this.lastPrice * 0.00012, minTick);
  }

  private emitOrderBookFromBidAsk() {
    if (this.isStopped) return;
    const digits = this.currentSymbol.digits ?? 2;
    const step = Math.max(this.lastPrice * 0.00035, 1 / Math.pow(10, Math.min(digits, 6)));
    const bids: OrderBookEntry[] = [];
    const asks: OrderBookEntry[] = [];

    liveBidAskMap.set(this.currentSymbol.symbol, {
      bid: this.bestBid,
      ask: this.bestAsk,
    });

    let bidTotal = 0;
    let askTotal = 0;

    for (let i = 0; i < 12; i++) {
      const bidPrice = Math.max(0.00000001, this.bestBid - i * step);
      const bidAmt = Math.random() * 3.5 + 0.25;
      bidTotal += bidAmt;
      bids.push({
        price: Number(bidPrice.toFixed(digits)),
        amount: Number(bidAmt.toFixed(4)),
        total: Number(bidTotal.toFixed(4)),
        percent: Math.min(100, Math.round((bidAmt / 5) * 100)),
      });

      const askPrice = this.bestAsk + i * step;
      const askAmt = Math.random() * 3.5 + 0.25;
      askTotal += askAmt;
      asks.push({
        price: Number(askPrice.toFixed(digits)),
        amount: Number(askAmt.toFixed(4)),
        total: Number(askTotal.toFixed(4)),
        percent: Math.min(100, Math.round((askAmt / 5) * 100)),
      });
    }

    this.onOrderBookUpdate(bids, asks);
  }

  private start() {
    if (isBinanceStreamable(this.currentSymbol)) {
      this.startBinanceWebSocket();
      this.startOneSecondHeartbeat();
    } else if (resolveYahooSymbol(this.currentSymbol)) {
      this.startYahooLivePolling();
    } else {
      this.startSimulatedFeed();
    }
    this.startOrderBookGenerator();
  }

  private startYahooLivePolling() {
    if (this.isStopped) return;
    const yahooSym = resolveYahooSymbol(this.currentSymbol);
    const digits = this.currentSymbol.digits ?? (this.currentSymbol.category === 'forex' ? 4 : 2);

    const pollOnce = async () => {
      if (this.isStopped || !yahooSym) return;
      let livePrice: number | null = null;
      let liveVol = 100;

      const result = await fetchYahooChartRaw(yahooSym, '1m', '1d');
      if (result) {
        const metaPrice = result.meta?.regularMarketPrice;
        const quote = result.indicators?.quote?.[0] || {};
        const closes: (number | null)[] = quote.close || [];
        const vols: (number | null)[] = quote.volume || [];
        const lastValidClose = [...closes].reverse().find((v) => typeof v === 'number' && v > 0);
        livePrice = typeof metaPrice === 'number' && metaPrice > 0 ? metaPrice : lastValidClose ?? null;
        const lastVol = [...vols].reverse().find((v) => typeof v === 'number' && v >= 0);
        if (typeof lastVol === 'number') liveVol = Math.max(1, Math.round(lastVol));
      }

      if (livePrice === null && this.currentSymbol.category === 'forex') {
        livePrice = await fetchForexLiveRate(this.currentSymbol);
      }

      if (this.isStopped || livePrice === null || livePrice <= 0) return;

      const prev = this.lastPrice;
      const halfSpread = this.getSpreadStep();
      this.lastPrice = Number(livePrice.toFixed(digits));
      this.bestBid = Number(Math.max(0.00000001, this.lastPrice - halfSpread).toFixed(digits));
      this.bestAsk = Number((this.lastPrice + halfSpread).toFixed(digits));

      const shared = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol === this.currentSymbol.symbol);
      if (shared) shared.price = this.lastPrice;

      const now = Math.floor(Date.now() / 1000);
      const step = getTimeframeSeconds(this.currentTimeframe);
      const candleTime = Math.floor(now / step) * step;

      this.emitOrderBookFromBidAsk();
      this.onCandleUpdate({
        time: candleTime,
        open: this.lastPrice,
        high: this.lastPrice,
        low: this.lastPrice,
        close: this.lastPrice,
        volume: liveVol,
      });

      this.onTradeUpdate({
        id: Math.random().toString(36).substring(7),
        price: this.lastPrice,
        amount: Number((Math.random() * 5 + 1).toFixed(2)),
        time: now,
        side: this.lastPrice >= prev ? 'buy' : 'sell',
      });
    };

    pollOnce();
    this.timer = window.setInterval(pollOnce, 5000);
  }

  private startBinanceWebSocket() {
    try {
      const isFutures =
        this.currentSymbol.category === 'perps' ||
        this.currentSymbol.symbol.endsWith('.P');
      const cleanSym = resolveBinancePairSymbol(this.currentSymbol).toLowerCase();
      const interval = mapTimeframeToBinance(this.currentTimeframe, isFutures);
      const wsUrl = isFutures
        ? `wss://fstream.binance.com/ws/${cleanSym}@kline_${interval}/${cleanSym}@trade/${cleanSym}@bookTicker`
        : `wss://stream.binance.com:9443/ws/${cleanSym}@kline_${interval}/${cleanSym}@trade/${cleanSym}@bookTicker`;

      this.ws = new WebSocket(wsUrl);

      this.ws.onmessage = (event) => {
        if (this.isStopped) return;
        try {
          const parsed = JSON.parse(event.data);
          const data = parsed.data || parsed;
          const digits = this.currentSymbol.digits ?? 2;

          if (data.e === 'kline' && data.k) {
            const k = data.k;
            const cPrice = parseFloat(k.c);
            this.lastPrice = cPrice;
            this.lastWsTickMs = Date.now();
            const halfSpread = this.getSpreadStep();
            if (this.bestBid <= 0 || Math.abs(cPrice - this.bestBid) > cPrice * 0.02) {
              this.bestBid = Number((cPrice - halfSpread).toFixed(digits));
              this.bestAsk = Number((cPrice + halfSpread).toFixed(digits));
            }
            const updatedCandle: Candle = {
              time: Math.floor(k.t / 1000),
              open: parseFloat(k.o),
              high: parseFloat(k.h),
              low: parseFloat(k.l),
              close: cPrice,
              volume: parseFloat(k.v),
            };
            this.onCandleUpdate(updatedCandle);
          } else if (data.e === 'trade') {
            const p = parseFloat(data.p);
            const now = Math.floor((data.T || Date.now()) / 1000);
            this.lastPrice = p;
            this.lastWsTickMs = Date.now();
            const step = getTimeframeSeconds(this.currentTimeframe);
            const candleTime = Math.floor(now / step) * step;

            this.onCandleUpdate({
              time: candleTime,
              open: p,
              high: p,
              low: p,
              close: p,
              volume: parseFloat(data.q) || 1,
            });

            const tick: TradeTick = {
              id: String(data.t),
              price: p,
              amount: parseFloat(data.q),
              time: now,
              side: data.m ? 'sell' : 'buy',
            };
            this.onTradeUpdate(tick);
          } else if (data.b !== undefined && data.a !== undefined) {
            // Real-time Binance Best Bid / Best Ask (bookTicker)
            const bid = parseFloat(data.b);
            const ask = parseFloat(data.a);
            if (bid > 0 && ask > 0) {
              this.bestBid = Number(bid.toFixed(digits));
              this.bestAsk = Number(ask.toFixed(digits));
              const mid = Number(((this.bestBid + this.bestAsk) / 2).toFixed(digits));
              this.lastPrice = mid;
              this.lastWsTickMs = Date.now();
              liveBidAskMap.set(this.currentSymbol.symbol, {
                bid: this.bestBid,
                ask: this.bestAsk,
              });
            }
          }
        } catch {
          // ignore
        }
      };

      this.ws.onerror = () => {
        if (this.isStopped) return;
        this.startSimulatedFeed();
      };
    } catch {
      if (this.isStopped) return;
      this.startSimulatedFeed();
    }
  }

  // Ensures candle + Bid/Ask move every 1 second across every timeframe even between WS klines
  private startOneSecondHeartbeat() {
    if (this.heartbeatTimer) window.clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = window.setInterval(() => {
      if (this.isStopped) return;
      // Never emit stale catalog price before live WebSocket or historical candles have synced
      if (this.lastWsTickMs === 0 && !this.hasSyncedLastPrice) return;
      const digits = this.currentSymbol.digits ?? 2;
      const nowMs = Date.now();
      const nowSec = Math.floor(nowMs / 1000);
      const step = getTimeframeSeconds(this.currentTimeframe);
      const candleTime = Math.floor(nowSec / step) * step;

      // If WebSocket did not deliver a fresh Bid/Ask update in the last second, step Bid & Ask subtly
      if (nowMs - this.lastWsTickMs > 1200) {
        const delta = (Math.random() - 0.495) * (this.lastPrice * 0.00035);
        const mid = Math.max(0.00000001, this.lastPrice + delta);
        const halfSpread = this.getSpreadStep();
        this.bestBid = Number(Math.max(0.00000001, mid - halfSpread).toFixed(digits));
        this.bestAsk = Number((mid + halfSpread).toFixed(digits));
        this.lastPrice = Number(((this.bestBid + this.bestAsk) / 2).toFixed(digits));
      } else {
        // Use live Bid/Ask from WS bookTicker to drive the candle price smoothly each second
        const mid = Number(((this.bestBid + this.bestAsk) / 2).toFixed(digits));
        if (mid > 0) this.lastPrice = mid;
      }

      this.emitOrderBookFromBidAsk();

      this.onCandleUpdate({
        time: candleTime,
        open: this.lastPrice,
        high: this.lastPrice,
        low: this.lastPrice,
        close: this.lastPrice,
        volume: 1,
      });
    }, 1000);
  }

  private startSimulatedFeed() {
    if (this.isStopped || this.timer) return;
    const digits = this.currentSymbol.digits ?? 2;

    this.timer = window.setInterval(() => {
      if (this.isStopped) return;
      const volScale = this.currentSymbol.category === 'economy' ? 0.00005 : 0.0005;
      const delta = (Math.random() - 0.495) * (this.lastPrice * volScale);
      const nextMid = Math.max(0.00000001, this.lastPrice + delta);
      const halfSpread = this.getSpreadStep();

      this.bestBid = Number(Math.max(0.00000001, nextMid - halfSpread).toFixed(digits));
      this.bestAsk = Number((nextMid + halfSpread).toFixed(digits));
      this.lastPrice = Number(((this.bestBid + this.bestAsk) / 2).toFixed(digits));

      const now = Math.floor(Date.now() / 1000);
      const step = getTimeframeSeconds(this.currentTimeframe);
      const candleTime = Math.floor(now / step) * step;

      this.emitOrderBookFromBidAsk();

      const candle: Candle = {
        time: candleTime,
        open: this.lastPrice,
        high: this.lastPrice,
        low: this.lastPrice,
        close: this.lastPrice,
        volume: Math.floor(Math.random() * 120 + 25),
      };

      this.onCandleUpdate(candle);

      const tick: TradeTick = {
        id: Math.random().toString(36).substring(7),
        price: this.lastPrice,
        amount: Number((Math.random() * 2 + 0.05).toFixed(4)),
        time: now,
        side: delta >= 0 ? 'buy' : 'sell',
      };
      this.onTradeUpdate(tick);
    }, 1000);
  }

  private startOrderBookGenerator() {
    if (this.isStopped) return;
    this.emitOrderBookFromBidAsk();
    this.domInterval = window.setInterval(() => {
      this.emitOrderBookFromBidAsk();
    }, 1000);
  }

  public stop() {
    this.isStopped = true;
    if (this.ws) {
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      try {
        this.ws.close();
      } catch {}
      this.ws = null;
    }
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.domInterval) {
      window.clearInterval(this.domInterval);
      this.domInterval = null;
    }
  }
}

// Ticker cache for all Binance Spot and Futures contracts (1000+ symbols)
export const binanceSpotTickers = new Map<string, any>();
export const binancePerpTickers = new Map<string, any>();

// Calculate optimal precision based on raw string or price magnitude
export function calculateSymbolPrecision(price: number, rawPriceStr?: string): number {
  if (rawPriceStr && rawPriceStr.includes('.')) {
    const rawDecimals = rawPriceStr.split('.')[1].replace(/0+$/, '').length;
    if (rawDecimals > 0) return Math.min(Math.max(rawDecimals, 2), 8);
  }
  if (!price || !isFinite(price)) return 2;
  if (price < 0.00001) return 8;
  if (price < 0.001) return 6;
  if (price < 0.05) return 5;
  if (price < 1.0) return 4;
  if (price < 10.0) return 3;
  return 2;
}

// Global live market ticker synchronization engine (uses CORS-safe Binance Spot & Futures endpoints)
export async function syncAllMarketTickers() {
  try {
    const [spotRes, perpRes] = await Promise.allSettled([
      fetch('https://api.binance.com/api/v3/ticker/24hr', { signal: AbortSignal.timeout(4000) }),
      fetch('https://fapi.binance.com/fapi/v1/ticker/24hr', { signal: AbortSignal.timeout(4000) }),
    ]);

    if (spotRes.status === 'fulfilled' && spotRes.value.ok) {
      const data = await spotRes.value.json();
      if (Array.isArray(data)) {
        binanceSpotTickers.clear();
        for (const item of data) {
          binanceSpotTickers.set(item.symbol, item);
        }
      }
    }

    if (perpRes.status === 'fulfilled' && perpRes.value.ok) {
      const data = await perpRes.value.json();
      if (Array.isArray(data)) {
        binancePerpTickers.clear();
        for (const item of data) {
          binancePerpTickers.set(item.symbol, item);
        }
      }
    }

    let updated = false;
    const domSnapshot = await getGlobalCryptoDominance();
    for (const sym of COMPREHENSIVE_SYMBOLS) {
      if (isCryptocapIndex(sym)) {
        const liveVal = resolveLiveCryptocapAnchor(sym.symbol.toUpperCase(), domSnapshot);
        if (liveVal !== undefined) {
          const digits = sym.digits ?? 2;
          sym.price = Number(liveVal.toFixed(digits));
          if (domSnapshot.marketCapChange24h !== undefined && sym.symbol.toUpperCase().startsWith('TOTAL')) {
            sym.change24h = domSnapshot.marketCapChange24h;
          }
          updated = true;
        }
        continue;
      }

      if (sym.category === 'perps' || sym.symbol.endsWith('.P')) {
        const clean = resolveBinancePairSymbol(sym);
        const data = binancePerpTickers.get(clean);
        if (data) {
          sym.price = parseFloat(data.lastPrice);
          const computedDig = calculateSymbolPrecision(sym.price, data.lastPrice);
          if (!sym.digits || computedDig > sym.digits) {
            sym.digits = computedDig;
          }
          sym.change24h = parseFloat(data.priceChangePercent);
          sym.change24hAmount = parseFloat(data.priceChange);
          sym.high24h = parseFloat(data.highPrice);
          sym.low24h = parseFloat(data.lowPrice);
          const volNum = parseFloat(data.quoteVolume);
          sym.volume24h = volNum > 1e9 ? `${(volNum / 1e9).toFixed(2)}B` : `${(volNum / 1e6).toFixed(1)}M`;
          updated = true;
        }
      } else if (sym.category === 'crypto') {
        const lookupKey = resolveBinancePairSymbol(sym);
        const data = binanceSpotTickers.get(lookupKey);
        if (data) {
          sym.price = parseFloat(data.lastPrice);
          const computedDig = calculateSymbolPrecision(sym.price, data.lastPrice);
          if (!sym.digits || computedDig > sym.digits) {
            sym.digits = computedDig;
          }
          sym.change24h = parseFloat(data.priceChangePercent);
          sym.change24hAmount = parseFloat(data.priceChange);
          sym.high24h = parseFloat(data.highPrice);
          sym.low24h = parseFloat(data.lowPrice);
          const volNum = parseFloat(data.quoteVolume);
          sym.volume24h = volNum > 1e9 ? `${(volNum / 1e9).toFixed(2)}B` : `${(volNum / 1e6).toFixed(1)}M`;
          updated = true;
        }
      }
    }

    if (updated && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tv_symbols_updated', { detail: COMPREHENSIVE_SYMBOLS }));
    }
  } catch {
    // Ignore network failures
  }
}

// Parse TradingView queries like "CRYPTOCAP:BTC.D" or "NASDAQ:AAPL" or "BTC.D"
export function parseTradingViewQuery(rawQuery: string): { exchangeFilter: string | null; symQuery: string } {
  const trimmed = rawQuery.trim();
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 0) {
    return {
      exchangeFilter: trimmed.slice(0, colonIdx).trim().toUpperCase(),
      symQuery: trimmed.slice(colonIdx + 1).trim(),
    };
  }
  return { exchangeFilter: null, symQuery: trimmed };
}

const MARKET_CAP_PRIORITY: string[] = [
  // Top Crypto & Dominance
  'BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'DOGE', 'ADA', 'TRX', 'AVAX', 'TON',
  'LINK', 'SUI', 'SHIB', 'DOT', 'BCH', 'LTC', 'NEAR', 'UNI', 'APT', 'AAVE',
  'TAO', 'PEPE', 'ETC', 'ICP', 'RENDER', 'FET', 'INJ', 'ARB', 'OP', 'TIA',
  'HYPE', 'ONDO', 'SEI', 'WIF', 'BTC.D', 'TOTAL', 'USDT.D', 'ETH.D', 'TOTAL2', 'TOTAL3',
  // Top Global Stocks & ETFs
  'NVDA', 'AAPL', 'MSFT', 'AMZN', 'GOOGL', 'META', 'TSLA', 'AVGO', 'BRK.B', 'TSM',
  '2330', 'LLY', 'WMT', 'JPM', 'V', 'XOM', 'MA', 'UNH', 'ORCL', 'COST',
  'HD', 'NFLX', 'AMD', 'ASML', 'SAP', '2222', '0700', '005930', '7203', 'MC',
  'RELIANCE', 'TCS', 'HDFCBANK', 'BHARTIARTL', 'ICICIBANK', 'INFY', 'SBIN', 'ITC', 'LT',
  'SPY', 'QQQ', 'VOO', 'IWM', 'DIA', 'COIN', 'MSTR', 'PLTR',
  // Top Indices
  'SPX', 'NDX', 'DJI', 'RUT', 'DXY', 'VIX', 'NIFTY', 'BANKNIFTY', 'SENSEX',
  'UKX', 'DAX', 'NI225', 'HSI', 'CAC', 'SX5E', 'KOSPI', 'ASX200', 'TSX', 'IBOV',
  // Top Forex & Metals
  'EURUSD', 'USDJPY', 'GBPUSD', 'XAUUSD', 'USDCHF', 'AUDUSD', 'USDCAD', 'NZDUSD',
  'XAGUSD', 'EURJPY', 'GBPJPY', 'EURGBP', 'USDINR', 'USDCNH',
  // Top Futures
  'ES1!', 'NQ1!', 'GC1!', 'CL1!', 'YM1!', 'RTY1!', 'SI1!', 'NG1!', 'ZB1!', 'ZN1!', 'HG1!', 'BRN1!',
  // Top Bonds & Economy
  'US10Y', 'US02Y', 'US30Y', 'US05Y', 'DE10Y', 'GB10Y', 'JP10Y', 'IN10Y', 'CN10Y',
  'USGDP', 'USCPI', 'USPCE', 'FEDFUNDS', 'USUNRATE', 'USM2', 'ECBRATE', 'BOERATE', 'BOJRATE', 'RBIRATE',
];

const EXCHANGE_PRIORITY: Record<string, number> = {
  BINANCE: 0,
  'BINANCE FUTURES': 1,
  BYBIT: 2,
  OKX: 3,
  COINBASE: 4,
  BINGX: 5,
  BITGET: 6,
  MEXC: 7,
  KRAKEN: 8,
  NASDAQ: 0,
  NYSE: 1,
  NSE: 2,
  BSE: 3,
  OANDA: 0,
  FXCM: 1,
  FOREXCOM: 2,
  SP: 0,
  DJ: 1,
  TVC: 2,
  CME: 0,
  COMEX: 1,
  NYMEX: 2,
  CBOT: 3,
};

function getMarketCapRank(s: MarketSymbol): number {
  const sym = s.symbol.toUpperCase();
  const base = (s.baseAsset || sym.replace(/USDT\.P$|USD\.P$|USDT$|USD$/, '')).toUpperCase();
  const idxSym = MARKET_CAP_PRIORITY.indexOf(sym);
  if (idxSym !== -1) return idxSym;
  const idxBase = MARKET_CAP_PRIORITY.indexOf(base);
  if (idxBase !== -1) return idxBase;
  return 9999;
}

// Dynamically search across all curated symbols AND all 1,800+ live Binance symbols
export function searchAllMarketSymbols(
  query: string,
  category: MarketCategory = 'all'
): MarketSymbol[] {
  const { exchangeFilter, symQuery } = parseTradingViewQuery(query);
  const q = symQuery.toUpperCase();
  const qLower = symQuery.toLowerCase();

  // 1. Matches from curated TradingView symbols
  const localMatches = COMPREHENSIVE_SYMBOLS.filter((s) => {
    const matchesCat =
      category === 'all' ||
      s.category === category ||
      (s.altCategories && s.altCategories.includes(category));
    const matchesExchange =
      !exchangeFilter || s.exchange.toUpperCase().includes(exchangeFilter);
    const matchesQ =
      !q ||
      s.symbol.toUpperCase().includes(q) ||
      s.name.toLowerCase().includes(qLower) ||
      s.exchange.toUpperCase().includes(q) ||
      (q.length >= 4 && s.sector && s.sector.toLowerCase().includes(qLower));
    return matchesCat && matchesExchange && matchesQ;
  });

  if (!q) {
    // Sort by Top Market Cap assets in their respective sectors, then primary exchange, then price
    localMatches.sort((a, b) => {
      const rankDiff = getMarketCapRank(a) - getMarketCapRank(b);
      if (rankDiff !== 0) return rankDiff;
      const aEx = EXCHANGE_PRIORITY[a.exchange.toUpperCase()] ?? 50;
      const bEx = EXCHANGE_PRIORITY[b.exchange.toUpperCase()] ?? 50;
      if (aEx !== bEx) return aEx - bEx;
      return (b.price || 0) - (a.price || 0);
    });
    return localMatches;
  }

  // Sort curated matches by relevance: exact symbol -> prefix -> name/contains
  localMatches.sort((a, b) => {
    const aSym = a.symbol.toUpperCase();
    const bSym = b.symbol.toUpperCase();
    const aExact = aSym === q ? 0 : aSym.startsWith(q) ? 1 : aSym.includes(q) ? 2 : 3;
    const bExact = bSym === q ? 0 : bSym.startsWith(q) ? 1 : bSym.includes(q) ? 2 : 3;
    return aExact - bExact;
  });

  // 2. Dynamic Binance lookup across ALL 1,800+ live Spot & Futures contracts
  const dynamicPerps: Array<{ symObj: MarketSymbol; score: number; vol: number }> = [];
  const dynamicSpots: Array<{ symObj: MarketSymbol; score: number; vol: number }> = [];
  const existingSyms = new Set(localMatches.map((m) => m.symbol.toUpperCase()));

  const allowBinanceExchange =
    !exchangeFilter ||
    exchangeFilter.includes('BINANCE');

  if (allowBinanceExchange && (category === 'all' || category === 'perps')) {
    for (const [sym, tick] of binancePerpTickers.entries()) {
      const pSym = `${sym}.P`;
      if ((sym.includes(q) || pSym.includes(q)) && !existingSyms.has(pSym)) {
        const lastP = parseFloat(tick.lastPrice);
        if (!lastP || isNaN(lastP)) continue;
        const dig = calculateSymbolPrecision(lastP, tick.lastPrice);
        const volNum = parseFloat(tick.quoteVolume) || 0;
        const score = pSym === q || sym === q ? 0 : sym.startsWith(q) ? 1 : 2;
        dynamicPerps.push({
          score,
          vol: volNum,
          symObj: {
            symbol: pSym,
            name: `${sym.replace(/USDT$|USD$/, '')} Perpetual Futures`,
            category: 'perps',
            exchange: 'BINANCE FUTURES',
            price: lastP,
            change24h: parseFloat(tick.priceChangePercent) || 0,
            change24hAmount: parseFloat(tick.priceChange) || 0,
            high24h: parseFloat(tick.highPrice) || lastP,
            low24h: parseFloat(tick.lowPrice) || lastP,
            volume24h: volNum > 1e9 ? `${(volNum / 1e9).toFixed(2)}B` : `${(volNum / 1e6).toFixed(1)}M`,
            digits: dig,
            baseAsset: sym.replace(/USDT$|USD$/, ''),
            quoteAsset: sym.endsWith('USDC') ? 'USDC' : 'USDT',
            marketCap: 'Perpetual',
            marketStatus: 'crypto_live',
            sector: 'USD-M Perpetual Contract',
          },
        });
        existingSyms.add(pSym);
      }
    }
  }

  if (allowBinanceExchange && (category === 'all' || category === 'crypto')) {
    for (const [sym, tick] of binanceSpotTickers.entries()) {
      if (sym.includes(q) && !existingSyms.has(sym)) {
        const lastP = parseFloat(tick.lastPrice);
        if (!lastP || isNaN(lastP)) continue;
        const dig = calculateSymbolPrecision(lastP, tick.lastPrice);
        const volNum = parseFloat(tick.quoteVolume) || 0;
        const score = sym === q ? 0 : sym.startsWith(q) ? 1 : 2;
        const quote =
          sym.endsWith('USDT')
            ? 'USDT'
            : sym.endsWith('FDUSD')
            ? 'FDUSD'
            : sym.endsWith('USDC')
            ? 'USDC'
            : sym.endsWith('BTC')
            ? 'BTC'
            : sym.endsWith('ETH')
            ? 'ETH'
            : sym.endsWith('BNB')
            ? 'BNB'
            : sym.endsWith('EUR')
            ? 'EUR'
            : 'USD';
        const base = sym.slice(0, sym.length - quote.length) || sym;
        dynamicSpots.push({
          score,
          vol: volNum,
          symObj: {
            symbol: sym,
            name: `${base} / ${quote}`,
            category: 'crypto',
            exchange: 'BINANCE',
            price: lastP,
            change24h: parseFloat(tick.priceChangePercent) || 0,
            change24hAmount: parseFloat(tick.priceChange) || 0,
            high24h: parseFloat(tick.highPrice) || lastP,
            low24h: parseFloat(tick.lowPrice) || lastP,
            volume24h: volNum > 1e9 ? `${(volNum / 1e9).toFixed(2)}B` : `${(volNum / 1e6).toFixed(1)}M`,
            digits: dig,
            baseAsset: base,
            quoteAsset: quote,
            marketStatus: 'crypto_live',
            sector: 'Cryptocurrency Spot Market',
          },
        });
        existingSyms.add(sym);
      }
    }
  }

  dynamicPerps.sort((a, b) => a.score - b.score || (b.symObj.price || 0) - (a.symObj.price || 0) || b.vol - a.vol);
  dynamicSpots.sort((a, b) => a.score - b.score || (b.symObj.price || 0) - (a.symObj.price || 0) || b.vol - a.vol);

  const combined = [
    ...localMatches,
    ...dynamicPerps.slice(0, 100).map((d) => d.symObj),
    ...dynamicSpots.slice(0, 150).map((d) => d.symObj),
  ];

  // When searching, prioritize exact matches, major quote currencies/market-cap, then highest last price
  const EXOTIC_CRYPTO_QUOTES = /(BIDR|IDR|NGN|ARS|UAH|RUB|TRY|VND|RON|PLN|ZAR|MXN|BRL|THB|CZK|KZT|JPY)$/;
  combined.sort((a, b) => {
    const aSym = a.symbol.toUpperCase();
    const bSym = b.symbol.toUpperCase();
    const aExact = aSym === q || aSym === `${q}.P` ? 0 : 1;
    const bExact = bSym === q || bSym === `${q}.P` ? 0 : 1;
    if (aExact !== bExact) return aExact - bExact;

    const aPrefix = aSym.startsWith(q) ? 0 : 1;
    const bPrefix = bSym.startsWith(q) ? 0 : 1;
    if (aPrefix !== bPrefix) return aPrefix - bPrefix;

    const aExotic = (a.category === 'crypto' || a.category === 'perps') && EXOTIC_CRYPTO_QUOTES.test(aSym) ? 1 : 0;
    const bExotic = (b.category === 'crypto' || b.category === 'perps') && EXOTIC_CRYPTO_QUOTES.test(bSym) ? 1 : 0;
    if (aExotic !== bExotic) return aExotic - bExotic;

    const priceDiff = (b.price || 0) - (a.price || 0);
    if (priceDiff !== 0) return priceDiff;

    const aEx = EXCHANGE_PRIORITY[a.exchange.toUpperCase()] ?? 50;
    const bEx = EXCHANGE_PRIORITY[b.exchange.toUpperCase()] ?? 50;
    if (aEx !== bEx) return aEx - bEx;

    return aSym.localeCompare(bSym);
  });

  return combined;
}

// Create a custom MarketSymbol on demand for ANY TradingView symbol typed by the user
export function createCustomMarketSymbol(rawInput: string): MarketSymbol {
  const { exchangeFilter, symQuery } = parseTradingViewQuery(rawInput);
  const sym = symQuery.toUpperCase().replace(/\s+/g, '');

  const isDominance = sym.endsWith('.D') || exchangeFilter === 'CRYPTOCAP';
  const isPerp = sym.endsWith('.P');
  const isFutures = sym.endsWith('1!') || sym.endsWith('2!');
  const isCryptoPair =
    isPerp ||
    sym.endsWith('USDT') ||
    sym.endsWith('USDC') ||
    sym.endsWith('FDUSD') ||
    sym.endsWith('BTC') ||
    sym.endsWith('ETH');

  let category: MarketCategory = 'stocks';
  let exchange = exchangeFilter || 'NASDAQ';
  let price = 100.0;
  let quoteAsset = 'USD';
  let digits = 2;

  if (isDominance) {
    category = 'crypto';
    exchange = 'CRYPTOCAP';
    price = sym.startsWith('TOTAL') ? 250.0 : 1.25;
    quoteAsset = sym.endsWith('.D') ? '%' : 'B';
  } else if (isPerp) {
    category = 'perps';
    exchange = exchangeFilter || 'BINANCE FUTURES';
    quoteAsset = 'USDT';
  } else if (isCryptoPair) {
    category = 'crypto';
    exchange = exchangeFilter || 'BINANCE';
    quoteAsset = sym.endsWith('USDT') ? 'USDT' : sym.endsWith('BTC') ? 'BTC' : 'USD';
    digits = quoteAsset === 'BTC' ? 6 : 4;
    price = quoteAsset === 'BTC' ? 0.0012 : 1.5;
  } else if (isFutures) {
    category = 'futures';
    exchange = exchangeFilter || 'CME';
    price = 1000.0;
  } else if (exchangeFilter === 'FX' || exchangeFilter === 'FXCM' || exchangeFilter === 'OANDA' || (sym.length === 6 && /^(EUR|GBP|USD|AUD|NZD|CAD|CHF|JPY)/.test(sym))) {
    category = 'forex';
    exchange = exchangeFilter || 'FXCM';
    price = sym.includes('JPY') ? 150.0 : 1.1;
    digits = sym.includes('JPY') ? 2 : 4;
    quoteAsset = sym.slice(3, 6) || 'USD';
  } else if (exchangeFilter === 'NSE' || exchangeFilter === 'BSE') {
    category = 'stocks';
    exchange = exchangeFilter;
    quoteAsset = 'INR';
    price = 1200.0;
  }

  return {
    symbol: sym,
    name: `${sym} (${exchange})`,
    category,
    altCategories: isDominance ? ['indices'] : undefined,
    exchange,
    price,
    change24h: 0.45,
    change24hAmount: Number((price * 0.0045).toFixed(digits)),
    high24h: Number((price * 1.015).toFixed(digits)),
    low24h: Number((price * 0.985).toFixed(digits)),
    volume24h: 'LIVE',
    digits,
    baseAsset: sym.replace(/USDT\.P$|USDT$|\.D$|1!$/, '') || sym,
    quoteAsset,
    marketStatus: category === 'crypto' || category === 'perps' ? 'crypto_live' : 'open',
    sector: 'Custom TradingView Ticker',
  };
}

// Register dynamic symbol to active list and persist to localStorage so it survives reloads
export function registerDynamicSymbol(symbolObj: MarketSymbol) {
  if (!COMPREHENSIVE_SYMBOLS.some((s) => s.symbol.toUpperCase() === symbolObj.symbol.toUpperCase())) {
    COMPREHENSIVE_SYMBOLS.push(symbolObj);
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(CUSTOM_SYMBOLS_KEY);
        const list: MarketSymbol[] = saved ? JSON.parse(saved) : [];
        if (!list.some((s) => s.symbol.toUpperCase() === symbolObj.symbol.toUpperCase())) {
          list.push(symbolObj);
          localStorage.setItem(CUSTOM_SYMBOLS_KEY, JSON.stringify(list));
        }
      } catch {}
      window.dispatchEvent(new CustomEvent('tv_symbols_updated', { detail: COMPREHENSIVE_SYMBOLS }));
    }
  }
}

// Start 1-second dynamic live price ticker for all symbols across all asset classes
export function startGlobalSecondTicker() {
  if (typeof window === 'undefined') return;

  window.setInterval(() => {
    let anyChanged = false;
    for (const sym of COMPREHENSIVE_SYMBOLS) {
      // Macro economic releases don't tick every second; wait for real Binance tickers for crypto/perps
      if (sym.category === 'economy') continue;
      if (isBinanceStreamable(sym) && binanceSpotTickers.size === 0 && binancePerpTickers.size === 0) continue;

      const volatility = isCryptocapIndex(sym)
        ? 0.00018
        : sym.category === 'crypto' || sym.category === 'perps'
        ? 0.00045
        : 0.00018;
      const pctDelta = (Math.random() - 0.498) * volatility;
      const digits = sym.digits ?? 2;
      const diff = sym.price * pctDelta;
      const newPrice = Number((sym.price + diff).toFixed(digits));

      if (newPrice > 0 && newPrice !== sym.price) {
        const delta = newPrice - sym.price;
        sym.price = newPrice;
        sym.change24hAmount = Number((sym.change24hAmount + delta).toFixed(digits));
        const prevBase = sym.price - sym.change24hAmount;
        sym.change24h = Number((((sym.price - prevBase) / (prevBase || 1)) * 100).toFixed(2));
        if (newPrice > sym.high24h) sym.high24h = newPrice;
        if (newPrice < sym.low24h) sym.low24h = newPrice;

        const halfSpread = Math.max(newPrice * 0.00012, 1 / Math.pow(10, Math.min(digits, 6)));
        liveBidAskMap.set(sym.symbol, {
          bid: Number(Math.max(0.00000001, newPrice - halfSpread).toFixed(digits)),
          ask: Number((newPrice + halfSpread).toFixed(digits)),
        });
        anyChanged = true;
      }
    }

    if (anyChanged) {
      window.dispatchEvent(new CustomEvent('tv_symbols_updated', { detail: COMPREHENSIVE_SYMBOLS }));
    }
  }, 1000);
}

// Start auto-syncing accurate live tickers immediately in browser
if (typeof window !== 'undefined') {
  syncAllMarketTickers();
  window.setInterval(syncAllMarketTickers, 8000);
  startGlobalSecondTicker();
}

