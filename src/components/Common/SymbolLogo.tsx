import React, { useState, useEffect } from 'react';
import { MarketSymbol } from '../../types';

interface SymbolLogoProps {
  symbol: Pick<MarketSymbol, 'symbol' | 'category' | 'baseAsset' | 'quoteAsset' | 'name'>;
  size?: number;
}

const STOCK_DOMAINS: Record<string, string> = {
  AAPL: 'apple.com',
  MSFT: 'microsoft.com',
  GOOGL: 'abc.xyz',
  GOOG: 'abc.xyz',
  AMZN: 'amazon.com',
  NVDA: 'nvidia.com',
  META: 'meta.com',
  TSLA: 'tesla.com',
  AMD: 'amd.com',
  INTC: 'intel.com',
  NFLX: 'netflix.com',
  AVGO: 'broadcom.com',
  CRM: 'salesforce.com',
  ORCL: 'oracle.com',
  ADBE: 'adobe.com',
  PYPL: 'paypal.com',
  UBER: 'uber.com',
  COIN: 'coinbase.com',
  PLTR: 'palantir.com',
  SHOP: 'shopify.com',
  SQ: 'block.xyz',
  XYZ: 'block.xyz',
  SNOW: 'snowflake.com',
  NET: 'cloudflare.com',
  CRWD: 'crowdstrike.com',
  BA: 'boeing.com',
  DIS: 'disney.com',
  NKE: 'nike.com',
  SBUX: 'starbucks.com',
  MCD: 'mcdonalds.com',
  KO: 'coca-cola.com',
  PEP: 'pepsico.com',
  WMT: 'walmart.com',
  COST: 'costco.com',
  HD: 'homedepot.com',
  JPM: 'jpmorganchase.com',
  BAC: 'bankofamerica.com',
  GS: 'goldmansachs.com',
  MS: 'morganstanley.com',
  V: 'visa.com',
  MA: 'mastercard.com',
  JNJ: 'jnj.com',
  PFE: 'pfizer.com',
  UNH: 'unitedhealthgroup.com',
  LLY: 'lilly.com',
  XOM: 'exxonmobil.com',
  CVX: 'chevron.com',
  TSM: 'tsmc.com',
  ASML: 'asml.com',
  BABA: 'alibaba.com',
  ARM: 'arm.com',
  MU: 'micron.com',
  QCOM: 'qualcomm.com',
  TXN: 'ti.com',
  IBM: 'ibm.com',
  CSCO: 'cisco.com',
  PANW: 'paloaltonetworks.com',
  ABNB: 'airbnb.com',
  SPOT: 'spotify.com',
  SNAP: 'snap.com',
  RBLX: 'roblox.com',
  HOOD: 'robinhood.com',
  MSTR: 'strategy.com',
  SPY: 'ssga.com',
  QQQ: 'invesco.com',
  IWM: 'ishares.com',
  DIA: 'ssga.com',
  // Indian NSE/BSE Equities
  RELIANCE: 'ril.com',
  TCS: 'tcs.com',
  HDFCBANK: 'hdfcbank.com',
  INFY: 'infosys.com',
  ICICIBANK: 'icicibank.com',
  SBIN: 'sbi.co.in',
  BHARTIARTL: 'airtel.in',
  ITC: 'itcportal.com',
  WIPRO: 'wipro.com',
  TATAMOTORS: 'tatamotors.com',
  TATASTEEL: 'tatasteel.com',
  LT: 'larsentoubro.com',
  AXISBANK: 'axisbank.com',
  KOTAKBANK: 'kotak.com',
  MARUTI: 'marutisuzuki.com',
  SUNPHARMA: 'sunpharma.com',
  ASIANPAINT: 'asianpaints.com',
  HCLTECH: 'hcltech.com',
  BAJFINANCE: 'bajajfinserv.in',
  ADANIENT: 'adani.com',
  ADANIPORTS: 'adaniports.com',
  ZOMATO: 'zomato.com',
  ETERNAL: 'zomato.com',
  // World Stocks (UK, EU, JP, HK, KR, TW, AU, SG, CA, BR, SA)
  AZN: 'astrazeneca.com',
  SHEL: 'shell.com',
  HSBA: 'hsbc.com',
  ULVR: 'unilever.com',
  BP: 'bp.com',
  RIO: 'riotinto.com',
  BARC: 'barclays.com',
  SAP: 'sap.com',
  SIE: 'siemens.com',
  ALV: 'allianz.com',
  DTE: 'telekom.com',
  BMW: 'bmw.com',
  ADS: 'adidas.com',
  MC: 'lvmh.com',
  OR: 'loreal.com',
  TTE: 'totalenergies.com',
  AIR: 'airbus.com',
  NESN: 'nestle.com',
  ROG: 'roche.com',
  NOVN: 'novartis.com',
  '7203': 'toyota-global.com',
  '6758': 'sony.com',
  '9984': 'group.softbank',
  '8035': 'tel.com',
  '6861': 'keyence.com',
  '0700': 'tencent.com',
  '9988': 'alibabagroup.com',
  '3690': 'meituan.com',
  '005930': 'samsung.com',
  '000660': 'skhynix.com',
  '2330': 'tsmc.com',
  BHP: 'bhp.com',
  CBA: 'commbank.com.au',
  CSL: 'csl.com',
  D05: 'dbs.com',
  RY: 'rbc.com',
  PETR4: 'petrobras.com.br',
  VALE3: 'vale.com',
  '2222': 'aramco.com',
  TITAN: 'titan.co.in',
  ULTRACEMCO: 'ultratechcement.com',
  NTPC: 'ntpc.co.in',
  ONGC: 'ongcindia.com',
  POWERGRID: 'powergrid.in',
  HINDUNILVR: 'hul.co.in',
  M_M: 'mahindra.com',
};

const CURRENCY_COUNTRY: Record<string, string> = {
  USD: 'us',
  EUR: 'eu',
  GBP: 'gb',
  JPY: 'jp',
  AUD: 'au',
  CAD: 'ca',
  CHF: 'ch',
  NZD: 'nz',
  INR: 'in',
  CNY: 'cn',
  CNH: 'cn',
  HKD: 'hk',
  SGD: 'sg',
  KRW: 'kr',
  MXN: 'mx',
  BRL: 'br',
  ZAR: 'za',
  TRY: 'tr',
  SEK: 'se',
  NOK: 'no',
  DKK: 'dk',
  PLN: 'pl',
  THB: 'th',
  IDR: 'id',
  SAR: 'sa',
  AED: 'ae',
};

const BADGE_COLORS = [
  '#f7931a',
  '#2962ff',
  '#089981',
  '#ab47bc',
  '#00bcd4',
  '#e91e63',
  '#ff9800',
  '#26a69a',
  '#5c6bc0',
];

function getBadgeColor(sym: string): string {
  let hash = 0;
  for (let i = 0; i < sym.length; i++) hash = sym.charCodeAt(i) + ((hash << 5) - hash);
  return BADGE_COLORS[Math.abs(hash) % BADGE_COLORS.length];
}

function getCleanBase(symbol: Pick<MarketSymbol, 'symbol' | 'baseAsset'>): string {
  const raw = (symbol.baseAsset || symbol.symbol).toUpperCase();
  return raw
    .replace(/\.(D|NS|BO|L|TO|AX|HK|DE|PA)$/i, '')
    .replace(/(USDT|USDC|BUSD|USD|PERP|\.P)$/i, '')
    .replace(/[^A-Z0-9]/gi, '')
    .toUpperCase();
}

function getImageUrls(symbol: Pick<MarketSymbol, 'symbol' | 'category' | 'baseAsset' | 'quoteAsset'>): string[] {
  const raw = symbol.symbol.toUpperCase();
  const cleanTicker = raw.replace(/\.(NS|BO|L|TO|AX|HK|DE|PA)$/i, '').replace(/=.*$/, '');
  const base = getCleanBase(symbol);

  if (symbol.category === 'crypto' || symbol.category === 'perps') {
    const coin = base.toLowerCase();
    return [
      `https://assets.coincap.io/assets/icons/${coin}@2x.png`,
      `https://cdn.jsdelivr.net/gh/spothq/cryptocurrency-icons@master/128/color/${coin}.png`,
      `https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/${coin}.png`,
    ];
  }

  if (symbol.category === 'stocks') {
    const domain = STOCK_DOMAINS[cleanTicker] || STOCK_DOMAINS[base];
    if (domain) {
      return [
        `https://logo.clearbit.com/${domain}?size=64`,
        `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
      ];
    }
    return [];
  }

  return [];
}

function getIndexOrMacroCountry(rawSym: string): string | null {
  const s = rawSym.toUpperCase();
  if (/^(SPX|SPY|NDX|QQQ|DJI|DIA|RUT|IWM|VIX|DXY|US\d+Y|FED|USCPI|USGDP|NFP)/.test(s)) return 'us';
  if (/^(NIFTY|BANKNIFTY|SENSEX|INDIA|IN\d+Y)/.test(s)) return 'in';
  if (/^(FTSE|UKX|UK\d+Y)/.test(s)) return 'gb';
  if (/^(DAX|DE\d+Y)/.test(s)) return 'de';
  if (/^(CAC|FR\d+Y)/.test(s)) return 'fr';
  if (/^(N225|NI225|JP\d+Y)/.test(s)) return 'jp';
  if (/^(HSI|HK\d+Y)/.test(s)) return 'hk';
  if (/^(ASX|XJO|AU\d+Y)/.test(s)) return 'au';
  if (/^(EU|SX5E|STOXX)/.test(s)) return 'eu';
  return null;
}

export const SymbolLogo: React.FC<SymbolLogoProps> = ({ symbol, size = 28 }) => {
  const urls = getImageUrls(symbol);
  const [urlIdx, setUrlIdx] = useState(0);

  useEffect(() => {
    setUrlIdx(0);
  }, [symbol.symbol, symbol.category]);

  const raw = symbol.symbol.toUpperCase();

  // CRYPTOCAP Market Cap Indices (TOTAL, TOTAL2, TOTAL3, OTHERS, OTHERS.D, STABLE.C.D)
  if (/^(TOTAL2?|TOTAL3|OTHERS(\.D)?|STABLE\.C\.D)$/.test(raw)) {
    const badgeLabel =
      raw === 'TOTAL'
        ? 'T'
        : raw === 'TOTAL2'
        ? 'T2'
        : raw === 'TOTAL3'
        ? 'T3'
        : raw.startsWith('STABLE')
        ? '$%'
        : 'Σ';
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #2962ff 0%, #1e40af 100%)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: Math.max(9, Math.round(size * 0.36)),
          fontWeight: 800,
          color: '#ffffff',
          flexShrink: 0,
          border: '1px solid rgba(255,255,255,0.2)',
        }}
      >
        {badgeLabel}
      </div>
    );
  }

  // Crypto & Stock remote logo with cascading fallback
  if (urls.length > 0 && urlIdx < urls.length) {
    const isDom = raw.endsWith('.D');
    const imgEl = (
      <img
        src={urls[urlIdx]}
        alt={symbol.symbol}
        onError={() => setUrlIdx((prev) => prev + 1)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          backgroundColor: '#1e222d',
          flexShrink: 0,
        }}
      />
    );
    if (isDom) {
      const badgeSize = Math.max(11, Math.round(size * 0.44));
      return (
        <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
          {imgEl}
          <span
            style={{
              position: 'absolute',
              right: -2,
              bottom: -2,
              minWidth: badgeSize,
              height: badgeSize,
              padding: '0 2px',
              borderRadius: '9999px',
              backgroundColor: '#2962ff',
              color: '#ffffff',
              fontSize: Math.max(7, Math.round(size * 0.25)),
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1.5px solid #131722',
              lineHeight: 1,
            }}
          >
            .D
          </span>
        </div>
      );
    }
    return imgEl;
  }

  // Forex dual overlapping flags (or XAU/XAG precious metals)
  if (symbol.category === 'forex' && raw.length >= 6) {
    const baseCcy = (symbol.baseAsset || raw.slice(0, 3)).toUpperCase();
    const quoteCcy = (symbol.quoteAsset || raw.slice(3, 6)).toUpperCase();
    const baseCc = CURRENCY_COUNTRY[baseCcy];
    const quoteCc = CURRENCY_COUNTRY[quoteCcy];

    if (baseCcy === 'XAU' || baseCcy === 'XAG') {
      const isGold = baseCcy === 'XAU';
      return (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: isGold
              ? 'linear-gradient(135deg, #f7c948 0%, #c98b00 100%)'
              : 'linear-gradient(135deg, #e0e6ed 0%, #8d99ae 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.max(8, Math.round(size * 0.34)),
            fontWeight: 800,
            color: '#111',
            flexShrink: 0,
            border: '1px solid rgba(255,255,255,0.2)',
          }}
        >
          {isGold ? 'Au' : 'Ag'}
        </div>
      );
    }

    if (baseCc && quoteCc) {
      const flagSize = Math.round(size * 0.66);
      return (
        <div
          style={{
            position: 'relative',
            width: size,
            height: size,
            flexShrink: 0,
          }}
        >
          <img
            src={`https://flagcdn.com/w40/${quoteCc}.png`}
            alt={quoteCcy}
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              width: flagSize,
              height: flagSize,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '1px solid #0b0e14',
            }}
          />
          <img
            src={`https://flagcdn.com/w40/${baseCc}.png`}
            alt={baseCcy}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: flagSize,
              height: flagSize,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '1.5px solid #0b0e14',
            }}
          />
        </div>
      );
    }
  }

  // Indices / Bonds / Economy country flag
  if (symbol.category === 'indices' || symbol.category === 'bonds' || symbol.category === 'economy') {
    const cc = getIndexOrMacroCountry(raw);
    if (cc) {
      return (
        <img
          src={`https://flagcdn.com/w40/${cc}.png`}
          alt={symbol.symbol}
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            objectFit: 'cover',
            flexShrink: 0,
            border: '1px solid rgba(255,255,255,0.14)',
          }}
        />
      );
    }
  }

  // Futures / Commodities icons
  if (symbol.category === 'futures') {
    const isOil = /^(CL|WTI|BRENT|BZ|USO)/.test(raw);
    const isGold = /^(GC|GOLD)/.test(raw);
    const isSilver = /^(SI|SILVER)/.test(raw);
    const isGas = /^(NG|GAS)/.test(raw);
    if (isGold || isSilver) {
      return (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: isGold
              ? 'linear-gradient(135deg, #f7c948 0%, #c98b00 100%)'
              : 'linear-gradient(135deg, #e0e6ed 0%, #8d99ae 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.max(8, Math.round(size * 0.34)),
            fontWeight: 800,
            color: '#111',
            flexShrink: 0,
          }}
        >
          {isGold ? 'Au' : 'Ag'}
        </div>
      );
    }
    if (isOil || isGas) {
      return (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: isOil
              ? 'linear-gradient(135deg, #2b2d42 0%, #11131c 100%)'
              : 'linear-gradient(135deg, #ff7b00 0%, #d90429 100%)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: Math.max(8, Math.round(size * 0.34)),
            fontWeight: 800,
            color: '#fff',
            flexShrink: 0,
            border: '1px solid rgba(255,255,255,0.16)',
          }}
        >
          {isOil ? 'OIL' : 'NG'}
        </div>
      );
    }
  }

  // Fallback crisp monogram badge
  const label = raw.replace(/\.(NS|BO)$/i, '').replace(/[^A-Z0-9]/g, '').slice(0, 2) || 'TV';
  return (
    <div
      className="tv-watchlist-badge"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.36)),
        backgroundColor: getBadgeColor(symbol.symbol),
      }}
    >
      {label}
    </div>
  );
};

const EXCHANGE_DOMAINS: Record<string, { domain: string; color: string; short: string }> = {
  BINANCE: { domain: 'binance.com', color: '#F0B90B', short: 'BN' },
  'BINANCE FUTURES': { domain: 'binance.com', color: '#F0B90B', short: 'BF' },
  BINGX: { domain: 'bingx.com', color: '#2354E6', short: 'BX' },
  BYBIT: { domain: 'bybit.com', color: '#F7A600', short: 'BB' },
  OKX: { domain: 'okx.com', color: '#111111', short: 'OK' },
  BITGET: { domain: 'bitget.com', color: '#00F0FF', short: 'BG' },
  MEXC: { domain: 'mexc.com', color: '#2EBD85', short: 'MX' },
  BITUNIX: { domain: 'bitunix.com', color: '#65A30D', short: 'BU' },
  BLOFIN: { domain: 'blofin.com', color: '#F97316', short: 'BL' },
  KCEX: { domain: 'kcex.com', color: '#EAB308', short: 'KC' },
  PHEMEX: { domain: 'phemex.com', color: '#10B981', short: 'PH' },
  GATEIO: { domain: 'gate.io', color: '#E11D48', short: 'GT' },
  KUCOIN: { domain: 'kucoin.com', color: '#24AE8F', short: 'KC' },
  COINBASE: { domain: 'coinbase.com', color: '#0052FF', short: 'CB' },
  KRAKEN: { domain: 'kraken.com', color: '#5741D9', short: 'KR' },
  BITSTAMP: { domain: 'bitstamp.net', color: '#16A34A', short: 'BS' },
  OANDA: { domain: 'oanda.com', color: '#00B050', short: 'OA' },
  FXCM: { domain: 'fxcm.com', color: '#1D4ED8', short: 'FX' },
  FOREXCOM: { domain: 'forex.com', color: '#0F766E', short: 'FC' },
  PEPPERSTONE: { domain: 'pepperstone.com', color: '#DC2626', short: 'PP' },
  SAXO: { domain: 'home.saxo', color: '#1E40AF', short: 'SX' },
  FX_IDC: { domain: 'ice.com', color: '#2563EB', short: 'FX' },
  NASDAQ: { domain: 'nasdaq.com', color: '#0096D6', short: 'NQ' },
  NYSE: { domain: 'nyse.com', color: '#0A2540', short: 'NY' },
  AMEX: { domain: 'nyse.com', color: '#0369A1', short: 'AX' },
  NSE: { domain: 'nseindia.com', color: '#E11D48', short: 'NS' },
  BSE: { domain: 'bseindia.com', color: '#DC2626', short: 'BS' },
  LSE: { domain: 'londonstockexchange.com', color: '#1E3A8A', short: 'LS' },
  XETR: { domain: 'xetra.com', color: '#0284C7', short: 'XE' },
  EURONEXT: { domain: 'euronext.com', color: '#0F766E', short: 'EN' },
  SIX: { domain: 'six-group.com', color: '#DC2626', short: 'SX' },
  TSE: { domain: 'jpx.co.jp', color: '#B91C1C', short: 'JP' },
  HKEX: { domain: 'hkex.com.hk', color: '#0369A1', short: 'HK' },
  KRX: { domain: 'krx.co.kr', color: '#1D4ED8', short: 'KR' },
  TWSE: { domain: 'twse.com.tw', color: '#0D9488', short: 'TW' },
  ASX: { domain: 'asx.com.au', color: '#0284C7', short: 'AU' },
  SGX: { domain: 'sgx.com', color: '#1E40AF', short: 'SG' },
  TSX: { domain: 'tsx.com', color: '#DC2626', short: 'CA' },
  BMFBOVESPA: { domain: 'b3.com.br', color: '#1D4ED8', short: 'B3' },
  TADAWUL: { domain: 'saudiexchange.sa', color: '#15803D', short: 'SA' },
  SP: { domain: 'spglobal.com', color: '#CC0000', short: 'SP' },
  DJ: { domain: 'spglobal.com', color: '#111827', short: 'DJ' },
  TVC: { domain: 'tradingview.com', color: '#2962FF', short: 'TV' },
  CRYPTOCAP: { domain: 'tradingview.com', color: '#F59E0B', short: 'CC' },
  CME: { domain: 'cmegroup.com', color: '#0284C7', short: 'CM' },
  COMEX: { domain: 'cmegroup.com', color: '#0284C7', short: 'CX' },
  NYMEX: { domain: 'cmegroup.com', color: '#0369A1', short: 'NM' },
  CBOT: { domain: 'cmegroup.com', color: '#1D4ED8', short: 'CB' },
  ICE: { domain: 'ice.com', color: '#0F172A', short: 'IC' },
  EUREX: { domain: 'eurex.com', color: '#0369A1', short: 'EU' },
  MCX: { domain: 'mcxindia.com', color: '#B45309', short: 'MC' },
  CBOE: { domain: 'cboe.com', color: '#2563EB', short: 'CO' },
  ECONOMICS: { domain: 'tradingeconomics.com', color: '#4B5563', short: 'EC' },
  FRED: { domain: 'stlouisfed.org', color: '#1E3A8A', short: 'FR' },
};

export const ExchangeLogo: React.FC<{ exchange: string; size?: number }> = ({ exchange, size = 14 }) => {
  const [failed, setFailed] = useState(false);
  const key = (exchange || '').toUpperCase().trim();
  const meta = EXCHANGE_DOMAINS[key];

  useEffect(() => {
    setFailed(false);
  }, [exchange]);

  if (meta && !failed) {
    return (
      <img
        src={`https://www.google.com/s2/favicons?domain=${meta.domain}&sz=32`}
        alt={exchange}
        onError={() => setFailed(true)}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          backgroundColor: '#1e222d',
        }}
      />
    );
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        borderRadius: '50%',
        backgroundColor: meta?.color || '#4b5563',
        color: '#ffffff',
        fontSize: Math.max(7, Math.round(size * 0.48)),
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {meta?.short || key.slice(0, 2) || 'EX'}
    </span>
  );
};
