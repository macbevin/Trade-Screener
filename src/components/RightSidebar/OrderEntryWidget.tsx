import React, { useState } from 'react';
import { MarketSymbol, PaperOrder, PaperPosition } from '../../types';
import { sounds } from '../../services/dataFeed';

interface OrderEntryWidgetProps {
  currentSymbol: MarketSymbol;
  onExecuteOrder: (order: PaperOrder) => void;
}

export const OrderEntryWidget: React.FC<OrderEntryWidgetProps> = ({
  currentSymbol,
  onExecuteOrder,
}) => {
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit' | 'stop'>('market');
  const [amount, setAmount] = useState<number>(1);
  const [limitPrice, setLimitPrice] = useState<number>(currentSymbol.price);
  const [tpEnabled, setTpEnabled] = useState<boolean>(false);
  const [tpPrice, setTpPrice] = useState<number>(currentSymbol.price * 1.05);
  const [slEnabled, setSlEnabled] = useState<boolean>(false);
  const [slPrice, setSlPrice] = useState<number>(currentSymbol.price * 0.95);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const order: PaperOrder = {
      id: Math.random().toString(36).substring(7),
      symbol: currentSymbol.symbol,
      side,
      type: orderType,
      amount,
      price: orderType === 'market' ? currentSymbol.price : limitPrice,
      takeProfit: tpEnabled ? tpPrice : undefined,
      stopLoss: slEnabled ? slPrice : undefined,
      status: 'filled',
      time: Math.floor(Date.now() / 1000),
    };

    onExecuteOrder(order);
    sounds.playOrderFilledSound();
  };

  const totalCost = (orderType === 'market' ? currentSymbol.price : limitPrice) * amount;

  return (
    <div
      style={{
        padding: 12,
        backgroundColor: 'var(--tv-bg-primary)',
        border: '1px solid var(--tv-border)',
        borderRadius: 6,
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontWeight: 700, fontSize: 13 }}>Paper Order Ticket</span>
        <span style={{ fontSize: 10, color: '#00bcd4', fontWeight: 600 }}>● $100K Paper Money</span>
      </div>

      {/* Buy / Sell Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button
          type="button"
          style={{
            height: 36,
            borderRadius: 4,
            border: 'none',
            backgroundColor: side === 'buy' ? 'var(--tv-green)' : 'var(--tv-bg-tertiary)',
            color: side === 'buy' ? '#ffffff' : 'var(--tv-text-secondary)',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onClick={() => setSide('buy')}
        >
          BUY / LONG
        </button>
        <button
          type="button"
          style={{
            height: 36,
            borderRadius: 4,
            border: 'none',
            backgroundColor: side === 'sell' ? 'var(--tv-red)' : 'var(--tv-bg-tertiary)',
            color: side === 'sell' ? '#ffffff' : 'var(--tv-text-secondary)',
            fontWeight: 700,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
          onClick={() => setSide('sell')}
        >
          SELL / SHORT
        </button>
      </div>

      {/* Order Type Tabs */}
      <div style={{ display: 'flex', gap: 4 }}>
        {(['market', 'limit', 'stop'] as const).map((type) => (
          <button
            key={type}
            type="button"
            className={`tv-btn ${orderType === type ? 'active' : ''}`}
            style={{
              flex: 1,
              justifyContent: 'center',
              textTransform: 'capitalize',
              fontSize: 11,
            }}
            onClick={() => setOrderType(type)}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Inputs */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {orderType !== 'market' && (
          <div>
            <label style={{ fontSize: 10, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 2 }}>
              Limit Price ({currentSymbol.quoteAsset}):
            </label>
            <input
              type="number"
              step="any"
              className="tv-input"
              style={{ height: 30, fontSize: 12 }}
              value={limitPrice}
              onChange={(e) => setLimitPrice(parseFloat(e.target.value))}
            />
          </div>
        )}

        <div>
          <label style={{ fontSize: 10, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 2 }}>
            Quantity ({currentSymbol.baseAsset}):
          </label>
          <input
            type="number"
            step="any"
            min="0.001"
            className="tv-input"
            style={{ height: 30, fontSize: 12 }}
            value={amount}
            onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
          />
        </div>

        {/* TP / SL Toggles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={tpEnabled}
              onChange={(e) => setTpEnabled(e.target.checked)}
            />
            Take Profit:
          </label>
          {tpEnabled && (
            <input
              type="number"
              step="any"
              className="tv-input"
              style={{ height: 26, fontSize: 11 }}
              value={tpPrice}
              onChange={(e) => setTpPrice(parseFloat(e.target.value))}
            />
          )}

          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={slEnabled}
              onChange={(e) => setSlEnabled(e.target.checked)}
            />
            Stop Loss:
          </label>
          {slEnabled && (
            <input
              type="number"
              step="any"
              className="tv-input"
              style={{ height: 26, fontSize: 11 }}
              value={slPrice}
              onChange={(e) => setSlPrice(parseFloat(e.target.value))}
            />
          )}
        </div>

        {/* Order Summary Cost */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            color: 'var(--tv-text-secondary)',
            paddingTop: 4,
          }}
        >
          <span>Order Value:</span>
          <span style={{ fontWeight: 600, color: 'var(--tv-text-primary)' }}>
            ${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>

        {/* Execute Button */}
        <button
          type="submit"
          className="tv-btn"
          style={{
            height: 36,
            justifyContent: 'center',
            backgroundColor: side === 'buy' ? 'var(--tv-green)' : 'var(--tv-red)',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: 13,
            marginTop: 4,
          }}
        >
          {side === 'buy' ? 'BUY' : 'SELL'} {amount} {currentSymbol.baseAsset}
        </button>
      </form>
    </div>
  );
};
