import React from 'react';
import { OrderBookEntry, MarketSymbol } from '../../types';

interface OrderBookProps {
  currentSymbol: MarketSymbol;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
}

export const OrderBook: React.FC<OrderBookProps> = ({ currentSymbol, bids, asks }) => {
  const topAsk = asks.length > 0 ? asks[0].price : currentSymbol.price;
  const topBid = bids.length > 0 ? bids[0].price : currentSymbol.price;
  const spread = Math.abs(topAsk - topBid);
  const spreadPct = topAsk > 0 ? ((spread / topAsk) * 100).toFixed(3) : '0.000';

  return (
    <div className="tv-orderbook-container" style={{ flex: 1, minHeight: 0 }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          color: 'var(--tv-text-secondary)',
          padding: '4px 6px',
          borderBottom: '1px solid var(--tv-border-subtle)',
          marginBottom: 4,
        }}
      >
        <span>Price ({currentSymbol.quoteAsset})</span>
        <span>Size ({currentSymbol.baseAsset})</span>
        <span>Total</span>
      </div>

      {/* Asks (Sells - Red, sorted top to bottom) */}
      <div style={{ display: 'flex', flexDirection: 'column-reverse' }}>
        {asks.slice(0, 8).map((ask, idx) => (
          <div key={`ask-${idx}`} className="tv-dom-row ask">
            <div
              className="tv-dom-depth-bar"
              style={{ width: `${ask.percent}%` }}
            />
            <span className="down" style={{ fontWeight: 600 }}>
              {ask.price.toFixed(currentSymbol.digits)}
            </span>
            <span>{ask.amount.toFixed(3)}</span>
            <span style={{ color: 'var(--tv-text-secondary)' }}>{ask.total.toFixed(2)}</span>
          </div>
        ))}
      </div>

      {/* Current Spread Banner */}
      <div className="tv-dom-spread">
        <span style={{ color: 'var(--tv-text-primary)' }}>
          {currentSymbol.price.toFixed(currentSymbol.digits)}
        </span>
        <span
          style={{
            fontSize: 10,
            color: 'var(--tv-text-secondary)',
            marginLeft: 8,
            fontWeight: 400,
          }}
        >
          Spread: {spread.toFixed(currentSymbol.digits)} ({spreadPct}%)
        </span>
      </div>

      {/* Bids (Buys - Green) */}
      <div>
        {bids.slice(0, 8).map((bid, idx) => (
          <div key={`bid-${idx}`} className="tv-dom-row bid">
            <div
              className="tv-dom-depth-bar"
              style={{ width: `${bid.percent}%` }}
            />
            <span className="up" style={{ fontWeight: 600 }}>
              {bid.price.toFixed(currentSymbol.digits)}
            </span>
            <span>{bid.amount.toFixed(3)}</span>
            <span style={{ color: 'var(--tv-text-secondary)' }}>{bid.total.toFixed(2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
