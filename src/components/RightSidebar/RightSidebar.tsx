import React, { useState } from 'react';
import {
  List,
  Layers,
  ArrowDownUp,
  Gauge,
  Info,
  Newspaper,
  Calendar,
  Bell,
  ChevronRight,
  ChevronLeft,
  Minus,
  Plus,
} from 'lucide-react';
import {
  MarketSymbol,
  OrderBookEntry,
  TradeTick,
  Candle,
  PriceAlert,
  PaperOrder,
} from '../../types';
import { Watchlist } from './Watchlist';
import { OrderBook } from './OrderBook';
import { RecentTrades } from './RecentTrades';
import { TechnicalGauge } from './TechnicalGauge';
import { SymbolDetails } from './SymbolDetails';
import { MarketNews } from './MarketNews';
import { EconomicCalendar } from './EconomicCalendar';
import { OrderEntryWidget } from './OrderEntryWidget';

interface RightSidebarProps {
  currentSymbol: MarketSymbol;
  onSelectSymbol: (symbol: MarketSymbol) => void;
  bids: OrderBookEntry[];
  asks: OrderBookEntry[];
  trades: TradeTick[];
  candles: Candle[];
  alerts: PriceAlert[];
  onOpenAlertsModal: () => void;
  onExecuteOrder: (order: PaperOrder) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

type SidebarTab =
  | 'watchlist'
  | 'orderbook'
  | 'trades'
  | 'alerts'
  | 'technicals'
  | 'details'
  | 'calendar'
  | 'news';

export const RightSidebar: React.FC<RightSidebarProps> = ({
  currentSymbol,
  onSelectSymbol,
  bids,
  asks,
  trades,
  candles,
  alerts,
  onOpenAlertsModal,
  onExecuteOrder,
  mobileOpen,
  onCloseMobile,
}) => {
  const [activeTab, setActiveTab] = useState<SidebarTab>('watchlist');
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    try {
      const saved = parseInt(localStorage.getItem('tv_sidebar_width_v1') || '', 10);
      if (saved >= 220 && saved <= 620) return saved;
    } catch {}
    return 330;
  });
  const [isResizing, setIsResizing] = useState(false);

  const updateSidebarWidth = (next: number) => {
    const clamped = Math.max(220, Math.min(620, Math.round(next)));
    setSidebarWidth(clamped);
    try {
      localStorage.setItem('tv_sidebar_width_v1', String(clamped));
    } catch {}
    window.dispatchEvent(new Event('resize'));
  };

  const handleStartResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    setIsResizing(true);

    const onMove = (ev: PointerEvent) => {
      const delta = startX - ev.clientX;
      updateSidebarWidth(startW + delta);
    };
    const onUp = () => {
      setIsResizing(false);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  if (isCollapsed && !mobileOpen) {
    return (
      <div
        className="tv-sidebar-collapsed"
        style={{
          width: 38,
          backgroundColor: 'var(--tv-bg-secondary)',
          borderLeft: '1px solid var(--tv-border)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '8px 0',
          gap: 8,
          zIndex: 20,
        }}
      >
        <button
          className="tv-btn tv-btn-icon"
          onClick={() => setIsCollapsed(false)}
          title="Expand Right Sidebar"
        >
          <ChevronLeft size={16} />
        </button>
        <button
          className="tv-btn tv-btn-icon"
          onClick={() => {
            setActiveTab('watchlist');
            setIsCollapsed(false);
          }}
          title="Watchlist"
        >
          <List size={16} />
        </button>
      </div>
    );
  }

  return (
    <aside
      className="tv-sidebar"
      style={{
        position: 'relative',
        width: mobileOpen ? undefined : sidebarWidth,
      }}
    >
      {/* Drag-to-resize handle on left edge (desktop) */}
      {!mobileOpen && (
        <div
          onPointerDown={handleStartResize}
          title="Drag to resize right panel"
          style={{
            position: 'absolute',
            left: -3,
            top: 0,
            bottom: 0,
            width: 6,
            cursor: 'ew-resize',
            zIndex: 35,
            backgroundColor: isResizing ? 'var(--tv-accent)' : 'transparent',
            transition: 'background-color 0.15s ease',
          }}
        />
      )}
      {/* Top Tab Bar */}
      <div className="tv-sidebar-tabs" style={{ overflowX: 'auto' }}>
        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'watchlist' ? 'active' : ''}`}
          onClick={() => setActiveTab('watchlist')}
          title="Watchlist"
        >
          <List size={13} style={{ marginRight: 3 }} />
          Watch
        </button>

        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'orderbook' ? 'active' : ''}`}
          onClick={() => setActiveTab('orderbook')}
          title="Order Book / DOM"
        >
          <Layers size={13} style={{ marginRight: 3 }} />
          DOM
        </button>

        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'trades' ? 'active' : ''}`}
          onClick={() => setActiveTab('trades')}
          title="Recent Trades Tape"
        >
          <ArrowDownUp size={13} style={{ marginRight: 3 }} />
          Trades
        </button>

        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'alerts' ? 'active' : ''}`}
          onClick={() => setActiveTab('alerts')}
          title="Price Alerts"
        >
          <Bell size={13} style={{ marginRight: 3 }} />
          Alerts
          {alerts.length > 0 && (
            <span
              style={{
                backgroundColor: 'var(--tv-accent)',
                color: 'white',
                borderRadius: 8,
                padding: '0 4px',
                fontSize: 9,
                marginLeft: 3,
              }}
            >
              {alerts.length}
            </span>
          )}
        </button>

        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'technicals' ? 'active' : ''}`}
          onClick={() => setActiveTab('technicals')}
          title="Technical Analysis Rating"
        >
          <Gauge size={13} />
        </button>

        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'calendar' ? 'active' : ''}`}
          onClick={() => setActiveTab('calendar')}
          title="Economic Calendar"
        >
          <Calendar size={13} />
        </button>

        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'news' ? 'active' : ''}`}
          onClick={() => setActiveTab('news')}
          title="Market News"
        >
          <Newspaper size={13} />
        </button>

        <button
          className={`tv-sidebar-tab-btn ${activeTab === 'details' ? 'active' : ''}`}
          onClick={() => setActiveTab('details')}
          title="Symbol Info"
        >
          <Info size={13} />
        </button>

        <button
          className="tv-btn tv-btn-icon"
          style={{ width: 22, height: 22, minWidth: 22 }}
          onClick={() => updateSidebarWidth(sidebarWidth - 40)}
          title="Decrease Right Panel Size"
        >
          <Minus size={12} />
        </button>

        <button
          className="tv-btn tv-btn-icon"
          style={{ width: 22, height: 22, minWidth: 22 }}
          onClick={() => updateSidebarWidth(sidebarWidth + 40)}
          title="Increase Right Panel Size"
        >
          <Plus size={12} />
        </button>

        <button
          className="tv-btn tv-btn-icon"
          style={{ width: 24, height: 24, minWidth: 24 }}
          onClick={() => setIsCollapsed(true)}
          title="Collapse Sidebar"
        >
          <ChevronRight size={13} />
        </button>
      </div>

      {/* Main Tab View */}
      <div className="tv-sidebar-content">
        {activeTab === 'watchlist' && (
          <Watchlist
            currentSymbol={currentSymbol}
            onSelectSymbol={(sym) => {
              onSelectSymbol(sym);
              if (mobileOpen) onCloseMobile?.();
            }}
          />
        )}

        {activeTab === 'orderbook' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 8, padding: 8 }}>
            <OrderEntryWidget currentSymbol={currentSymbol} onExecuteOrder={onExecuteOrder} />
            <div style={{ fontWeight: 600, fontSize: 12, marginTop: 4, padding: '0 4px' }}>
              Depth of Market (DOM)
            </div>
            <OrderBook currentSymbol={currentSymbol} bids={bids} asks={asks} />
          </div>
        )}

        {activeTab === 'trades' && (
          <RecentTrades currentSymbol={currentSymbol} trades={trades} />
        )}

        {activeTab === 'alerts' && (
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>Alerts Manager</span>
              <button
                className="tv-btn"
                style={{
                  backgroundColor: 'var(--tv-accent)',
                  color: '#ffffff',
                  fontSize: 11,
                  padding: '2px 8px',
                }}
                onClick={onOpenAlertsModal}
              >
                + New Alert
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {alerts.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--tv-text-secondary)', fontSize: 12, marginTop: 20 }}>
                  No alerts created yet. Click "+ New Alert" to set price breakout or support alerts.
                </div>
              ) : (
                alerts.map((alt) => (
                  <div
                    key={alt.id}
                    style={{
                      padding: 10,
                      backgroundColor: 'var(--tv-bg-tertiary)',
                      borderRadius: 6,
                      fontSize: 12,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                      <span>{alt.symbol}</span>
                      <span style={{ color: 'var(--tv-accent)' }}>
                        ${alt.targetPrice.toLocaleString()}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>
                      Condition: {alt.condition.replace('_', ' ')}
                    </div>
                    {alt.note && (
                      <div style={{ fontSize: 10, fontStyle: 'italic', color: 'var(--tv-text-secondary)' }}>
                        "{alt.note}"
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'technicals' && <TechnicalGauge candles={candles} />}
        {activeTab === 'calendar' && <EconomicCalendar />}
        {activeTab === 'details' && <SymbolDetails symbol={currentSymbol} />}
        {activeTab === 'news' && <MarketNews symbol={currentSymbol} />}
      </div>
    </aside>
  );
};
