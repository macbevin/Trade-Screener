import React, { useEffect, useState, useCallback } from 'react';
import { ExternalLink, Newspaper, RefreshCw } from 'lucide-react';
import { MarketSymbol } from '../../types';

interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: number;
  sentiment: 'bullish' | 'bearish' | 'neutral';
}

interface MarketNewsProps {
  symbol?: MarketSymbol;
}

const BULLISH_WORDS = /\b(surge|surges|soar|soars|rally|rallies|gain|gains|jump|jumps|breakout|record high|bullish|upgrade|beat|beats|growth|boom|outperform|inflow|inflows|adopt|approval)\b/i;
const BEARISH_WORDS = /\b(drop|drops|fall|falls|plunge|plunges|crash|slump|decline|declines|selloff|bearish|downgrade|miss|misses|cut|cuts|warn|warning|lawsuit|hack|outflow|outflows|fear|recession)\b/i;

function inferSentiment(title: string): 'bullish' | 'bearish' | 'neutral' {
  const b = BULLISH_WORDS.test(title);
  const s = BEARISH_WORDS.test(title);
  if (b && !s) return 'bullish';
  if (s && !b) return 'bearish';
  return 'neutral';
}

function formatTimeAgo(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function buildNewsQuery(symbol?: MarketSymbol): string {
  if (!symbol) return 'stock market crypto news';
  const sym = symbol.symbol.replace(/\.P$/i, '').replace(/USDT$|USD$/i, '');
  const desc = (symbol.name || '').split('/')[0].trim();
  if (symbol.category === 'crypto' || symbol.category === 'perps') {
    return `${desc || sym} ${sym} crypto`;
  }
  if (symbol.category === 'forex') {
    return `${symbol.symbol} forex currency`;
  }
  if (symbol.exchange === 'NSE' || symbol.exchange === 'BSE' || symbol.symbol.endsWith('.NS') || symbol.symbol.endsWith('.BO')) {
    return `${desc || sym} NSE India stock`;
  }
  return `${desc || sym} ${sym} stock market`;
}

export const MarketNews: React.FC<MarketNewsProps> = ({ symbol }) => {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError(null);
    const q = buildNewsQuery(symbol);

    try {
      const yahooSym = symbol
        ? symbol.category === 'crypto' || symbol.category === 'perps'
          ? `${symbol.symbol.replace(/\.P$/i, '').replace(/USDT$|USD$/i, '')}-USD`
          : symbol.symbol
        : '';
      const res = await fetch(`/api/news?q=${encodeURIComponent(q)}&symbol=${encodeURIComponent(yahooSym)}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.items) && data.items.length > 0) {
          setItems(
            data.items.map((it: any) => ({
              id: String(it.id || it.url),
              title: String(it.title || ''),
              source: String(it.source || 'Market News'),
              url: String(it.url || '#'),
              publishedAt: Number(it.publishedAt) || Date.now(),
              sentiment: inferSentiment(String(it.title || '')),
            }))
          );
          setLoading(false);
          return;
        }
      }
    } catch {}

    // Fallback for crypto using CryptoCompare public news API
    if (symbol?.category === 'crypto' || symbol?.category === 'perps') {
      try {
        const coin = symbol.symbol.replace(/\.P$/i, '').replace(/USDT$|USD$/i, '');
        const ccRes = await fetch(`https://min-api.cryptocompare.com/data/v2/news/?lang=EN&categories=${encodeURIComponent(coin)}`);
        if (ccRes.ok) {
          const ccData = await ccRes.json();
          if (Array.isArray(ccData?.Data) && ccData.Data.length > 0) {
            setItems(
              ccData.Data.slice(0, 15).map((it: any) => ({
                id: String(it.id || it.url),
                title: String(it.title || ''),
                source: String(it.source_info?.name || it.source || 'Crypto News'),
                url: String(it.url || '#'),
                publishedAt: (Number(it.published_on) || Math.floor(Date.now() / 1000)) * 1000,
                sentiment: inferSentiment(String(it.title || '')),
              }))
            );
            setLoading(false);
            return;
          }
        }
      } catch {}
    }

    setItems([]);
    setError('Unable to fetch live news right now.');
    setLoading(false);
  }, [symbol?.symbol, symbol?.name, symbol?.category, symbol?.exchange]);

  useEffect(() => {
    loadNews();
  }, [loadNews]);

  return (
    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
          <Newspaper size={16} color="var(--tv-accent)" />
          <span>{symbol ? `${symbol.symbol} News` : 'Market News'}</span>
        </div>
        <button
          type="button"
          className="tv-btn tv-btn-icon"
          onClick={loadNews}
          title="Refresh live news"
          style={{ width: 24, height: 24 }}
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {loading && items.length === 0 ? (
        <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--tv-text-secondary)' }}>
          Loading live headlines...
        </div>
      ) : error && items.length === 0 ? (
        <div style={{ padding: 12, textAlign: 'center', fontSize: 12, color: 'var(--tv-text-secondary)' }}>
          {error}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {items.map((news) => (
            <a
              key={news.id}
              href={news.url}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                padding: 10,
                backgroundColor: 'var(--tv-bg-tertiary)',
                borderRadius: 6,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
                textDecoration: 'none',
                color: 'inherit',
                border: '1px solid transparent',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.35, display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                <span>{news.title}</span>
                <ExternalLink size={12} style={{ flexShrink: 0, marginTop: 2, opacity: 0.6 }} />
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 10,
                  color: 'var(--tv-text-secondary)',
                  marginTop: 4,
                }}
              >
                <span>{news.source} · {formatTimeAgo(news.publishedAt)}</span>
                <span
                  className={
                    news.sentiment === 'bullish'
                      ? 'up up-bg'
                      : news.sentiment === 'bearish'
                      ? 'down down-bg'
                      : ''
                  }
                  style={{
                    padding: '1px 6px',
                    borderRadius: 3,
                    fontWeight: 600,
                    textTransform: 'capitalize',
                  }}
                >
                  {news.sentiment}
                </span>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
};
