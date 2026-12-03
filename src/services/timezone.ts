// Comprehensive timezone utility and catalog for TradingView charts
// Supports native browser Intl.DateTimeFormat (accurate DST and offsets)

export interface TimezoneItem {
  id: string; // Stored identifier e.g. 'UTC', 'Asia/Kolkata', 'America/New_York'
  city: string; // Primary city e.g. 'Kolkata'
  label: string; // Human display label e.g. 'Kolkata (UTC+5:30)'
  region: string; // Grouping category e.g. 'Asia & Middle East'
  iana: string; // Standard IANA timeZone string for Intl
  keywords: string; // Search keywords e.g. 'india mumbai delhi ist +5:30'
}

export const TIMEZONE_LIST: TimezoneItem[] = [
  // Quick & Common
  {
    id: 'UTC',
    city: 'UTC',
    label: 'UTC (Coordinated Universal Time)',
    region: 'Universal',
    iana: 'UTC',
    keywords: 'utc universal gmt coordinated zulu 0 +0',
  },
  {
    id: 'Local',
    city: 'Local Time',
    label: 'Local (Browser Time)',
    region: 'Universal',
    iana: 'Local',
    keywords: 'local browser system my time',
  },

  // Americas
  {
    id: 'America/New_York',
    city: 'New York',
    label: 'New York / Toronto',
    region: 'Americas',
    iana: 'America/New_York',
    keywords: 'new york toronto us usa est edt nasdaq nyse wall street -5 -4',
  },
  {
    id: 'America/Chicago',
    city: 'Chicago',
    label: 'Chicago (CST)',
    region: 'Americas',
    iana: 'America/Chicago',
    keywords: 'chicago cme cst cdt us usa -6 -5',
  },
  {
    id: 'America/Denver',
    city: 'Denver',
    label: 'Denver / Phoenix (MST)',
    region: 'Americas',
    iana: 'America/Denver',
    keywords: 'denver phoenix mountain mst mdt -7',
  },
  {
    id: 'America/Los_Angeles',
    city: 'Los Angeles',
    label: 'Los Angeles / Vancouver (PST)',
    region: 'Americas',
    iana: 'America/Los_Angeles',
    keywords: 'los angeles vancouver san francisco pst pdt silicon valley -8 -7',
  },
  {
    id: 'America/Anchorage',
    city: 'Anchorage',
    label: 'Anchorage (AKST)',
    region: 'Americas',
    iana: 'America/Anchorage',
    keywords: 'anchorage alaska akst -9',
  },
  {
    id: 'Pacific/Honolulu',
    city: 'Honolulu',
    label: 'Honolulu (HST)',
    region: 'Americas',
    iana: 'Pacific/Honolulu',
    keywords: 'honolulu hawaii hst -10',
  },
  {
    id: 'America/Sao_Paulo',
    city: 'Sao Paulo',
    label: 'Sao Paulo (BRT)',
    region: 'Americas',
    iana: 'America/Sao_Paulo',
    keywords: 'sao paulo brazil brt b3 -3',
  },
  {
    id: 'America/Buenos_Aires',
    city: 'Buenos Aires',
    label: 'Buenos Aires (ART)',
    region: 'Americas',
    iana: 'America/Buenos_Aires',
    keywords: 'buenos aires argentina art -3',
  },
  {
    id: 'America/Mexico_City',
    city: 'Mexico City',
    label: 'Mexico City (CST)',
    region: 'Americas',
    iana: 'America/Mexico_City',
    keywords: 'mexico city cst -6',
  },
  {
    id: 'America/Bogota',
    city: 'Bogota',
    label: 'Bogota / Lima (COT)',
    region: 'Americas',
    iana: 'America/Bogota',
    keywords: 'bogota colombia lima peru cot -5',
  },

  // Europe & Africa
  {
    id: 'Europe/London',
    city: 'London',
    label: 'London / Dublin (GMT/BST)',
    region: 'Europe & Africa',
    iana: 'Europe/London',
    keywords: 'london dublin uk britain gmt bst lse 0 +1',
  },
  {
    id: 'Europe/Paris',
    city: 'Paris / Frankfurt',
    label: 'Frankfurt / Paris / Berlin / Rome (CET)',
    region: 'Europe & Africa',
    iana: 'Europe/Paris',
    keywords: 'paris frankfurt berlin rome madrid amsterdam zurich cet cest euronext dax +1 +2',
  },
  {
    id: 'Europe/Warsaw',
    city: 'Warsaw',
    label: 'Warsaw (CET)',
    region: 'Europe & Africa',
    iana: 'Europe/Warsaw',
    keywords: 'warsaw poland cet +1 +2',
  },
  {
    id: 'Europe/Athens',
    city: 'Athens',
    label: 'Athens / Helsinki / Kyiv (EET)',
    region: 'Europe & Africa',
    iana: 'Europe/Athens',
    keywords: 'athens helsinki kyiv bucharest eet eest +2 +3',
  },
  {
    id: 'Europe/Moscow',
    city: 'Moscow',
    label: 'Moscow (MSK)',
    region: 'Europe & Africa',
    iana: 'Europe/Moscow',
    keywords: 'moscow russia msk moex +3',
  },
  {
    id: 'Europe/Istanbul',
    city: 'Istanbul',
    label: 'Istanbul (TRT)',
    region: 'Europe & Africa',
    iana: 'Europe/Istanbul',
    keywords: 'istanbul turkey bist trt +3',
  },
  {
    id: 'Africa/Cairo',
    city: 'Cairo',
    label: 'Cairo (EEST)',
    region: 'Europe & Africa',
    iana: 'Africa/Cairo',
    keywords: 'cairo egypt +2 +3',
  },
  {
    id: 'Africa/Johannesburg',
    city: 'Johannesburg',
    label: 'Johannesburg (SAST)',
    region: 'Europe & Africa',
    iana: 'Africa/Johannesburg',
    keywords: 'johannesburg south africa jse sast +2',
  },
  {
    id: 'Africa/Lagos',
    city: 'Lagos',
    label: 'Lagos (WAT)',
    region: 'Europe & Africa',
    iana: 'Africa/Lagos',
    keywords: 'lagos nigeria wat +1',
  },

  // Asia & Middle East
  {
    id: 'Asia/Dubai',
    city: 'Dubai',
    label: 'Dubai / Abu Dhabi (GST)',
    region: 'Asia & Middle East',
    iana: 'Asia/Dubai',
    keywords: 'dubai abu dhabi uae gulf gst dfm adx +4',
  },
  {
    id: 'Asia/Riyadh',
    city: 'Riyadh',
    label: 'Riyadh (AST)',
    region: 'Asia & Middle East',
    iana: 'Asia/Riyadh',
    keywords: 'riyadh saudi arabia tadawul ast +3',
  },
  {
    id: 'Asia/Tehran',
    city: 'Tehran',
    label: 'Tehran (IRST)',
    region: 'Asia & Middle East',
    iana: 'Asia/Tehran',
    keywords: 'tehran iran irst +3:30',
  },
  {
    id: 'Asia/Kolkata',
    city: 'Kolkata',
    label: 'Kolkata / Mumbai / Delhi (IST)',
    region: 'Asia & Middle East',
    iana: 'Asia/Kolkata',
    keywords: 'kolkata mumbai delhi india ist nse bse +5:30 +530',
  },
  {
    id: 'Asia/Karachi',
    city: 'Karachi',
    label: 'Karachi (PKT)',
    region: 'Asia & Middle East',
    iana: 'Asia/Karachi',
    keywords: 'karachi pakistan pkt psx +5',
  },
  {
    id: 'Asia/Dhaka',
    city: 'Dhaka',
    label: 'Dhaka (BST)',
    region: 'Asia & Middle East',
    iana: 'Asia/Dhaka',
    keywords: 'dhaka bangladesh bst dse +6',
  },
  {
    id: 'Asia/Bangkok',
    city: 'Bangkok',
    label: 'Bangkok / Jakarta / Hanoi (ICT)',
    region: 'Asia & Middle East',
    iana: 'Asia/Bangkok',
    keywords: 'bangkok jakarta hanoi thailand indonesia vietnam ict set idx +7',
  },
  {
    id: 'Asia/Singapore',
    city: 'Singapore',
    label: 'Singapore / Kuala Lumpur (SGT)',
    region: 'Asia & Middle East',
    iana: 'Asia/Singapore',
    keywords: 'singapore kuala lumpur sgt sgx bursa +8',
  },
  {
    id: 'Asia/Hong_Kong',
    city: 'Hong Kong',
    label: 'Hong Kong (HKT)',
    region: 'Asia & Middle East',
    iana: 'Asia/Hong_Kong',
    keywords: 'hong kong hkt hkex +8',
  },
  {
    id: 'Asia/Shanghai',
    city: 'Shanghai',
    label: 'Shanghai / Beijing (CST)',
    region: 'Asia & Middle East',
    iana: 'Asia/Shanghai',
    keywords: 'shanghai beijing china sse szse cst +8',
  },
  {
    id: 'Asia/Tokyo',
    city: 'Tokyo',
    label: 'Tokyo / Seoul (JST/KST)',
    region: 'Asia & Middle East',
    iana: 'Asia/Tokyo',
    keywords: 'tokyo seoul japan korea jst kst tse krx +9',
  },

  // Australia & Pacific
  {
    id: 'Australia/Perth',
    city: 'Perth',
    label: 'Perth (AWST)',
    region: 'Australia & Pacific',
    iana: 'Australia/Perth',
    keywords: 'perth western australia awst +8',
  },
  {
    id: 'Australia/Adelaide',
    city: 'Adelaide',
    label: 'Adelaide (ACST)',
    region: 'Australia & Pacific',
    iana: 'Australia/Adelaide',
    keywords: 'adelaide south australia acst +9:30 +10:30',
  },
  {
    id: 'Australia/Sydney',
    city: 'Sydney',
    label: 'Sydney / Melbourne (AEST/AEDT)',
    region: 'Australia & Pacific',
    iana: 'Australia/Sydney',
    keywords: 'sydney melbourne brisbane australia aest aedt asx +10 +11',
  },
  {
    id: 'Pacific/Auckland',
    city: 'Auckland',
    label: 'Auckland / Wellington (NZST/NZDT)',
    region: 'Australia & Pacific',
    iana: 'Pacific/Auckland',
    keywords: 'auckland wellington new zealand nzst nzdt nzx +12 +13',
  },
];

/**
 * Resolves any custom stored timezone string into a valid IANA timezone identifier
 */
export function getCleanIanaTimezone(tzSetting?: string): string {
  if (!tzSetting || tzSetting === 'UTC' || tzSetting === 'Exchange') return 'UTC';
  if (tzSetting === 'Local') {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    } catch {
      return 'UTC';
    }
  }

  // Check if it directly matches an item in our list
  const found = TIMEZONE_LIST.find((item) => item.id === tzSetting || item.iana === tzSetting);
  if (found) {
    if (found.iana === 'Local') {
      try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      } catch {
        return 'UTC';
      }
    }
    return found.iana;
  }

  // Handle format like 'America/New_York (EST)'
  const firstWord = tzSetting.split(' ')[0].trim();
  try {
    Intl.DateTimeFormat(undefined, { timeZone: firstWord });
    return firstWord;
  } catch {
    return 'UTC';
  }
}

/**
 * Returns formatted live time and current UTC offset for a given timezone
 */
export function formatLiveTime(iana: string, date: Date = new Date()): {
  timeStr: string;
  offsetStr: string;
  shortTz: string;
} {
  try {
    const timeStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: iana,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);

    const offsetPart = new Intl.DateTimeFormat('en-US', {
      timeZone: iana,
      timeZoneName: 'shortOffset',
    }).format(date);

    const match = offsetPart.match(/GMT([+-]\d+(?::\d+)?)/);
    const offsetStr = match ? 'UTC' + match[1] : 'UTC';

    return { timeStr, offsetStr, shortTz: offsetStr };
  } catch {
    return {
      timeStr: date.toUTCString().slice(17, 25),
      offsetStr: 'UTC',
      shortTz: 'UTC',
    };
  }
}

/**
 * Custom tickMarkFormatter for Lightweight Charts horizontal time scale
 */
export function formatChartTickMark(
  time: any,
  tickMarkType: number,
  iana: string
): string | null {
  try {
    let date: Date;
    if (typeof time === 'number') {
      date = new Date(time * 1000);
    } else if (time && typeof time === 'object' && 'year' in time) {
      date = new Date(Date.UTC(time.year, time.month - 1, time.day));
    } else if (typeof time === 'string') {
      date = new Date(time);
    } else {
      return null;
    }

    if (isNaN(date.getTime())) return null;

    if (tickMarkType === 0) {
      // Year
      return new Intl.DateTimeFormat('en-US', { timeZone: iana, year: 'numeric' }).format(date);
    } else if (tickMarkType === 1) {
      // Month
      return new Intl.DateTimeFormat('en-US', { timeZone: iana, month: 'short' }).format(date);
    } else if (tickMarkType === 2) {
      // Day of Month
      return new Intl.DateTimeFormat('en-US', { timeZone: iana, day: 'numeric' }).format(date);
    } else if (tickMarkType === 3) {
      // Time (HH:mm)
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: iana,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(date);
    } else if (tickMarkType === 4) {
      // Time with seconds (HH:mm:ss)
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: iana,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).format(date);
    }
  } catch {
    // fallback
  }
  return null;
}

/**
 * Custom timeFormatter for Lightweight Charts crosshair time scale label
 */
export function formatChartCrosshairTime(
  time: any,
  iana: string,
  timeframe?: string
): string {
  try {
    let date: Date;
    if (typeof time === 'number') {
      date = new Date(time * 1000);
    } else if (time && typeof time === 'object' && 'year' in time) {
      date = new Date(Date.UTC(time.year, time.month - 1, time.day));
    } else if (typeof time === 'string') {
      date = new Date(time);
    } else {
      return String(time);
    }

    if (isNaN(date.getTime())) return String(time);

    const isDailyOrAbove = timeframe === '1D' || timeframe === '1W' || timeframe === '1M';
    const d = new Intl.DateTimeFormat('en-GB', { timeZone: iana, day: 'numeric' }).format(date);
    const m = new Intl.DateTimeFormat('en-GB', { timeZone: iana, month: 'short' }).format(date);
    const y = new Intl.DateTimeFormat('en-GB', { timeZone: iana, year: '2-digit' }).format(date);

    if (isDailyOrAbove) {
      return `${d} ${m} '${y}`;
    }

    const t = new Intl.DateTimeFormat('en-GB', {
      timeZone: iana,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);

    return `${d} ${m} '${y}  ${t}`;
  } catch {
    return String(time);
  }
}
