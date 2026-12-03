import React from 'react';
import { Candle } from '../../types';
import { calculateEMA, calculateRSI } from '../../services/indicators';

interface TechnicalGaugeProps {
  candles: Candle[];
}

export const TechnicalGauge: React.FC<TechnicalGaugeProps> = ({ candles }) => {
  // Compute sentiment score from -100 (Strong Sell) to +100 (Strong Buy)
  let score = 15; // default moderate buy
  let rating: 'STRONG SELL' | 'SELL' | 'NEUTRAL' | 'BUY' | 'STRONG BUY' = 'BUY';
  let ratingColor = '#089981';

  if (candles.length > 25) {
    const rsiVals = calculateRSI(candles, 14);
    const lastRSI = rsiVals.length > 0 ? rsiVals[rsiVals.length - 1].value : 50;

    const ema9 = calculateEMA(candles, 9);
    const ema21 = calculateEMA(candles, 21);
    const lastEma9 = ema9[ema9.length - 1]?.value ?? 0;
    const lastEma21 = ema21[ema21.length - 1]?.value ?? 0;

    // RSI component
    let rsiScore = 0;
    if (lastRSI > 70) rsiScore = 40;
    else if (lastRSI > 55) rsiScore = 20;
    else if (lastRSI < 30) rsiScore = -40;
    else if (lastRSI < 45) rsiScore = -20;

    // EMA crossover component
    const trendScore = lastEma9 > lastEma21 ? 40 : -40;

    score = rsiScore + trendScore;

    if (score >= 50) {
      rating = 'STRONG BUY';
      ratingColor = '#089981';
    } else if (score >= 15) {
      rating = 'BUY';
      ratingColor = '#26a69a';
    } else if (score <= -50) {
      rating = 'STRONG SELL';
      ratingColor = '#f23645';
    } else if (score <= -15) {
      rating = 'SELL';
      ratingColor = '#ef5350';
    } else {
      rating = 'NEUTRAL';
      ratingColor = '#ffb703';
    }
  }

  // Needle angle: -90deg is Strong Sell, 0deg is Neutral, +90deg is Strong Buy
  const needleAngle = Math.max(-85, Math.min(85, (score / 100) * 85));

  return (
    <div className="tv-gauge-container">
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--tv-text-secondary)', marginBottom: 14 }}>
        Technical Summary
      </div>

      {/* Speedometer Arc */}
      <div className="tv-gauge-meter">
        <div className="tv-gauge-arc" />
        <div
          className="tv-gauge-needle"
          style={{ transform: `rotate(${needleAngle}deg)` }}
        />
      </div>

      {/* Rating Label */}
      <div className="tv-gauge-label" style={{ color: ratingColor }}>
        {rating}
      </div>

      {/* Breakdown Badges */}
      <div
        style={{
          display: 'flex',
          gap: 12,
          marginTop: 16,
          fontSize: 11,
          fontFamily: 'var(--tv-mono-font)',
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--tv-red)', fontWeight: 'bold' }}>3</div>
          <div style={{ color: 'var(--tv-text-secondary)' }}>Sell</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--tv-yellow)', fontWeight: 'bold' }}>8</div>
          <div style={{ color: 'var(--tv-text-secondary)' }}>Neutral</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--tv-green)', fontWeight: 'bold' }}>15</div>
          <div style={{ color: 'var(--tv-text-secondary)' }}>Buy</div>
        </div>
      </div>
    </div>
  );
};
