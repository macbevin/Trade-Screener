import React from 'react';
import { PaperAccount, PaperPosition, PaperOrder } from '../../types';
import { DollarSign, ShieldCheck, X } from 'lucide-react';

interface PaperTradingPanelProps {
  account: PaperAccount;
  positions: PaperPosition[];
  orders: PaperOrder[];
  onClosePosition: (symbol: string) => void;
  onResetAccount: () => void;
}

export const PaperTradingPanel: React.FC<PaperTradingPanelProps> = ({
  account,
  positions,
  orders,
  onClosePosition,
  onResetAccount,
}) => {
  const isProfit = account.unrealizedPnL >= 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, padding: 12, gap: 12 }}>
      {/* Account Balance Metrics Banner */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 10,
        }}
      >
        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Account Balance</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, fontFamily: 'var(--tv-mono-font)' }}>
            ${account.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Net Equity</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, fontFamily: 'var(--tv-mono-font)', color: '#00bcd4' }}>
            ${account.equity.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Unrealized P&L</div>
          <div
            className={isProfit ? 'up' : 'down'}
            style={{ fontSize: 16, fontWeight: 700, marginTop: 4, fontFamily: 'var(--tv-mono-font)' }}
          >
            {isProfit ? '+' : ''}${account.unrealizedPnL.toFixed(2)}
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6 }}>
          <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Free Margin</div>
          <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4, fontFamily: 'var(--tv-mono-font)' }}>
            ${account.freeMargin.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div style={{ backgroundColor: 'var(--tv-bg-tertiary)', padding: 10, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Trading Mode</div>
            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2, color: 'var(--tv-green)' }}>
              Paper Active
            </div>
          </div>
          <button
            className="tv-btn"
            style={{ fontSize: 11, backgroundColor: 'var(--tv-bg-primary)', padding: '2px 8px' }}
            onClick={onResetAccount}
            title="Reset balance to $100,000"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Positions & Orders Split View */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 12, flex: 1, minHeight: 0 }}>
        {/* Positions Table */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, border: '1px solid var(--tv-border)', borderRadius: 6, padding: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <span>Open Positions ({positions.length})</span>
          </div>

          <div
            style={{
              display: 'flex',
              padding: '4px 6px',
              fontSize: 11,
              color: 'var(--tv-text-secondary)',
              borderBottom: '1px solid var(--tv-border)',
              fontWeight: 600,
            }}
          >
            <span style={{ width: 80 }}>Symbol</span>
            <span style={{ width: 60 }}>Side</span>
            <span style={{ width: 70 }}>Size</span>
            <span style={{ flex: 1 }}>Entry Price</span>
            <span style={{ flex: 1 }}>Mark Price</span>
            <span style={{ flex: 1, textAlign: 'right' }}>P&L ($ / %)</span>
            <span style={{ width: 50, textAlign: 'center' }}>Action</span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', fontFamily: 'var(--tv-mono-font)', fontSize: 11 }}>
            {positions.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--tv-text-secondary)', padding: 16 }}>
                No open positions. Use the DOM or Order Ticket in the right panel to execute paper trades!
              </div>
            ) : (
              positions.map((p) => {
                const isWin = p.unrealizedPnL >= 0;

                return (
                  <div
                    key={p.symbol}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '6px 6px',
                      borderBottom: '1px solid var(--tv-border-subtle)',
                    }}
                  >
                    <span style={{ width: 80, fontWeight: 700 }}>{p.symbol}</span>
                    <span
                      style={{
                        width: 60,
                        fontWeight: 700,
                        color: p.side === 'long' ? 'var(--tv-green)' : 'var(--tv-red)',
                        textTransform: 'uppercase',
                      }}
                    >
                      {p.side}
                    </span>
                    <span style={{ width: 70 }}>{p.amount}</span>
                    <span style={{ flex: 1 }}>${p.entryPrice.toLocaleString()}</span>
                    <span style={{ flex: 1 }}>${p.currentPrice.toLocaleString()}</span>
                    <span
                      className={isWin ? 'up' : 'down'}
                      style={{ flex: 1, textAlign: 'right', fontWeight: 700 }}
                    >
                      {isWin ? '+' : ''}${p.unrealizedPnL.toFixed(2)} ({p.unrealizedPnLPercent.toFixed(2)}%)
                    </span>
                    <span style={{ width: 50, textAlign: 'center' }}>
                      <button
                        className="tv-btn tv-btn-icon"
                        style={{ width: 22, height: 22 }}
                        onClick={() => onClosePosition(p.symbol)}
                        title="Close Position at Market"
                      >
                        <X size={13} color="var(--tv-red)" />
                      </button>
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Orders Log */}
        <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, border: '1px solid var(--tv-border)', borderRadius: 6, padding: 8 }}>
          <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
            Order History ({orders.length})
          </div>

          <div
            style={{
              display: 'flex',
              padding: '4px 6px',
              fontSize: 11,
              color: 'var(--tv-text-secondary)',
              borderBottom: '1px solid var(--tv-border)',
              fontWeight: 600,
            }}
          >
            <span style={{ width: 80 }}>Symbol</span>
            <span style={{ width: 50 }}>Side</span>
            <span style={{ width: 50 }}>Type</span>
            <span style={{ flex: 1 }}>Qty</span>
            <span style={{ flex: 1, textAlign: 'right' }}>Price</span>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', fontFamily: 'var(--tv-mono-font)', fontSize: 11 }}>
            {orders.slice(0, 20).map((o) => (
              <div
                key={o.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '4px 6px',
                  borderBottom: '1px solid var(--tv-border-subtle)',
                }}
              >
                <span style={{ width: 80 }}>{o.symbol}</span>
                <span
                  style={{
                    width: 50,
                    color: o.side === 'buy' ? 'var(--tv-green)' : 'var(--tv-red)',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                  }}
                >
                  {o.side}
                </span>
                <span style={{ width: 50, textTransform: 'capitalize' }}>{o.type}</span>
                <span style={{ flex: 1 }}>{o.amount}</span>
                <span style={{ flex: 1, textAlign: 'right' }}>${o.price?.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
