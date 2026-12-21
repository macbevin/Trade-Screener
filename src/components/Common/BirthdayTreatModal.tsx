import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X, CheckCircle2, PartyPopper } from 'lucide-react';

const TREAT_END_MS = new Date('2026-12-28T23:59:59+05:30').getTime();

interface BirthdayTreatModalProps {
  isWidgetMode?: boolean;
  userId?: string;
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return 'Ended';
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hrs}h ${mins}m left`;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s left`;
  return `${mins}m ${secs}s left`;
}

export const BirthdayTreatModal: React.FC<BirthdayTreatModalProps> = ({
  isWidgetMode = false,
  userId = 'guest',
}) => {
  const seenKey = `tv_birthday_treat_2026_seen_v2_${userId}`;

  const [isOpen, setIsOpen] = useState<boolean>(() => {
    if (isWidgetMode) return false;
    if (Date.now() > TREAT_END_MS) return false;
    try {
      return localStorage.getItem(`tv_birthday_treat_2026_seen_v2_${userId}`) !== '1';
    } catch {
      return true;
    }
  });

  const [remainingMs, setRemainingMs] = useState<number>(() => Math.max(0, TREAT_END_MS - Date.now()));
  const [burstSeed, setBurstSeed] = useState<number>(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (isWidgetMode || Date.now() > TREAT_END_MS) {
      setIsOpen(false);
      return;
    }
    try {
      const seen = localStorage.getItem(seenKey) === '1';
      if (!seen) {
        setIsOpen(true);
        setBurstSeed((s) => s + 1);
      } else {
        setIsOpen(false);
      }
    } catch {
      setIsOpen(true);
    }
  }, [seenKey, isWidgetMode]);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setInterval(() => {
      const rem = Math.max(0, TREAT_END_MS - Date.now());
      setRemainingMs(rem);
      if (rem <= 0) setIsOpen(false);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const colors = ['#2962ff', '#089981', '#f23645', '#ffb703', '#00e6b4', '#a855f7', '#ffffff'];
    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      w: number;
      h: number;
      color: string;
      rot: number;
      vRot: number;
      alpha: number;
      shape: 'rect' | 'circle';
    }

    const particles: Particle[] = [];
    const spawnPopper = (originX: number, originY: number, baseAngle: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (Math.random() - 0.5) * 0.85;
        const speed = 7 + Math.random() * 13;
        particles.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2,
          w: 6 + Math.random() * 6,
          h: 4 + Math.random() * 5,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.25,
          alpha: 1,
          shape: Math.random() > 0.25 ? 'rect' : 'circle',
        });
      }
    };

    const w = canvas.width;
    const h = canvas.height;
    // Left, Right, and Center-top popper bursts
    spawnPopper(w * 0.08, h * 0.85, -Math.PI / 3, 65);
    spawnPopper(w * 0.92, h * 0.85, (-2 * Math.PI) / 3, 65);
    spawnPopper(w * 0.5, h * 0.15, Math.PI / 2, 45);

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.28;
        p.rot += p.vRot;
        if (p.y > canvas.height * 0.72) {
          p.alpha -= 0.014;
        }
        if (p.alpha <= 0) continue;
        alive++;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      if (alive > 0) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isOpen, burstSeed]);

  if (!isOpen || remainingMs <= 0) return null;

  const handleClose = () => {
    try {
      localStorage.setItem(seenKey, '1');
    } catch {}
    setIsOpen(false);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        backgroundColor: 'rgba(8, 11, 18, 0.72)',
        backdropFilter: 'blur(6px)',
      }}
      onClick={handleClose}
    >
      {/* Fullscreen Party Popper Confetti Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 10000,
        }}
      />

      {/* Celebration Popup Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          zIndex: 10001,
          width: 'min(440px, 95vw)',
          borderRadius: 16,
          backgroundColor: 'var(--tv-bg-secondary)',
          border: '1px solid rgba(41, 98, 255, 0.45)',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 183, 3, 0.15)',
          padding: 22,
          color: 'var(--tv-text-primary)',
          overflow: 'hidden',
        }}
      >
        <button
          type="button"
          className="tv-btn tv-btn-icon"
          onClick={handleClose}
          title="Close"
          style={{ position: 'absolute', top: 12, right: 12 }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #2962ff, #089981)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              boxShadow: '0 8px 24px rgba(41, 98, 255, 0.4)',
            }}
          >
            🎂
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 999,
              backgroundColor: 'rgba(255, 183, 3, 0.16)',
              border: '1px solid rgba(255, 183, 3, 0.4)',
              color: '#ffb703',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 0.3,
            }}
          >
            <Sparkles size={12} />
            <span>1-WEEK BIRTHDAY TREAT · {formatRemaining(remainingMs)}</span>
          </div>

          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, letterSpacing: -0.3 }}>
            Birthday Treat for Subscribers!
          </h2>

          <p style={{ margin: 0, fontSize: 13, color: 'var(--tv-text-secondary)', lineHeight: 1.5 }}>
            To celebrate today&apos;s birthday, every feature on <strong style={{ color: 'var(--tv-text-primary)' }}>Trade Screener</strong> is unlocked free for everyone for <strong>7 full days</strong>!
          </p>

          <div
            style={{
              width: '100%',
              marginTop: 4,
              padding: 12,
              borderRadius: 10,
              backgroundColor: 'var(--tv-bg-primary)',
              border: '1px solid var(--tv-border)',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 8,
              textAlign: 'left',
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {[
              '4-Chart Layouts (2x2)',
              'Bar Replay Mode',
              'Volume Profile (FRVP)',
              'Unlimited Indicators',
              'Cloud Sync & Alerts',
              'All Drawing Tools',
            ].map((item) => (
              <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={14} color="#089981" style={{ flexShrink: 0 }} />
                <span>{item}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, width: '100%', marginTop: 6 }}>
            <button
              type="button"
              className="tv-btn"
              onClick={() => setBurstSeed((s) => s + 1)}
              title="Pop confetti again!"
              style={{
                height: 38,
                padding: '0 12px',
                borderRadius: 8,
                border: '1px solid var(--tv-border)',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <PartyPopper size={14} color="#ffb703" />
              <span>Pop!</span>
            </button>
            <button
              type="button"
              className="tv-btn tv-btn-primary"
              onClick={handleClose}
              style={{
                flex: 1,
                height: 38,
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              Claim Free 7-Day Access
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
