import React from 'react';
import { StrategyPerformance } from '../../types';
import { TrendingUp, TrendingDown, Target, BarChart, ShieldAlert } from 'lucide-react';

interface StrategyTesterProps {
  performance: StrategyPerformance | null;
}

export const StrategyTester: React.FC<StrategyTesterProps> = ({ performance }) => {
  if (!performance) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flex: 1,
          color: 'var(--tv-text-secondary)',
          fontSize: 13,
        }}
      >
        No backtest loaded. Click "Apply to Chart & Backtest" in the Pine Editor tab to execute.
      </div>
    );
  }

  const isProfitable = performance.netProfit >= 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 12, gap: 12 }}>
      {/* Metric Cards Banner */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 10,
        }}
      >
        {/* Net Profit */}
        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Net Profit</div>
          <div
            className={isProfitable ? 'up' : 'down'}
            style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}
          >
            {isProfitable ? '+' : ''}${performance.netProfit.toLocaleString()} (
            {performance.netProfitPercent}%)
          </div>
        </div>

        {/* Win Rate */}
        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Percent Profitable</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: '#00bcd4' }}>
            {performance.winRate}%
          </div>
        </div>

        {/* Profit Factor */}
        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Profit Factor</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: '#ffb703' }}>
            {performance.profitFactor}
          </div>
        </div>

        {/* Total Trades */}
        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Total Closed Trades</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
            {performance.totalTrades} ({performance.winningTrades}W / {performance.losingTrades}L)
          </div>
        </div>

        {/* Max Drawdown */}
        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Max Drawdown</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, color: 'var(--tv-red)' }}>
            {performance.maxDrawdown}%
          </div>
        </div>
      </div>

      {/* Trades Table */}
      <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            display: 'flex',
            padding: '6px 10px',
            fontSize: 11,
            color: 'var(--tv-text-secondary)',
            borderBottom: '1px solid var(--tv-border)',
            fontWeight: 600,
          }}
        >
          <span style={{ width: 60 }}>Trade #</span>
          <span style={{ width: 60 }}>Type</span>
          <span style={{ flex: 1 }}>Entry Time</span>
          <span style={{ flex: 1 }}>Entry Price</span>
          <span style={{ flex: 1 }}>Exit Time</span>
          <span style={{ flex: 1 }}>Exit Price</span>
          <span style={{ flex: 1, textAlign: 'right' }}>Profit / Loss</span>
          <span style={{ flex: 1, textAlign: 'right' }}>Return %</span>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            fontFamily: 'var(--tv-mono-font)',
            fontSize: 11,
          }}
        >
          {performance.trades.map((t) => {
            const isWin = t.pnl >= 0;
            const entryStr = new Date(t.entryTime * 1000).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            const exitStr = new Date(t.exitTime * 1000).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={t.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '5px 10px',
                  borderBottom: '1px solid var(--tv-border-subtle)',
                }}
              >
                <span style={{ width: 60, color: 'var(--tv-text-secondary)' }}>{t.id}</span>
                <span style={{ width: 60, color: '#089981', fontWeight: 600 }}>{t.type}</span>
                <span style={{ flex: 1 }}>{entryStr}</span>
                <span style={{ flex: 1 }}>${t.entryPrice.toLocaleString()}</span>
                <span style={{ flex: 1 }}>{exitStr}</span>
                <span style={{ flex: 1 }}>${t.exitPrice.toLocaleString()}</span>
                <span
                  className={isWin ? 'up' : 'down'}
                  style={{ flex: 1, textAlign: 'right', fontWeight: 600 }}
                >
                  {isWin ? '+' : ''}${t.pnl.toLocaleString()}
                </span>
                <span
                  className={isWin ? 'up' : 'down'}
                  style={{ flex: 1, textAlign: 'right', fontWeight: 600 }}
                >
                  {isWin ? '+' : ''}{t.pnlPercent}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
