import React from 'react';
import { X, Eye, EyeOff, Trash2, Settings, Layers, PenTool } from 'lucide-react';
import { DrawingElement, IndicatorConfig } from '../../types';

interface ObjectTreeModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeIndicators: IndicatorConfig[];
  drawings: DrawingElement[];
  onToggleIndicatorVisibility: (id: string) => void;
  onConfigureIndicator: (ind: IndicatorConfig) => void;
  onRemoveIndicator: (id: string) => void;
  onDeleteDrawing: (id: string) => void;
  onClearAllDrawings: () => void;
}

export const ObjectTreeModal: React.FC<ObjectTreeModalProps> = ({
  isOpen,
  onClose,
  activeIndicators,
  drawings,
  onToggleIndicatorVisibility,
  onConfigureIndicator,
  onRemoveIndicator,
  onDeleteDrawing,
  onClearAllDrawings,
}) => {
  if (!isOpen) return null;

  return (
    <div className="tv-modal-backdrop" style={{ zIndex: 170 }} onClick={onClose}>
      <div
        className="tv-modal"
        style={{ width: 'min(480px, 95vw)', maxHeight: '85dvh', display: 'flex', flexDirection: 'column' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={16} color="var(--tv-accent)" />
            <span>Object Tree ({activeIndicators.length + drawings.length})</span>
          </div>
          <button className="tv-btn tv-btn-icon" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--tv-text-secondary)', textTransform: 'uppercase', marginBottom: 6 }}>
              Indicators ({activeIndicators.length})
            </div>
            {activeIndicators.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)', padding: '8px 0' }}>
                No active indicators on this chart.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {activeIndicators.map((ind) => {
                  const visible = ind.visible !== false;
                  return (
                    <div
                      key={ind.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 10px',
                        borderRadius: 6,
                        backgroundColor: 'var(--tv-bg-primary)',
                        border: '1px solid var(--tv-border)',
                        opacity: visible ? 1 : 0.55,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <span
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            backgroundColor: ind.color || 'var(--tv-accent)',
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ fontSize: 12.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ind.name}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          className="tv-btn tv-btn-icon"
                          onClick={() => onToggleIndicatorVisibility(ind.id)}
                          title={visible ? 'Hide' : 'Show'}
                        >
                          {visible ? <Eye size={14} /> : <EyeOff size={14} />}
                        </button>
                        <button
                          className="tv-btn tv-btn-icon"
                          onClick={() => {
                            onClose();
                            onConfigureIndicator(ind);
                          }}
                          title="Settings"
                        >
                          <Settings size={14} />
                        </button>
                        <button
                          className="tv-btn tv-btn-icon"
                          onClick={() => onRemoveIndicator(ind.id)}
                          title="Remove"
                          style={{ color: '#f23645' }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--tv-text-secondary)', textTransform: 'uppercase' }}>
                Drawings ({drawings.length})
              </span>
              {drawings.length > 0 && (
                <button
                  onClick={onClearAllDrawings}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#f23645',
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Clear All
                </button>
              )}
            </div>
            {drawings.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)', padding: '8px 0' }}>
                No drawings on this symbol.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {drawings.map((d) => (
                  <div
                    key={d.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 6,
                      backgroundColor: 'var(--tv-bg-primary)',
                      border: '1px solid var(--tv-border)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <PenTool size={13} color={d.color || 'var(--tv-accent)'} />
                      <span style={{ fontSize: 12.5, fontWeight: 600, textTransform: 'capitalize' }}>
                        {d.tool.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <button
                      className="tv-btn tv-btn-icon"
                      onClick={() => onDeleteDrawing(d.id)}
                      title="Delete Drawing"
                      style={{ color: '#f23645' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
