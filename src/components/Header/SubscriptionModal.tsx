import React, { useState } from 'react';
import { X, CheckCircle2, Crown, Shield, Sparkles } from 'lucide-react';
import { AuthUser, BIRTHDAY_TREAT_END_MS, UserEntitlements } from '../../services/authClient';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AuthUser | null;
  entitlements: UserEntitlements;
  lockedFeatureReason?: string | null;
  onOpenAuthModal: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  user,
  entitlements,
  lockedFeatureReason,
  onOpenAuthModal,
}) => {
  const [annual, setAnnual] = useState(true);
  const [currency, setCurrency] = useState<'USD' | 'INR'>('USD');
  const [selectedPlanNotice, setSelectedPlanNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  const remainingMs = Math.max(0, BIRTHDAY_TREAT_END_MS - Date.now());
  const remDays = Math.floor(remainingMs / 86400000);
  const remHrs = Math.floor((remainingMs % 86400000) / 3600000);

  const proPrice = currency === 'USD' ? (annual ? '$6.50' : '$10') : annual ? '₹259' : '₹399';
  const elitePrice = currency === 'USD' ? (annual ? '$14' : '$22') : annual ? '₹585' : '₹899';
  const freePrice = currency === 'USD' ? '$0' : '₹0';
  const periodLabel = annual ? '/ mo (billed yearly)' : '/ month';

  const handleSelectPlan = (planName: 'Pro' | 'Elite') => {
    if (!user) {
      onClose();
      onOpenAuthModal();
      return;
    }
    if (entitlements.isAdmin) {
      setSelectedPlanNotice('Your Admin account already has permanent unlimited access to all Pro & Elite features.');
      return;
    }
    setSelectedPlanNotice(
      `To activate ${planName}, complete payment via Razorpay/Stripe checkout or contact Admin (${user.email}) for instant activation.`
    );
  };

  return (
    <div
      className="tv-modal-backdrop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9998,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        backgroundColor: 'rgba(8, 11, 18, 0.72)',
        backdropFilter: 'blur(6px)',
      }}
    >
      <div
        className="tv-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(880px, 96vw)',
          maxHeight: '92dvh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: 12,
          backgroundColor: 'var(--tv-bg-secondary)',
          border: '1px solid var(--tv-border)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
        }}
      >
        {/* Header */}
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Crown size={17} color="#ffb703" />
            <span>Trade Screener Plans</span>
            {entitlements.isAdmin && (
              <span
                style={{
                  fontSize: 10.5,
                  padding: '2px 8px',
                  borderRadius: 999,
                  backgroundColor: 'rgba(8, 153, 129, 0.18)',
                  color: '#089981',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Shield size={11} /> Admin · Unlimited
              </span>
            )}
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Status / Feature Lock Banner */}
          {entitlements.isAdmin ? (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                backgroundColor: 'rgba(8, 153, 129, 0.12)',
                border: '1px solid rgba(8, 153, 129, 0.35)',
                fontSize: 12.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <strong style={{ color: '#089981' }}>Admin Unlimited Access Active</strong>
                <div style={{ color: 'var(--tv-text-secondary)', fontSize: 11.5, marginTop: 2 }}>
                  All Pro &amp; Elite features (4-chart layouts, Bar Replay, FRVP, Unlimited Indicators, Cloud Sync) are permanently unlocked for your account.
                </div>
              </div>
              <span style={{ fontSize: 11, fontWeight: 800, padding: '3px 8px', borderRadius: 6, background: '#089981', color: '#fff' }}>
                ADMIN
              </span>
            </div>
          ) : entitlements.isBirthdayTreatActive ? (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                backgroundColor: 'rgba(41, 98, 255, 0.14)',
                border: '1px solid rgba(41, 98, 255, 0.4)',
                fontSize: 12.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={15} color="#ffb703" />
                <span>
                  <strong>Birthday Treat Active!</strong> All Pro &amp; Elite features are unlocked free for everyone.
                </span>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'var(--tv-accent)', color: '#fff' }}>
                {remDays}d {remHrs}h left
              </span>
            </div>
          ) : lockedFeatureReason ? (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                backgroundColor: 'rgba(255, 183, 3, 0.12)',
                border: '1px solid rgba(255, 183, 3, 0.4)',
                fontSize: 12.5,
              }}
            >
              <strong style={{ color: '#ffb703' }}>Unlock {lockedFeatureReason}</strong>
              <div style={{ color: 'var(--tv-text-secondary)', fontSize: 11.5, marginTop: 2 }}>
                Upgrade to Trade Screener Pro or Elite to use {lockedFeatureReason} and sync across Web &amp; Android.
              </div>
            </div>
          ) : null}

          {selectedPlanNotice && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 8,
                backgroundColor: 'rgba(41, 98, 255, 0.12)',
                border: '1px solid rgba(41, 98, 255, 0.35)',
                fontSize: 12,
                color: 'var(--tv-text-primary)',
              }}
            >
              {selectedPlanNotice}
            </div>
          )}

          {/* Billing & Currency Controls */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'inline-flex', padding: 3, borderRadius: 8, border: '1px solid var(--tv-border)', backgroundColor: 'var(--tv-bg-primary)' }}>
              <button
                type="button"
                className="tv-btn"
                onClick={() => setAnnual(false)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  borderRadius: 6,
                  backgroundColor: !annual ? 'var(--tv-accent)' : 'transparent',
                  color: !annual ? '#ffffff' : 'var(--tv-text-secondary)',
                }}
              >
                Monthly
              </button>
              <button
                type="button"
                className="tv-btn"
                onClick={() => setAnnual(true)}
                style={{
                  height: 28,
                  padding: '0 12px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  borderRadius: 6,
                  backgroundColor: annual ? 'var(--tv-accent)' : 'transparent',
                  color: annual ? '#ffffff' : 'var(--tv-text-secondary)',
                }}
              >
                Annual (Save 35%)
              </button>
            </div>

            <div style={{ display: 'inline-flex', padding: 3, borderRadius: 8, border: '1px solid var(--tv-border)', backgroundColor: 'var(--tv-bg-primary)' }}>
              <button
                type="button"
                className="tv-btn"
                onClick={() => setCurrency('USD')}
                style={{
                  height: 28,
                  padding: '0 10px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  borderRadius: 6,
                  backgroundColor: currency === 'USD' ? 'var(--tv-bg-tertiary)' : 'transparent',
                  color: currency === 'USD' ? 'var(--tv-text-primary)' : 'var(--tv-text-secondary)',
                }}
              >
                USD ($)
              </button>
              <button
                type="button"
                className="tv-btn"
                onClick={() => setCurrency('INR')}
                style={{
                  height: 28,
                  padding: '0 10px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  borderRadius: 6,
                  backgroundColor: currency === 'INR' ? 'var(--tv-bg-tertiary)' : 'transparent',
                  color: currency === 'INR' ? 'var(--tv-text-primary)' : 'var(--tv-text-secondary)',
                }}
              >
                INR (₹)
              </button>
            </div>
          </div>

          {/* 3 Plan Cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: 12,
            }}
          >
            {/* Starter Free */}
            <div
              style={{
                borderRadius: 12,
                border: '1px solid var(--tv-border)',
                backgroundColor: 'var(--tv-bg-primary)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>Starter</span>
                  <span style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 999, border: '1px solid var(--tv-border)', color: 'var(--tv-text-secondary)' }}>
                    Free
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: 26, fontWeight: 800 }}>{freePrice}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>/ month</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12, borderTop: '1px solid var(--tv-border)', paddingTop: 10 }}>
                  {[
                    '1 Chart per layout',
                    'Up to 4 Indicators per chart',
                    'Core Drawing Tools (Path, Curve, Fib)',
                    '1 Watchlist & 2 Price Alerts',
                    'Chart Screenshots',
                  ].map((f) => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <CheckCircle2 size={13} color="#089981" style={{ flexShrink: 0 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="tv-btn"
                disabled
                style={{
                  width: '100%',
                  height: 36,
                  borderRadius: 8,
                  border: '1px solid var(--tv-border)',
                  fontSize: 12,
                  fontWeight: 600,
                  opacity: 0.75,
                }}
              >
                {entitlements.effectivePlan === 'free' ? 'Current Plan' : 'Included'}
              </button>
            </div>

            {/* Pro */}
            <div
              style={{
                borderRadius: 12,
                border: '2px solid var(--tv-accent)',
                backgroundColor: 'var(--tv-bg-primary)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
                position: 'relative',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: -10,
                  right: 14,
                  fontSize: 10,
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: 999,
                  backgroundColor: 'var(--tv-accent)',
                  color: '#ffffff',
                }}
              >
                MOST POPULAR
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span style={{ fontSize: 15, fontWeight: 700 }}>Pro</span>
                <div>
                  <span style={{ fontSize: 26, fontWeight: 800 }}>{proPrice}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>{periodLabel}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12, borderTop: '1px solid var(--tv-border)', paddingTop: 10 }}>
                  {[
                    '4 Charts per layout (2x1, 1x2, 2x2)',
                    'Unlimited Indicators & Templates',
                    'Bar Replay Mode',
                    'Fixed Range Volume Profile (FRVP)',
                    'Unlimited Watchlists & 30 Alerts',
                    'Web & Android Cloud Sync',
                  ].map((f) => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <CheckCircle2 size={13} color="#089981" style={{ flexShrink: 0 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="tv-btn tv-btn-primary"
                onClick={() => handleSelectPlan('Pro')}
                style={{ width: '100%', height: 36, borderRadius: 8, fontSize: 12.5, fontWeight: 700 }}
              >
                {entitlements.isAdmin
                  ? 'Unlocked for Admin'
                  : entitlements.isBirthdayTreatActive
                  ? 'Active via Birthday Treat'
                  : entitlements.effectivePlan === 'pro'
                  ? 'Current Plan'
                  : 'Start 7-Day Free Trial'}
              </button>
            </div>

            {/* Elite */}
            <div
              style={{
                borderRadius: 12,
                border: '1px solid var(--tv-border)',
                backgroundColor: 'var(--tv-bg-primary)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>Elite</span>
                  <span style={{ fontSize: 10.5, padding: '2px 8px', borderRadius: 999, backgroundColor: 'rgba(255, 183, 3, 0.16)', color: '#ffb703', fontWeight: 700 }}>
                    Power Trader
                  </span>
                </div>
                <div>
                  <span style={{ fontSize: 26, fontWeight: 800 }}>{elitePrice}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--tv-text-secondary)', marginLeft: 4 }}>{periodLabel}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12, borderTop: '1px solid var(--tv-border)', paddingTop: 10 }}>
                  {[
                    'Everything in Pro',
                    'Full Pine Script Backtester',
                    'Unlimited Alerts & Webhooks',
                    'Multi-device Simultaneous Sync',
                    'Custom Screenshot Account Name',
                  ].map((f) => (
                    <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <CheckCircle2 size={13} color="#089981" style={{ flexShrink: 0 }} />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="tv-btn"
                onClick={() => handleSelectPlan('Elite')}
                style={{
                  width: '100%',
                  height: 36,
                  borderRadius: 8,
                  border: '1px solid var(--tv-border)',
                  backgroundColor: 'var(--tv-bg-tertiary)',
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                {entitlements.isAdmin
                  ? 'Unlocked for Admin'
                  : entitlements.isBirthdayTreatActive
                  ? 'Active via Birthday Treat'
                  : entitlements.effectivePlan === 'elite'
                  ? 'Current Plan'
                  : 'Upgrade to Elite'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
