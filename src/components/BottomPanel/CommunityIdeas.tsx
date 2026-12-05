import React, { useState } from 'react';
import { Heart, MessageSquare, TrendingUp, TrendingDown, Send, Plus } from 'lucide-react';
import { MarketSymbol } from '../../types';
import { COMPREHENSIVE_SYMBOLS } from '../../services/dataFeed';
import { SymbolLogo } from '../Common/SymbolLogo';

interface TradeIdea {
  id: string;
  author: string;
  symbol: string;
  timeframe: string;
  bias: 'long' | 'short';
  title: string;
  notes: string;
  likes: number;
  liked?: boolean;
  timestamp: string;
}

const IDEAS_KEY = 'tv_community_ideas_v1';

const DEFAULT_IDEAS: TradeIdea[] = [
  {
    id: 'idea_1',
    author: 'QuantDesk_Pro',
    symbol: 'BTCUSDT',
    timeframe: '4h',
    bias: 'long',
    title: 'BTC Ascending Triangle Breakout Watch',
    notes: 'Higher lows holding above key EMA 50 support. Watching volume expansion on 4H close.',
    likes: 142,
    timestamp: '2h ago',
  },
  {
    id: 'idea_2',
    author: 'NiftyPulse',
    symbol: 'RELIANCE.NS',
    timeframe: '1D',
    bias: 'long',
    title: 'Reliance Daily Demand Zone Bounce',
    notes: 'RSI resetting from 42 with institutional volume accumulation near previous swing low.',
    likes: 89,
    timestamp: '4h ago',
  },
  {
    id: 'idea_3',
    author: 'FX_MacroFlow',
    symbol: 'EURUSD',
    timeframe: '1h',
    bias: 'short',
    title: 'EURUSD Liquidity Sweep at London High',
    notes: 'Bearish divergence on 1H MACD following session high sweep. Targeting prior VWAP.',
    likes: 64,
    timestamp: '5h ago',
  },
  {
    id: 'idea_4',
    author: 'SemiconductorAlpha',
    symbol: 'NVDA',
    timeframe: '1D',
    bias: 'long',
    title: 'NVDA Momentum Continuation Flag',
    notes: 'Tight consolidation above 20 EMA after earnings gap; breakout above flag resistance.',
    likes: 215,
    timestamp: '7h ago',
  },
];

interface CommunityIdeasProps {
  currentSymbol: MarketSymbol;
  onSelectSymbol: (sym: MarketSymbol) => void;
}

export const CommunityIdeas: React.FC<CommunityIdeasProps> = ({ currentSymbol, onSelectSymbol }) => {
  const [ideas, setIdeas] = useState<TradeIdea[]>(() => {
    try {
      const saved = localStorage.getItem(IDEAS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return DEFAULT_IDEAS;
  });
  const [isComposing, setIsComposing] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [bias, setBias] = useState<'long' | 'short'>('long');

  const persist = (next: TradeIdea[]) => {
    setIdeas(next);
    try {
      localStorage.setItem(IDEAS_KEY, JSON.stringify(next));
    } catch {}
  };

  const toggleLike = (id: string) => {
    persist(
      ideas.map((idea) =>
        idea.id === id
          ? { ...idea, liked: !idea.liked, likes: idea.liked ? idea.likes - 1 : idea.likes + 1 }
          : idea
      )
    );
  };

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const newIdea: TradeIdea = {
      id: `idea_${Date.now()}`,
      author: 'You',
      symbol: currentSymbol.symbol,
      timeframe: '1D',
      bias,
      title: title.trim(),
      notes: notes.trim() || `Technical setup on ${currentSymbol.symbol}`,
      likes: 1,
      liked: true,
      timestamp: 'Just now',
    };
    persist([newIdea, ...ideas]);
    setTitle('');
    setNotes('');
    setIsComposing(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>Community Trade Ideas & Minds</span>
        <button
          className="tv-btn"
          onClick={() => setIsComposing((p) => !p)}
          style={{
            backgroundColor: 'var(--tv-accent)',
            color: '#fff',
            padding: '5px 10px',
            borderRadius: 6,
            fontSize: 12,
            gap: 5,
          }}
        >
          <Plus size={14} />
          <span>Publish Idea</span>
        </button>
      </div>

      {isComposing && (
        <form
          onSubmit={handlePublish}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: 10,
            borderRadius: 8,
            backgroundColor: 'var(--tv-bg-primary)',
            border: '1px solid var(--tv-border)',
          }}
        >
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>{currentSymbol.symbol}</span>
            <button
              type="button"
              onClick={() => setBias('long')}
              style={{
                padding: '3px 8px',
                borderRadius: 4,
                border: 'none',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: bias === 'long' ? 'rgba(8,153,129,0.22)' : 'var(--tv-bg-tertiary)',
                color: bias === 'long' ? '#089981' : 'var(--tv-text-secondary)',
              }}
            >
              LONG
            </button>
            <button
              type="button"
              onClick={() => setBias('short')}
              style={{
                padding: '3px 8px',
                borderRadius: 4,
                border: 'none',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: bias === 'short' ? 'rgba(242,54,69,0.22)' : 'var(--tv-bg-tertiary)',
                color: bias === 'short' ? '#f23645' : 'var(--tv-text-secondary)',
              }}
            >
              SHORT
            </button>
          </div>
          <input
            type="text"
            placeholder="Idea headline..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{
              padding: '7px 10px',
              borderRadius: 6,
              border: '1px solid var(--tv-border)',
              backgroundColor: 'var(--tv-bg-secondary)',
              color: 'var(--tv-text-primary)',
              fontSize: 12.5,
            }}
          />
          <textarea
            placeholder="Analysis & key levels..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            style={{
              padding: '7px 10px',
              borderRadius: 6,
              border: '1px solid var(--tv-border)',
              backgroundColor: 'var(--tv-bg-secondary)',
              color: 'var(--tv-text-primary)',
              fontSize: 12,
              resize: 'vertical',
            }}
          />
          <button
            type="submit"
            className="tv-btn"
            style={{
              backgroundColor: 'var(--tv-accent)',
              color: '#fff',
              justifyContent: 'center',
              padding: '7px 12px',
              gap: 6,
            }}
          >
            <Send size={13} />
            <span>Post Idea</span>
          </button>
        </form>
      )}

      {ideas.map((idea) => {
        const symObj = COMPREHENSIVE_SYMBOLS.find((s) => s.symbol.toUpperCase() === idea.symbol.toUpperCase());
        const isLong = idea.bias === 'long';
        return (
          <div
            key={idea.id}
            style={{
              padding: 12,
              borderRadius: 8,
              backgroundColor: 'var(--tv-bg-primary)',
              border: '1px solid var(--tv-border)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                onClick={() => symObj && onSelectSymbol(symObj)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  cursor: symObj ? 'pointer' : 'default',
                  color: 'var(--tv-text-primary)',
                }}
              >
                {symObj && <SymbolLogo symbol={symObj} size={22} />}
                <span style={{ fontWeight: 700, fontSize: 13 }}>{idea.symbol}</span>
                <span style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>· {idea.timeframe}</span>
              </button>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 10.5,
                  fontWeight: 700,
                  padding: '2px 7px',
                  borderRadius: 10,
                  backgroundColor: isLong ? 'rgba(8,153,129,0.18)' : 'rgba(242,54,69,0.18)',
                  color: isLong ? '#089981' : '#f23645',
                }}
              >
                {isLong ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {idea.bias.toUpperCase()}
              </span>
            </div>

            <div style={{ fontWeight: 700, fontSize: 13 }}>{idea.title}</div>
            <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)', lineHeight: 1.45 }}>{idea.notes}</div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--tv-text-secondary)' }}>
              <span>@{idea.author} · {idea.timestamp}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  onClick={() => toggleLike(idea.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    background: 'transparent',
                    border: 'none',
                    color: idea.liked ? '#f23645' : 'var(--tv-text-secondary)',
                    cursor: 'pointer',
                    fontSize: 11.5,
                  }}
                >
                  <Heart size={13} fill={idea.liked ? '#f23645' : 'none'} />
                  <span>{idea.likes}</span>
                </button>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <MessageSquare size={12} />
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
