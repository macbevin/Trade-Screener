import { MarketSymbol } from '../types';

export interface MarketSessionInfo {
  status: 'open' | 'pre' | 'post' | 'closed';
  label: string;
  color: string;
  detail: string;
  is24x7: boolean;
}

function getTimePartsInZone(now: Date, timeZone: string): { day: number; minutes: number; dateKey: string } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || '';
  const wd = get('weekday') || 'Mon';
  const hr = parseInt(get('hour') || '0', 10) % 24;
  const min = parseInt(get('minute') || '0', 10);
  const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    day: dayMap[wd] ?? 1,
    minutes: hr * 60 + min,
    dateKey: `${get('year')}-${get('month')}-${get('day')}`,
  };
}

function formatDurationMinutes(totalMins: number): string {
  const m = Math.max(1, Math.round(totalMins));
  const days = Math.floor(m / 1440);
  const hrs = Math.floor((m % 1440) / 60);
  const mins = m % 60;
  if (days > 0) return hrs > 0 ? `${days}d ${hrs}h` : `${days}d`;
  if (hrs > 0) return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
  return `${mins}m`;
}

export function getExchangeTimezone(symbol: MarketSymbol): string {
  const sym = symbol.symbol.toUpperCase();
  const ex = (symbol.exchange || '').toUpperCase();
  if (
    ex === 'NSE' ||
    ex === 'BSE' ||
    sym.endsWith('.NS') ||
    sym.endsWith('.BO') ||
    sym === '^NSEI' ||
    sym === '^NSEBANK' ||
    sym === '^BSESN' ||
    sym === '^INDIAVIX'
  ) {
    return 'Asia/Kolkata';
  }
  if (ex === 'LSE' || sym.endsWith('.L') || sym === '^FTSE') return 'Europe/London';
  if (ex === 'XETR' || sym.endsWith('.DE') || sym === '^GDAXI') return 'Europe/Berlin';
  if (ex === 'EURONEXT' || sym.endsWith('.PA') || sym === '^FCHI') return 'Europe/Paris';
  if (ex === 'TSE' || sym.endsWith('.T') || sym === '^N225') return 'Asia/Tokyo';
  if (ex === 'HKEX' || sym.endsWith('.HK') || sym === '^HSI') return 'Asia/Hong_Kong';
  return 'America/New_York';
}

export function getSessionDayKey(timestampSec: number, symbol: MarketSymbol, chartTimezone: string): string {
  const cat = symbol.category;
  if (cat === 'crypto' || cat === 'perps' || symbol.exchange === 'CRYPTOCAP') {
    return getTimePartsInZone(new Date(timestampSec * 1000), chartTimezone || 'UTC').dateKey;
  }
  if (cat === 'forex') {
    // Forex trading day rolls at 17:00 ET (shift +7h into ET so 17:00 ET becomes 00:00)
    return getTimePartsInZone(new Date((timestampSec + 7 * 3600) * 1000), 'America/New_York').dateKey;
  }
  const sym = symbol.symbol.toUpperCase();
  if (cat === 'futures' || sym.endsWith('=F') || sym.endsWith('1!')) {
    // Futures trading day rolls at 18:00 ET (shift +6h)
    return getTimePartsInZone(new Date((timestampSec + 6 * 3600) * 1000), 'America/New_York').dateKey;
  }
  return getTimePartsInZone(new Date(timestampSec * 1000), getExchangeTimezone(symbol)).dateKey;
}

function evalEquitySession(
  day: number,
  minutes: number,
  openMin: number,
  closeMin: number,
  preOpenMin: number | null,
  postCloseMin: number | null,
  tzLabel: string
): MarketSessionInfo {
  const isWeekday = day >= 1 && day <= 5;
  if (!isWeekday) {
    const daysToMon = day === 6 ? 2 : 1;
    const minsToOpen = daysToMon * 1440 - minutes + openMin;
    return {
      status: 'closed',
      label: 'Market closed',
      color: '#787b86',
      detail: `Weekend · Opens in ${formatDurationMinutes(minsToOpen)}`,
      is24x7: false,
    };
  }

  if (minutes >= openMin && minutes < closeMin) {
    return {
      status: 'open',
      label: 'Market open',
      color: '#089981',
      detail: `Closes in ${formatDurationMinutes(closeMin - minutes)} (${tzLabel})`,
      is24x7: false,
    };
  }

  if (preOpenMin !== null && minutes >= preOpenMin && minutes < openMin) {
    return {
      status: 'pre',
      label: 'Pre-market',
      color: '#ff9800',
      detail: `Market opens in ${formatDurationMinutes(openMin - minutes)} (${tzLabel})`,
      is24x7: false,
    };
  }

  if (postCloseMin !== null && minutes >= closeMin && minutes < postCloseMin) {
    return {
      status: 'post',
      label: 'Post-market',
      color: '#2962ff',
      detail: `Extended hours · Ends in ${formatDurationMinutes(postCloseMin - minutes)} (${tzLabel})`,
      is24x7: false,
    };
  }

  // Closed before pre-market or after post-market
  let minsToNextOpen: number;
  if (minutes < openMin) {
    minsToNextOpen = openMin - minutes;
  } else {
    const daysToNext = day === 5 ? 3 : 1;
    minsToNextOpen = daysToNext * 1440 - minutes + openMin;
  }

  return {
    status: 'closed',
    label: 'Market closed',
    color: '#787b86',
    detail: `Opens in ${formatDurationMinutes(minsToNextOpen)} (${tzLabel})`,
    is24x7: false,
  };
}

export function getMarketSessionStatus(symbol: MarketSymbol, now: Date = new Date()): MarketSessionInfo {
  const cat = symbol.category;
  const sym = symbol.symbol.toUpperCase();
  const ex = (symbol.exchange || '').toUpperCase();

  if (cat === 'crypto' || cat === 'perps' || ex === 'CRYPTOCAP') {
    return {
      status: 'open',
      label: 'Market open',
      color: '#089981',
      detail: '24/7 Continuous Trading',
      is24x7: true,
    };
  }

  if (cat === 'forex') {
    const { day, minutes } = getTimePartsInZone(now, 'America/New_York');
    const isClosed =
      day === 6 ||
      (day === 0 && minutes < 17 * 60) ||
      (day === 5 && minutes >= 17 * 60);
    if (isClosed) {
      const minsToSunOpen =
        day === 5 ? 2 * 1440 - minutes + 17 * 60 : day === 6 ? 1440 - minutes + 17 * 60 : 17 * 60 - minutes;
      return {
        status: 'closed',
        label: 'Market closed',
        color: '#787b86',
        detail: `Opens in ${formatDurationMinutes(minsToSunOpen)} (Sun 17:00 ET)`,
        is24x7: false,
      };
    }
    const daysToFri = 5 - day;
    const minsToClose = daysToFri * 1440 + (17 * 60 - minutes);
    return {
      status: 'open',
      label: 'Market open',
      color: '#089981',
      detail: `24/5 Forex · Closes in ${formatDurationMinutes(minsToClose)}`,
      is24x7: false,
    };
  }

  if (cat === 'futures' || sym.endsWith('=F') || sym.endsWith('1!')) {
    const { day, minutes } = getTimePartsInZone(now, 'America/New_York');
    const isDailyBreak = day >= 1 && day <= 4 && minutes >= 17 * 60 && minutes < 18 * 60;
    const isWeekend = day === 6 || (day === 0 && minutes < 18 * 60) || (day === 5 && minutes >= 17 * 60);
    if (isWeekend || isDailyBreak) {
      const minsToOpen = isDailyBreak
        ? 18 * 60 - minutes
        : day === 5
        ? 2 * 1440 - minutes + 18 * 60
        : day === 6
        ? 1440 - minutes + 18 * 60
        : 18 * 60 - minutes;
      return {
        status: 'closed',
        label: 'Market closed',
        color: '#787b86',
        detail: `${isDailyBreak ? 'Daily break' : 'Weekend'} · Opens in ${formatDurationMinutes(minsToOpen)}`,
        is24x7: false,
      };
    }
    return {
      status: 'open',
      label: 'Market open',
      color: '#089981',
      detail: '23/5 Futures Session (ET)',
      is24x7: false,
    };
  }

  const tz = getExchangeTimezone(symbol);
  const { day, minutes } = getTimePartsInZone(now, tz);

  if (tz === 'Asia/Kolkata') {
    // NSE / BSE: Pre-open 09:00-09:15 IST, Regular 09:15-15:30 IST
    return evalEquitySession(day, minutes, 9 * 60 + 15, 15 * 60 + 30, 9 * 60, null, 'IST');
  }
  if (tz === 'Europe/London') {
    return evalEquitySession(day, minutes, 8 * 60, 16 * 60 + 30, null, null, 'London');
  }
  if (tz === 'Europe/Berlin' || tz === 'Europe/Paris') {
    return evalEquitySession(day, minutes, 9 * 60, 17 * 60 + 30, null, null, 'CET');
  }
  if (tz === 'Asia/Tokyo') {
    return evalEquitySession(day, minutes, 9 * 60, 15 * 60 + 30, null, null, 'JST');
  }
  if (tz === 'Asia/Hong_Kong') {
    return evalEquitySession(day, minutes, 9 * 60 + 30, 16 * 60, null, null, 'HKT');
  }

  // Default: NYSE / NASDAQ (04:00-09:30 pre, 09:30-16:00 regular, 16:00-20:00 post ET)
  return evalEquitySession(day, minutes, 9 * 60 + 30, 16 * 60, 4 * 60, 20 * 60, 'ET');
}
