import React, { useEffect, useState, useCallback } from 'react';
import { Calendar, RefreshCw } from 'lucide-react';

interface LiveCalendarEvent {
  id: string;
  title: string;
  currency: string;
  date: string;
  impact: 'high' | 'medium' | 'low' | 'holiday';
  actual?: string;
  forecast?: string;
  previous?: string;
}

const CURRENCY_COUNTRY: Record<string, string> = {
  USD: 'United States',
  EUR: 'Eurozone',
  GBP: 'United Kingdom',
  JPY: 'Japan',
  AUD: 'Australia',
  CAD: 'Canada',
  CHF: 'Switzerland',
  NZD: 'New Zealand',
  CNY: 'China',
  INR: 'India',
};

function formatEventTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return isoDate;
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const EconomicCalendar: React.FC = () => {
  const [events, setEvents] = useState<LiveCalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [impactFilter, setImpactFilter] = useState<'all' | 'high' | 'medium'>('all');

  const loadCalendar = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/calendar');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rawList = Array.isArray(data?.events) ? data.events : [];
      const mapped: LiveCalendarEvent[] = rawList.map((ev: any, idx: number) => {
        const impRaw = String(ev.impact || 'Low').toLowerCase();
        const impact: LiveCalendarEvent['impact'] =
          impRaw === 'high'
            ? 'high'
            : impRaw === 'medium'
            ? 'medium'
            : impRaw === 'holiday'
            ? 'holiday'
            : 'low';
        return {
          id: `${ev.country || 'GLB'}_${ev.date || idx}_${ev.title || idx}`,
          title: String(ev.title || ''),
          currency: String(ev.country || 'USD').toUpperCase(),
          date: String(ev.date || ''),
          impact,
          actual: ev.actual ? String(ev.actual) : undefined,
          forecast: ev.forecast ? String(ev.forecast) : undefined,
          previous: ev.previous ? String(ev.previous) : undefined,
        };
      });
      setEvents(mapped);
    } catch {
      setError('Unable to load live economic calendar.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  const filtered = events.filter((ev) => {
    if (impactFilter === 'high') return ev.impact === 'high';
    if (impactFilter === 'medium') return ev.impact === 'high' || ev.impact === 'medium';
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13 }}>
          <Calendar size={16} color="var(--tv-accent)" />
          <span>Economic Calendar</span>
        </div>
        <button
          type="button"
          className="tv-btn tv-btn-icon"
          onClick={loadCalendar}
          title="Refresh calendar"
          style={{ width: 24, height: 24 }}
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* Impact Filter */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
        {([
          { id: 'all', label: 'All' },
          { id: 'medium', label: 'Med+' },
          { id: 'high', label: 'High Impact' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className="tv-btn"
            onClick={() => setImpactFilter(tab.id)}
            style={{
              height: 24,
              padding: '0 8px',
              fontSize: 10.5,
              fontWeight: 600,
              borderRadius: 4,
              border: '1px solid var(--tv-border)',
              backgroundColor: impactFilter === tab.id ? 'var(--tv-accent)' : 'transparent',
              color: impactFilter === tab.id ? '#ffffff' : 'var(--tv-text-secondary)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {loading && events.length === 0 ? (
          <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: 'var(--tv-text-secondary)' }}>
            Loading live economic events...
          </div>
        ) : error && events.length === 0 ? (
          <div style={{ padding: 12, textAlign: 'center', fontSize: 12, color: 'var(--tv-text-secondary)' }}>
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 12, textAlign: 'center', fontSize: 12, color: 'var(--tv-text-secondary)' }}>
            No matching events this week.
          </div>
        ) : (
          filtered.map((event) => {
            const impactColor =
              event.impact === 'high'
                ? 'var(--tv-red)'
                : event.impact === 'medium'
                ? 'var(--tv-yellow)'
                : event.impact === 'holiday'
                ? '#787b86'
                : '#2962ff';

            return (
              <div
                key={event.id}
                style={{
                  padding: 10,
                  backgroundColor: 'var(--tv-bg-tertiary)',
                  borderRadius: 6,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  borderLeft: `3px solid ${impactColor}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11 }}>
                  <span style={{ fontWeight: 700, color: 'var(--tv-text-primary)' }}>
                    {event.currency} · {CURRENCY_COUNTRY[event.currency] || event.currency}
                  </span>
                  <span style={{ color: 'var(--tv-text-secondary)', fontFamily: 'var(--tv-mono-font)' }}>
                    {formatEventTime(event.date)}
                  </span>
                </div>

                <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.3 }}>
                  {event.title}
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 10,
                    fontFamily: 'var(--tv-mono-font)',
                    backgroundColor: 'var(--tv-bg-primary)',
                    padding: '4px 8px',
                    borderRadius: 4,
                    marginTop: 2,
                  }}
                >
                  <span>
                    Act: <strong style={{ color: event.actual ? 'var(--tv-green)' : 'var(--tv-text-secondary)' }}>{event.actual || '-'}</strong>
                  </span>
                  <span>
                    Fcst: <span>{event.forecast || '-'}</span>
                  </span>
                  <span>
                    Prev: <span>{event.previous || '-'}</span>
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
