import { MarketSymbol } from '../types';

export interface MarketSessionInfo {
  status: 'open' | 'pre' | 'post' | 'closed';
  label: string;
  color: string;
  detail: string;
  is24x7: boolean;
}

function getNewYorkTimeParts(now: Date): { day: number; minutes: number } {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const wd = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
  const hr = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10) % 24;
  const min = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
  const dayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return { day: dayMap[wd] ?? 1, minutes: hr * 60 + min };
}

export function getMarketSessionStatus(symbol: MarketSymbol, now: Date = new Date()): MarketSessionInfo {
  const cat = symbol.category;
  if (cat === 'crypto' || cat === 'perps' || symbol.exchange === 'CRYPTOCAP') {
    return {
      status: 'open',
      label: 'Market Open',
      color: '#089981',
      detail: '24/7 Continuous Trading',
      is24x7: true,
    };
  }

  const { day, minutes } = getNewYorkTimeParts(now);

  if (cat === 'forex') {
    // Forex: Sun 17:00 ET to Fri 17:00 ET
    const isClosed =
      day === 6 ||
      (day === 0 && minutes < 17 * 60) ||
      (day === 5 && minutes >= 17 * 60);
    return isClosed
      ? {
          status: 'closed',
          label: 'Market Closed',
          color: '#787b86',
          detail: 'Opens Sun 17:00 ET',
          is24x7: false,
        }
      : {
          status: 'open',
          label: 'Market Open',
          color: '#089981',
          detail: '24/5 Forex Session (Closes Fri 17:00 ET)',
          is24x7: false,
        };
  }

  // Stocks, Indices, Futures, Bonds, Economy -> NYSE/NASDAQ ET hours
  const isWeekday = day >= 1 && day <= 5;
  if (!isWeekday) {
    return {
      status: 'closed',
      label: 'Market Closed',
      color: '#787b86',
      detail: 'Weekend • Opens Mon 09:30 ET',
      is24x7: false,
    };
  }

  if (minutes >= 9 * 60 + 30 && minutes < 16 * 60) {
    return {
      status: 'open',
      label: 'Market Open',
      color: '#089981',
      detail: 'Regular Session (09:30 – 16:00 ET)',
      is24x7: false,
    };
  }
  if (minutes >= 4 * 60 && minutes < 9 * 60 + 30) {
    return {
      status: 'pre',
      label: 'Pre-Market',
      color: '#ff9800',
      detail: 'Pre-Market (04:00 – 09:30 ET)',
      is24x7: false,
    };
  }
  if (minutes >= 16 * 60 && minutes < 20 * 60) {
    return {
      status: 'post',
      label: 'Post-Market',
      color: '#2962ff',
      detail: 'Extended Hours (16:00 – 20:00 ET)',
      is24x7: false,
    };
  }

  return {
    status: 'closed',
    label: 'Market Closed',
    color: '#787b86',
    detail: 'After Hours • Regular 09:30 – 16:00 ET',
    is24x7: false,
  };
}
