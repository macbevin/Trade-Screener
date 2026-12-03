import React from 'react';
import { Calendar, AlertCircle } from 'lucide-react';
import { ECONOMIC_CALENDAR_EVENTS } from '../../services/dataFeed';

export const EconomicCalendar: React.FC = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, padding: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, marginBottom: 12 }}>
        <Calendar size={16} color="var(--tv-accent)" />
        <span>Economic Calendar</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
        {ECONOMIC_CALENDAR_EVENTS.map((event) => {
          const impactColor =
            event.impact === 'high' ? 'var(--tv-red)' : event.impact === 'medium' ? 'var(--tv-yellow)' : '#2962ff';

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
                  {event.currency} • {event.country}
                </span>
                <span style={{ color: 'var(--tv-text-secondary)', fontFamily: 'var(--tv-mono-font)' }}>
                  {event.time}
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
                  Act: <strong style={{ color: 'var(--tv-green)' }}>{event.actual ?? '-'}</strong>
                </span>
                <span>
                  Fcst: <span>{event.forecast ?? '-'}</span>
                </span>
                <span>
                  Prev: <span>{event.previous ?? '-'}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
