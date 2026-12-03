import React from 'react';
import { ExternalLink, TrendingUp, TrendingDown, Newspaper } from 'lucide-react';

interface NewsItem {
  id: string;
  title: string;
  source: string;
  timeAgo: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
}

const NEWS_MOCK: NewsItem[] = [
  {
    id: '1',
    title: 'Bitcoin breaks above $94,000 as institutional spot ETF inflows surge past record highs',
    source: 'Bloomberg Markets',
    timeAgo: '12m ago',
    sentiment: 'bullish',
  },
  {
    id: '2',
    title: 'Fed signals rate pause flexibility amid steady core PCE inflation data',
    source: 'Reuters Financial',
    timeAgo: '35m ago',
    sentiment: 'neutral',
  },
  {
    id: '3',
    title: 'NVIDIA expands AI inference platform partnerships with global enterprise leaders',
    source: 'Wall Street Journal',
    timeAgo: '1h ago',
    sentiment: 'bullish',
  },
  {
    id: '4',
    title: 'Ethereum Layer-2 gas fees decline 90% following network scaling enhancements',
    source: 'CoinDesk',
    timeAgo: '2h ago',
    sentiment: 'bullish',
  },
  {
    id: '5',
    title: 'Global oil benchmarks consolidate as OPEC+ weighs quota timeline modifications',
    source: 'Financial Times',
    timeAgo: '3h ago',
    sentiment: 'neutral',
  },
];

export const MarketNews: React.FC = () => {
  return (
    <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
        <Newspaper size={16} color="var(--tv-accent)" />
        <span>Market News & Headlines</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {NEWS_MOCK.map((news) => (
          <div
            key={news.id}
            style={{
              padding: 10,
              backgroundColor: 'var(--tv-bg-tertiary)',
              borderRadius: 6,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.35 }}>
              {news.title}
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
              <span>{news.source} • {news.timeAgo}</span>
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
          </div>
        ))}
      </div>
    </div>
  );
};
