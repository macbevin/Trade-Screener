import React, { useState } from 'react';
import { X, Bell, Trash2, Volume2, Plus, Check } from 'lucide-react';
import { MarketSymbol, PriceAlert } from '../../types';
import { sounds } from '../../services/dataFeed';

interface AlertsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSymbol: MarketSymbol;
  alerts: PriceAlert[];
  onAddAlert: (alert: PriceAlert) => void;
  onDeleteAlert: (id: string) => void;
  prefilledPrice?: number;
}

export const AlertsModal: React.FC<AlertsModalProps> = ({
  isOpen,
  onClose,
  currentSymbol,
  alerts,
  onAddAlert,
  onDeleteAlert,
  prefilledPrice,
}) => {
  const [targetPrice, setTargetPrice] = useState<number>(() =>
    prefilledPrice ? Number(prefilledPrice.toFixed(currentSymbol.digits)) : currentSymbol.price * 1.03
  );
  const [condition, setCondition] = useState<PriceAlert['condition']>('crossing_up');
  const [note, setNote] = useState<string>('');
  const [playSound, setPlaySound] = useState<boolean>(true);

  React.useEffect(() => {
    if (isOpen) {
      if (prefilledPrice && !isNaN(prefilledPrice)) {
        setTargetPrice(Number(prefilledPrice.toFixed(currentSymbol.digits)));
      }
    }
  }, [isOpen, prefilledPrice, currentSymbol.digits]);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPrice || isNaN(targetPrice)) return;

    const newAlert: PriceAlert = {
      id: Math.random().toString(36).substring(7),
      symbol: currentSymbol.symbol,
      targetPrice: Number(targetPrice),
      condition,
      note: note || `${currentSymbol.symbol} ${condition.replace('_', ' ')} ${targetPrice}`,
      triggered: false,
      sound: playSound,
      createdAt: Date.now(),
    };

    onAddAlert(newAlert);
    if (playSound) {
      sounds.playAlertChime();
    }
  };

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div className="tv-modal" onClick={(e) => e.stopPropagation()}>
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={18} color="var(--tv-accent)" />
            Create Alert on {currentSymbol.symbol}
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreate} style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Current Price Banner */}
          <div
            style={{
              padding: '8px 12px',
              backgroundColor: 'var(--tv-bg-primary)',
              borderRadius: 6,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: 12,
            }}
          >
            <span style={{ color: 'var(--tv-text-secondary)' }}>Current Price:</span>
            <span style={{ fontWeight: 700, fontFamily: 'var(--tv-mono-font)' }}>
              ${currentSymbol.price.toLocaleString(undefined, { minimumFractionDigits: currentSymbol.digits })}
            </span>
          </div>

          {/* Condition Selector */}
          <div>
            <label style={{ fontSize: 11, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 6 }}>
              Condition:
            </label>
            <select
              className="tv-input"
              value={condition}
              onChange={(e) => setCondition(e.target.value as any)}
            >
              <option value="crossing_up">Crossing Up (Bullish Breakout)</option>
              <option value="crossing_down">Crossing Down (Bearish Breakdown)</option>
              <option value="greater_than">Greater Than (Target Level)</option>
              <option value="less_than">Less Than (Support Breach)</option>
            </select>
          </div>

          {/* Target Price */}
          <div>
            <label style={{ fontSize: 11, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 6 }}>
              Trigger Price ({currentSymbol.quoteAsset}):
            </label>
            <input
              type="number"
              step="any"
              className="tv-input"
              value={targetPrice}
              onChange={(e) => setTargetPrice(parseFloat(e.target.value))}
            />
          </div>

          {/* Note */}
          <div>
            <label style={{ fontSize: 11, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 6 }}>
              Notification Message:
            </label>
            <input
              type="text"
              className="tv-input"
              placeholder="e.g., Take partial profit or close short position"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {/* Sound Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={playSound}
                onChange={(e) => setPlaySound(e.target.checked)}
              />
              <Volume2 size={15} color="var(--tv-text-secondary)" />
              Play Audio Chime on Trigger
            </label>

            <button
              type="button"
              className="tv-btn"
              style={{ fontSize: 11 }}
              onClick={() => sounds.playAlertChime()}
            >
              Test Sound
            </button>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="tv-btn"
            style={{
              backgroundColor: 'var(--tv-accent)',
              color: '#ffffff',
              height: 36,
              justifyContent: 'center',
              fontWeight: 600,
            }}
          >
            <Plus size={16} />
            Create Alert
          </button>
        </form>

        {/* Existing Alerts List */}
        <div style={{ borderTop: '1px solid var(--tv-border)', padding: 14 }}>
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--tv-text-secondary)' }}>
            Active Alerts ({alerts.length})
          </div>

          <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {alerts.length === 0 ? (
              <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)', textAlign: 'center', padding: 8 }}>
                No active alerts set.
              </div>
            ) : (
              alerts.map((alt) => (
                <div
                  key={alt.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    backgroundColor: 'var(--tv-bg-primary)',
                    borderRadius: 4,
                    fontSize: 12,
                  }}
                >
                  <div>
                    <span style={{ fontWeight: 600 }}>{alt.symbol}</span>{' '}
                    <span style={{ color: 'var(--tv-accent)' }}>
                      {alt.condition.replace('_', ' ')} ${alt.targetPrice}
                    </span>
                  </div>
                  <button
                    className="tv-btn tv-btn-icon"
                    onClick={() => onDeleteAlert(alt.id)}
                    title="Delete Alert"
                  >
                    <Trash2 size={14} color="var(--tv-red)" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
