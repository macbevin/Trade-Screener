import React, { useState } from 'react';
import { Pin, Plus, RotateCw, X } from 'lucide-react';
import { ChartType, MarketSymbol, Timeframe } from '../../types';

export interface WorkspaceTab {
  id: string;
  symbol: MarketSymbol;
  timeframe: Timeframe;
  chartType: ChartType;
  pinned?: boolean;
}

interface WorkspaceTabsProps {
  tabs: WorkspaceTab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onAddTab: () => void;
  onTogglePinTab?: (id: string) => void;
  onReloadTab?: (id: string) => void;
  onReorderTabs?: (fromId: string, toId: string) => void;
  reloadingTabId?: string | null;
}

export const WorkspaceTabs: React.FC<WorkspaceTabsProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onAddTab,
  onTogglePinTab,
  onReloadTab,
  onReorderTabs,
  reloadingTabId,
}) => {
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const [dragOverTabId, setDragOverTabId] = useState<string | null>(null);

  const orderedTabs = [
    ...tabs.filter((t) => t.pinned),
    ...tabs.filter((t) => !t.pinned),
  ];

  return (
    <div className="tv-tabs-bar">
      {orderedTabs.map((tab) => {
        const isActive = tab.id === activeTabId;
        const isPinned = Boolean(tab.pinned);
        const isDragOver = dragOverTabId === tab.id && draggedTabId !== tab.id;
        return (
          <div
            key={tab.id}
            draggable={Boolean(onReorderTabs)}
            onDragStart={(e) => {
              setDraggedTabId(tab.id);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', tab.id);
            }}
            onDragOver={(e) => {
              if (!draggedTabId || draggedTabId === tab.id) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
              if (dragOverTabId !== tab.id) setDragOverTabId(tab.id);
            }}
            onDragLeave={() => {
              if (dragOverTabId === tab.id) setDragOverTabId(null);
            }}
            onDrop={(e) => {
              e.preventDefault();
              const fromId = draggedTabId || e.dataTransfer.getData('text/plain');
              if (fromId && fromId !== tab.id) {
                onReorderTabs?.(fromId, tab.id);
              }
              setDraggedTabId(null);
              setDragOverTabId(null);
            }}
            onDragEnd={() => {
              setDraggedTabId(null);
              setDragOverTabId(null);
            }}
            className={`tv-tab-item ${isActive ? 'active' : ''}`}
            style={{
              borderBottom: isPinned ? '2px solid var(--tv-accent)' : undefined,
              borderLeft: isDragOver ? '2px solid var(--tv-accent)' : undefined,
              opacity: draggedTabId === tab.id ? 0.55 : 1,
              cursor: onReorderTabs ? 'grab' : 'pointer',
            }}
            onClick={() => onSelectTab(tab.id)}
            onContextMenu={(e) => {
              e.preventDefault();
              onTogglePinTab?.(tab.id);
            }}
            title={`${tab.symbol.symbol} • ${tab.timeframe}${isPinned ? ' (Pinned — Right-click or click pin to unpin)' : ' (Click pin or right-click to pin)'}`}
          >
            {onTogglePinTab && (
              <button
                className="tv-tab-close"
                style={{
                  opacity: isPinned ? 1 : 0.45,
                  color: isPinned ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                  marginLeft: -2,
                  marginRight: 2,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePinTab(tab.id);
                }}
                title={isPinned ? 'Unpin Tab' : 'Pin Tab'}
              >
                <Pin size={11} style={{ transform: isPinned ? 'rotate(0deg)' : 'rotate(45deg)' }} />
              </button>
            )}
            <span>{tab.symbol.symbol}</span>
            <span style={{ fontSize: 10, opacity: 0.7 }}>{tab.timeframe}</span>

            {onReloadTab && (
              <button
                className="tv-tab-close"
                style={{
                  opacity: reloadingTabId === tab.id ? 1 : 0.6,
                  color: reloadingTabId === tab.id ? 'var(--tv-accent)' : 'var(--tv-text-secondary)',
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onReloadTab(tab.id);
                }}
                title={`Reload ${tab.symbol.symbol} (${tab.timeframe})`}
              >
                <RotateCw
                  size={11}
                  style={{
                    transition: 'transform 0.35s ease',
                    transform: reloadingTabId === tab.id ? 'rotate(360deg)' : 'none',
                  }}
                />
              </button>
            )}

            {tabs.length > 1 && !isPinned && (
              <button
                className="tv-tab-close"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(tab.id);
                }}
                title="Close Tab"
              >
                <X size={12} />
              </button>
            )}
          </div>
        );
      })}

      <button className="tv-tab-add" onClick={onAddTab} title="New Symbol Tab (+)">
        <Plus size={15} />
      </button>
    </div>
  );
};