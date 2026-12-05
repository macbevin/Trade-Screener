import React, { useEffect, useRef } from 'react';
import {
  RotateCcw,
  BellPlus,
  TrendingUp,
  TrendingDown,
  Sun,
  Moon,
  Layers,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  XCircle,
  Settings,
  Check,
  ChevronRight,
  Maximize2,
  Copy,
  ChevronsUp,
  ChevronsDown,
  Clock,
  Sliders,
} from 'lucide-react';
import { ChartSettings, DrawingElement, MarketSymbol } from '../../types';

export interface ChartContextMenuProps {
  isOpen: boolean;
  x: number;
  y: number;
  price: number;
  targetDrawing?: DrawingElement | null;
  onClose: () => void;
  currentSymbol: MarketSymbol;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  chartSettings: ChartSettings;
  onUpdateChartSettings: (settings: ChartSettings) => void;
  onResetChart: () => void;
  onOpenSettings: () => void;
  onOpenAlertModal: (prefilledPrice?: number) => void;
  onOpenIndicatorsModal: () => void;
  onPlaceTrade: (side: 'buy' | 'sell', price: number, type: 'limit' | 'stop') => void;
  drawingsHidden: boolean;
  onToggleHideDrawings: () => void;
  drawingsLocked: boolean;
  onToggleLockDrawings: () => void;
  onClearAllDrawings: () => void;
  onClearAllIndicators: () => void;
  // Drawing specific
  onSelectDrawing?: (id: string) => void;
  onUpdateDrawing?: (drawing: DrawingElement) => void;
  onDeleteDrawing?: (id: string) => void;
  onCloneDrawing?: (id: string) => void;
  onBringToFront?: (id: string) => void;
  onSendToBack?: (id: string) => void;
}

export const ChartContextMenu: React.FC<ChartContextMenuProps> = ({
  isOpen,
  x,
  y,
  price,
  targetDrawing,
  onClose,
  currentSymbol,
  isDarkMode,
  onToggleTheme,
  chartSettings,
  onUpdateChartSettings,
  onResetChart,
  onOpenSettings,
  onOpenAlertModal,
  onOpenIndicatorsModal,
  onPlaceTrade,
  drawingsHidden,
  onToggleHideDrawings,
  drawingsLocked,
  onToggleLockDrawings,
  onClearAllDrawings,
  onClearAllIndicators,
  onSelectDrawing,
  onUpdateDrawing,
  onDeleteDrawing,
  onCloneDrawing,
  onBringToFront,
  onSendToBack,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Close when clicking/tapping outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleOutside = (e: Event) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('pointerdown', handleOutside, true);
    document.addEventListener('touchstart', handleOutside, true);
    document.addEventListener('mousedown', handleOutside, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handleOutside, true);
      document.removeEventListener('touchstart', handleOutside, true);
      document.removeEventListener('mousedown', handleOutside, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Viewport bounding clamp
  const menuWidth = 260;
  const menuHeight = targetDrawing ? 220 : 420;
  const safeX = Math.max(10, Math.min(x, window.innerWidth - menuWidth - 15));
  const safeY = Math.max(10, Math.min(y, window.innerHeight - menuHeight - 15));

  const digits = currentSymbol.digits ?? (currentSymbol.price < 0.05 ? 5 : currentSymbol.price < 1 ? 4 : currentSymbol.price < 10 ? 3 : 2);
  const formattedPrice = price ? price.toFixed(digits) : currentSymbol.price.toFixed(digits);

  return (
    <div
      ref={menuRef}
      className="tv-context-menu"
      style={{ left: safeX, top: safeY }}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
    >
      {targetDrawing ? (
        /* DRAWING SPECIFIC CONTEXT MENU */
        <>
          <div
            className="tv-context-item"
            onClick={() => {
              onSelectDrawing?.(targetDrawing.id);
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <Sliders size={15} color="var(--tv-accent)" />
              <span>Settings...</span>
            </div>
            <span className="tv-context-shortcut">Ctrl+,</span>
          </div>

          <div className="tv-context-divider" />

          <div
            className="tv-context-item"
            onClick={() => {
              onCloneDrawing?.(targetDrawing.id);
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <Copy size={15} />
              <span>Clone / Duplicate</span>
            </div>
            <span className="tv-context-shortcut">Ctrl+D</span>
          </div>

          <div
            className="tv-context-item"
            onClick={() => {
              onBringToFront?.(targetDrawing.id);
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <ChevronsUp size={15} />
              <span>Bring to Front</span>
            </div>
          </div>

          <div
            className="tv-context-item"
            onClick={() => {
              onSendToBack?.(targetDrawing.id);
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <ChevronsDown size={15} />
              <span>Send to Back</span>
            </div>
          </div>

          <div
            className="tv-context-item"
            onClick={() => {
              onUpdateDrawing?.({ ...targetDrawing, locked: !targetDrawing.locked });
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              {targetDrawing.locked ? <Unlock size={15} /> : <Lock size={15} />}
              <span>{targetDrawing.locked ? 'Unlock Drawing' : 'Lock Drawing'}</span>
            </div>
          </div>

          <div className="tv-context-divider" />

          <div
            className="tv-context-item danger"
            onClick={() => {
              onDeleteDrawing?.(targetDrawing.id);
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <Trash2 size={15} color="var(--tv-red)" />
              <span>Remove</span>
            </div>
            <span className="tv-context-shortcut">Del</span>
          </div>
        </>
      ) : (
        /* CANVAS / CHART CONTEXT MENU */
        <>
          {/* Reset chart view */}
          <div
            className="tv-context-item"
            onClick={() => {
              onResetChart();
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <RotateCcw size={15} />
              <span>Reset chart view</span>
            </div>
            <span className="tv-context-shortcut">Alt+R</span>
          </div>

          <div className="tv-context-divider" />

          {/* Add alert at clicked price */}
          <div
            className="tv-context-item"
            onClick={() => {
              onOpenAlertModal(price);
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <BellPlus size={15} color="var(--tv-accent)" />
              <span>Add alert at {formattedPrice}</span>
            </div>
            <span className="tv-context-shortcut">Alt+A</span>
          </div>

          {/* Trade Submenu */}
          <div className="tv-context-item tv-context-submenu">
            <div className="tv-context-item-left">
              <TrendingUp size={15} color="var(--tv-green)" />
              <span>Trade at {formattedPrice}</span>
            </div>
            <ChevronRight size={14} color="var(--tv-text-secondary)" />

            <div className="tv-context-submenu-content">
              <div
                className="tv-context-item"
                onClick={() => {
                  onPlaceTrade('buy', price, 'limit');
                  onClose();
                }}
              >
                <div className="tv-context-item-left">
                  <TrendingUp size={15} color="var(--tv-green)" />
                  <span>Buy (Long) Limit</span>
                </div>
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onPlaceTrade('sell', price, 'limit');
                  onClose();
                }}
              >
                <div className="tv-context-item-left">
                  <TrendingDown size={15} color="var(--tv-red)" />
                  <span>Sell (Short) Limit</span>
                </div>
              </div>
            </div>
          </div>

          <div className="tv-context-divider" />

          {/* Theme Submenu */}
          <div className="tv-context-item tv-context-submenu">
            <div className="tv-context-item-left">
              {isDarkMode ? <Moon size={15} /> : <Sun size={15} />}
              <span>Color theme</span>
            </div>
            <ChevronRight size={14} color="var(--tv-text-secondary)" />

            <div className="tv-context-submenu-content">
              <div
                className="tv-context-item"
                onClick={() => {
                  if (!isDarkMode) onToggleTheme();
                  onClose();
                }}
              >
                <span>Dark theme</span>
                {isDarkMode && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  if (isDarkMode) onToggleTheme();
                  onClose();
                }}
              >
                <span>Light theme</span>
                {!isDarkMode && <Check size={14} color="var(--tv-accent)" />}
              </div>
            </div>
          </div>

          {/* Price Scale Submenu */}
          <div className="tv-context-item tv-context-submenu">
            <div className="tv-context-item-left">
              <Maximize2 size={15} />
              <span>Price scale</span>
            </div>
            <ChevronRight size={14} color="var(--tv-text-secondary)" />

            <div className="tv-context-submenu-content">
              <div
                className="tv-context-item"
                onClick={() => {
                  onResetChart();
                  onClose();
                }}
              >
                <span>Auto (fit data)</span>
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({ ...chartSettings, priceScaleMode: 'normal' });
                  onClose();
                }}
              >
                <span>Regular</span>
                {chartSettings.priceScaleMode === 'normal' && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({ ...chartSettings, priceScaleMode: 'logarithmic' });
                  onClose();
                }}
              >
                <span>Logarithmic</span>
                {chartSettings.priceScaleMode === 'logarithmic' && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({ ...chartSettings, priceScaleMode: 'percentage' });
                  onClose();
                }}
              >
                <span>Percentage</span>
                {chartSettings.priceScaleMode === 'percentage' && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div className="tv-context-divider" />
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({
                    ...chartSettings,
                    showLastPriceLabel: !chartSettings.showLastPriceLabel,
                  });
                  onClose();
                }}
              >
                <span>Symbol Last Value Label</span>
                {chartSettings.showLastPriceLabel && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({
                    ...chartSettings,
                    showIndicatorLastValueLabels: chartSettings.showIndicatorLastValueLabels === false ? true : false,
                  });
                  onClose();
                }}
              >
                <span>Indicator Last Value Labels (SMA, etc.)</span>
                {chartSettings.showIndicatorLastValueLabels !== false && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({
                    ...chartSettings,
                    showBidAskPriceLabels: chartSettings.showBidAskPriceLabels === false ? true : false,
                  });
                  onClose();
                }}
              >
                <span>Bid and Ask Labels</span>
                {chartSettings.showBidAskPriceLabels !== false && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({
                    ...chartSettings,
                    showHighLowPriceLines: !chartSettings.showHighLowPriceLines,
                  });
                  onClose();
                }}
              >
                <span>High and Low Labels</span>
                {chartSettings.showHighLowPriceLines && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({ ...chartSettings, invertScale: !chartSettings.invertScale });
                  onClose();
                }}
              >
                <span>Invert scale</span>
                {chartSettings.invertScale && <Check size={14} color="var(--tv-accent)" />}
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onUpdateChartSettings({
                    ...chartSettings,
                    showCountdownTimer: !chartSettings.showCountdownTimer,
                  });
                  onClose();
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} color="var(--tv-accent)" />
                  <span>Countdown to bar close</span>
                </div>
                {chartSettings.showCountdownTimer && <Check size={14} color="var(--tv-accent)" />}
              </div>
            </div>
          </div>

          {/* Drawings Submenu */}
          <div className="tv-context-item tv-context-submenu">
            <div className="tv-context-item-left">
              {drawingsHidden ? <EyeOff size={15} /> : <Eye size={15} />}
              <span>Drawings</span>
            </div>
            <ChevronRight size={14} color="var(--tv-text-secondary)" />

            <div className="tv-context-submenu-content">
              <div
                className="tv-context-item"
                onClick={() => {
                  onToggleHideDrawings();
                  onClose();
                }}
              >
                <span>{drawingsHidden ? 'Show all drawings' : 'Hide all drawings'}</span>
              </div>
              <div
                className="tv-context-item"
                onClick={() => {
                  onToggleLockDrawings();
                  onClose();
                }}
              >
                <span>{drawingsLocked ? 'Unlock all drawings' : 'Lock all drawings'}</span>
              </div>
              <div className="tv-context-divider" />
              <div
                className="tv-context-item danger"
                onClick={() => {
                  onClearAllDrawings();
                  onClose();
                }}
              >
                <Trash2 size={14} color="var(--tv-red)" />
                <span>Remove all drawings</span>
              </div>
              <div
                className="tv-context-item danger"
                onClick={() => {
                  onClearAllIndicators();
                  onClose();
                }}
              >
                <XCircle size={14} color="var(--tv-red)" />
                <span>Remove all indicators</span>
              </div>
            </div>
          </div>

          <div className="tv-context-divider" />

          {/* Indicators dialog */}
          <div
            className="tv-context-item"
            onClick={() => {
              onOpenIndicatorsModal();
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <Layers size={15} />
              <span>Indicators...</span>
            </div>
            <span className="tv-context-shortcut">/</span>
          </div>

          {/* Chart Settings modal */}
          <div
            className="tv-context-item"
            onClick={() => {
              onOpenSettings();
              onClose();
            }}
          >
            <div className="tv-context-item-left">
              <Settings size={15} color="var(--tv-accent)" />
              <span>Settings...</span>
            </div>
            <span className="tv-context-shortcut">Ctrl+,</span>
          </div>
        </>
      )}
    </div>
  );
};