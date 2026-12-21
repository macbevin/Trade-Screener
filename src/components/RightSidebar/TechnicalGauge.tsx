import React, { useMemo, useState } from 'react';
import { Candle } from '../../types';
import {
  calculateADX,
  calculateAwesomeOscillator,
  calculateCCI,
  calculateEMA,
  calculateMACD,
  calculateMomentum,
  calculateRSI,
  calculateSMA,
  calculateStochastic,
  calculateWilliamsR,
} from '../../services/indicators';

interface TechnicalGaugeProps {
  candles: Candle[];
}

type Signal = 'Buy' | 'Sell' | 'Neutral';

interface IndicatorRow {
  name: string;
  value: string;
  signal: Signal;
  group: 'oscillator' | 'ma';
}

export const TechnicalGauge: React.FC<TechnicalGaugeProps> = ({ candles }) => {
  const [showBreakdown, setShowBreakdown] = useState(true);

  const analysis = useMemo(() => {
    const rows: IndicatorRow[] = [];
    if (candles.length < 15) {
      return {
        rows,
        sellCount: 0,
        neutralCount: 0,
        buyCount: 0,
        score: 0,
        rating: 'NEUTRAL' as const,
        ratingColor: '#ffb703',
      };
    }

    const lastClose = candles[candles.length - 1].close;
    const fmt = (n: number) =>
      Math.abs(n) >= 1000
        ? n.toFixed(2)
        : Math.abs(n) >= 1
        ? n.toFixed(2)
        : n.toFixed(4);

    // 1. Oscillators
    const rsi = calculateRSI(candles, 14);
    if (rsi.length > 0) {
      const v = rsi[rsi.length - 1].value;
      const prev = rsi.length > 1 ? rsi[rsi.length - 2].value : v;
      const signal: Signal = v < 30 && v >= prev ? 'Buy' : v > 70 && v <= prev ? 'Sell' : v < 30 ? 'Buy' : v > 70 ? 'Sell' : 'Neutral';
      rows.push({ name: 'RSI (14)', value: fmt(v), signal, group: 'oscillator' });
    }

    const stoch = calculateStochastic(candles, 14, 3, 3);
    if (stoch.length > 0) {
      const v = stoch[stoch.length - 1].k;
      const signal: Signal = v < 20 ? 'Buy' : v > 80 ? 'Sell' : 'Neutral';
      rows.push({ name: 'Stochastic %K (14,3,3)', value: fmt(v), signal, group: 'oscillator' });
    }

    const cci = calculateCCI(candles, 20);
    if (cci.length > 0) {
      const v = cci[cci.length - 1].value;
      const signal: Signal = v < -100 ? 'Buy' : v > 100 ? 'Sell' : 'Neutral';
      rows.push({ name: 'CCI (20)', value: fmt(v), signal, group: 'oscillator' });
    }

    const adx = calculateADX(candles, 14, 14);
    if (adx.length > 0) {
      const last = adx[adx.length - 1];
      const signal: Signal =
        last.adx > 20 && last.plusDI > last.minusDI
          ? 'Buy'
          : last.adx > 20 && last.minusDI > last.plusDI
          ? 'Sell'
          : 'Neutral';
      rows.push({ name: 'ADX (14)', value: fmt(last.adx), signal, group: 'oscillator' });
    }

    const ao = calculateAwesomeOscillator(candles);
    if (ao.length > 1) {
      const v = ao[ao.length - 1].value;
      const prev = ao[ao.length - 2].value;
      const signal: Signal = v > 0 && v > prev ? 'Buy' : v < 0 && v < prev ? 'Sell' : 'Neutral';
      rows.push({ name: 'Awesome Oscillator', value: fmt(v), signal, group: 'oscillator' });
    }

    const mom = calculateMomentum(candles, 10);
    if (mom.length > 0) {
      const v = mom[mom.length - 1].value;
      const signal: Signal = v > 0 ? 'Buy' : v < 0 ? 'Sell' : 'Neutral';
      rows.push({ name: 'Momentum (10)', value: fmt(v), signal, group: 'oscillator' });
    }

    const macd = calculateMACD(candles, 12, 26, 9);
    if (macd.length > 0) {
      const last = macd[macd.length - 1];
      const signal: Signal = last.macd > last.signal ? 'Buy' : last.macd < last.signal ? 'Sell' : 'Neutral';
      rows.push({ name: 'MACD Level (12, 26)', value: fmt(last.macd), signal, group: 'oscillator' });
    }

    const wr = calculateWilliamsR(candles, 14);
    if (wr.length > 0) {
      const v = wr[wr.length - 1].value;
      const signal: Signal = v < -80 ? 'Buy' : v > -20 ? 'Sell' : 'Neutral';
      rows.push({ name: 'Williams %R (14)', value: fmt(v), signal, group: 'oscillator' });
    }

    // 2. Moving Averages (EMA & SMA 10, 20, 30, 50, 100, 200)
    for (const period of [10, 20, 30, 50, 100, 200]) {
      if (candles.length >= period) {
        const emaVals = calculateEMA(candles, period);
        if (emaVals.length > 0) {
          const v = emaVals[emaVals.length - 1].value;
          const signal: Signal = lastClose > v ? 'Buy' : lastClose < v ? 'Sell' : 'Neutral';
          rows.push({ name: `EMA (${period})`, value: fmt(v), signal, group: 'ma' });
        }
        const smaVals = calculateSMA(candles, period);
        if (smaVals.length > 0) {
          const v = smaVals[smaVals.length - 1].value;
          const signal: Signal = lastClose > v ? 'Buy' : lastClose < v ? 'Sell' : 'Neutral';
          rows.push({ name: `SMA (${period})`, value: fmt(v), signal, group: 'ma' });
        }
      }
    }

    let buyCount = 0;
    let sellCount = 0;
    let neutralCount = 0;
    for (const r of rows) {
      if (r.signal === 'Buy') buyCount++;
      else if (r.signal === 'Sell') sellCount++;
      else neutralCount++;
    }

    const total = Math.max(1, rows.length);
    const score = ((buyCount - sellCount) / total) * 100;

    let rating: 'STRONG SELL' | 'SELL' | 'NEUTRAL' | 'BUY' | 'STRONG BUY' = 'NEUTRAL';
    let ratingColor = '#ffb703';
    if (score >= 50) {
      rating = 'STRONG BUY';
      ratingColor = '#089981';
    } else if (score >= 10) {
      rating = 'BUY';
      ratingColor = '#26a69a';
    } else if (score <= -50) {
      rating = 'STRONG SELL';
      ratingColor = '#f23645';
    } else if (score <= -10) {
      rating = 'SELL';
      ratingColor = '#ef5350';
    }

    return { rows, sellCount, neutralCount, buyCount, score, rating, ratingColor };
  }, [candles]);

  const needleAngle = Math.max(-85, Math.min(85, (analysis.score / 100) * 85));

  return (
    <div className="tv-gauge-container" style={{ alignItems: 'stretch' }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--tv-text-secondary)', marginBottom: 14, textAlign: 'center' }}>
        Technical Summary ({analysis.rows.length} indicators)
      </div>

      {/* Speedometer Arc */}
      <div className="tv-gauge-meter" style={{ margin: '0 auto' }}>
        <div className="tv-gauge-arc" />
        <div
          className="tv-gauge-needle"
          style={{ transform: `rotate(${needleAngle}deg)` }}
        />
      </div>

      {/* Rating Label */}
      <div className="tv-gauge-label" style={{ color: analysis.ratingColor, textAlign: 'center' }}>
        {analysis.rating}
      </div>

      {/* Real Computed Breakdown Counts */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 18,
          marginTop: 14,
          fontSize: 11.5,
          fontFamily: 'var(--tv-mono-font)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--tv-red)', fontWeight: 'bold' }}>{analysis.sellCount}</div>
          <div style={{ color: 'var(--tv-text-secondary)' }}>Sell</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--tv-yellow)', fontWeight: 'bold' }}>{analysis.neutralCount}</div>
          <div style={{ color: 'var(--tv-text-secondary)' }}>Neutral</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--tv-green)', fontWeight: 'bold' }}>{analysis.buyCount}</div>
          <div style={{ color: 'var(--tv-text-secondary)' }}>Buy</div>
        </div>
      </div>

      {analysis.rows.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <button
            type="button"
            className="tv-btn"
            onClick={() => setShowBreakdown((s) => !s)}
            style={{ width: '100%', height: 26, fontSize: 11, border: '1px solid var(--tv-border)', borderRadius: 6 }}
          >
            {showBreakdown ? 'Hide Indicator Details' : 'Show Indicator Details'}
          </button>

          {showBreakdown && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11 }}>
              {analysis.rows.map((r) => (
                <div
                  key={r.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '4px 6px',
                    borderRadius: 4,
                    backgroundColor: 'var(--tv-bg-tertiary)',
                  }}
                >
                  <span style={{ color: 'var(--tv-text-secondary)' }}>{r.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--tv-mono-font)' }}>
                    <span>{r.value}</span>
                    <span
                      style={{
                        minWidth: 46,
                        textAlign: 'right',
                        fontWeight: 700,
                        color:
                          r.signal === 'Buy'
                            ? '#089981'
                            : r.signal === 'Sell'
                            ? '#f23645'
                            : 'var(--tv-text-secondary)',
                      }}
                    >
                      {r.signal}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
