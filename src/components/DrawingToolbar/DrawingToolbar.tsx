import React, { useState, useRef, useEffect } from 'react';
import {
  MousePointer,
  Crosshair,
  CircleDot,
  ArrowRight,
  Eraser,
  TrendingUp,
  Minus,
  MoveRight,
  Maximize2,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Square,
  Circle,
  Triangle,
  Type,
  MessageSquare,
  Tag,
  Paintbrush,
  Spline,
  Ruler,
  Calendar,
  ArrowUpDown,
  BarChartHorizontal,
  Magnet,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Trash2,
  Activity,
  Bookmark,
  Star,
  X,
  Clock,
} from 'lucide-react';
import { DrawingTool } from '../../types';

interface DrawingToolbarProps {
  activeTool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  magnetMode: boolean;
  onToggleMagnet: () => void;
  drawingsLocked: boolean;
  onToggleLock: () => void;
  drawingsHidden: boolean;
  onToggleHide: () => void;
  onClearAllDrawings: () => void;
  favoriteTools: DrawingTool[];
  onToggleFavorite: (tool: DrawingTool) => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface ToolGroupItem {
  id: DrawingTool;
  label: string;
  icon: React.ReactNode;
}

const CURSOR_TOOLS: ToolGroupItem[] = [
  { id: 'crosshair', label: 'Crosshair', icon: <Crosshair size={16} /> },
  { id: 'cursor', label: 'Arrow Cursor', icon: <MousePointer size={16} /> },
  { id: 'dot', label: 'Dot Cursor', icon: <CircleDot size={16} /> },
  { id: 'eraser', label: 'Eraser', icon: <Eraser size={16} /> },
];

const LINE_TOOLS: ToolGroupItem[] = [
  { id: 'trendline', label: 'Trend Line', icon: <TrendingUp size={16} /> },
  { id: 'ray', label: 'Ray', icon: <MoveRight size={16} /> },
  { id: 'info_line', label: 'Info Line', icon: <TrendingUp size={16} /> },
  { id: 'extended_line', label: 'Extended Line', icon: <Maximize2 size={16} /> },
  { id: 'trend_angle', label: 'Trend Angle', icon: <TrendingUp size={16} /> },
  { id: 'arrow', label: 'Arrow', icon: <ArrowRight size={16} /> },
  { id: 'horizontal', label: 'Horizontal Line', icon: <Minus size={16} /> },
  { id: 'horizontal_ray', label: 'Horizontal Ray', icon: <MoveRight size={16} /> },
  { id: 'vertical', label: 'Vertical Line', icon: <Minus size={16} style={{ transform: 'rotate(90deg)' }} /> },
  { id: 'cross_line', label: 'Cross Line', icon: <Crosshair size={16} /> },
  { id: 'parallel_channel', label: 'Parallel Channel', icon: <Layers size={16} /> },
];

const FIB_TOOLS: ToolGroupItem[] = [
  { id: 'fibonacci', label: 'Fib Retracement', icon: <Layers size={16} /> },
  { id: 'fib_extension', label: 'Trend-Based Fib Extension', icon: <Layers size={16} /> },
  { id: 'pitchfork', label: 'Pitchfork (Andrews)', icon: <Layers size={16} /> },
  { id: 'fib_channel', label: 'Fib Channel', icon: <Layers size={16} /> },
  { id: 'gann_box', label: 'Gann Box', icon: <Square size={16} /> },
];

const PathToolIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="4 17 9 8 15 14 20 6" />
    <polyline points="16 6 20 6 20 10" />
    <circle cx="4" cy="17" r="1.5" fill="currentColor" />
    <circle cx="9" cy="8" r="1.5" fill="currentColor" />
    <circle cx="15" cy="14" r="1.5" fill="currentColor" />
  </svg>
);

const SHAPE_TOOLS: ToolGroupItem[] = [
  { id: 'path', label: 'Path', icon: <PathToolIcon size={16} /> },
  { id: 'curve', label: 'Curve', icon: <Spline size={16} /> },
  { id: 'brush', label: 'Brush (Freehand)', icon: <Paintbrush size={16} /> },
  { id: 'rectangle', label: 'Rectangle (Order Block)', icon: <Square size={16} /> },
  { id: 'circle', label: 'Circle / Ellipse', icon: <Circle size={16} /> },
  { id: 'triangle', label: 'Triangle Pattern', icon: <Triangle size={16} /> },
];

const TEXT_TOOLS: ToolGroupItem[] = [
  { id: 'text', label: 'Text Note', icon: <Type size={16} /> },
  { id: 'callout', label: 'Callout Bubble', icon: <MessageSquare size={16} /> },
  { id: 'price_label', label: 'Price Label Tag', icon: <Tag size={16} /> },
  { id: 'sticky_note', label: 'Sticky Note', icon: <Bookmark size={16} /> },
];

const PREDICTION_TOOLS: ToolGroupItem[] = [
  { id: 'long_position', label: 'Long Position', icon: <ArrowUpRight size={16} color="#089981" /> },
  { id: 'short_position', label: 'Short Position', icon: <ArrowDownRight size={16} color="#f23645" /> },
  { id: 'fixed_range_volume_profile', label: 'Fixed Range Volume Profile', icon: <BarChartHorizontal size={16} color="#2962ff" /> },
  { id: 'anchored_vwap', label: 'Anchored VWAP', icon: <Activity size={16} color="#ffeb3b" /> },
  { id: 'price_range', label: 'Price Range', icon: <ArrowUpDown size={16} /> },
  { id: 'date_range', label: 'Date Range', icon: <Calendar size={16} /> },
  { id: 'date_price_range', label: 'Date & Price Range', icon: <Calendar size={16} /> },
  { id: 'forecast', label: 'Forecast Target', icon: <TrendingUp size={16} /> },
  { id: 'measure', label: 'Measure (Price & Bars Ruler)', icon: <Ruler size={16} /> },
];

const PATTERN_TOOLS: ToolGroupItem[] = [
  { id: 'xabcd_pattern', label: 'XABCD Harmonic Pattern', icon: <Activity size={16} /> },
  { id: 'abcd_pattern', label: 'ABCD Pattern', icon: <Activity size={16} /> },
  { id: 'head_and_shoulders', label: 'Head and Shoulders', icon: <Activity size={16} /> },
  { id: 'double_top', label: 'Double Top / Bottom', icon: <Activity size={16} /> },
  { id: 'elliott_impulse', label: 'Elliott Impulse Wave (12345)', icon: <Activity size={16} /> },
  { id: 'elliott_correction', label: 'Elliott Correction Wave (ABC)', icon: <Activity size={16} /> },
];

const TOOL_USAGE_KEY = 'tv_tool_usage_counts_v1';

const ALL_DRAWING_TOOLS: ToolGroupItem[] = [
  ...LINE_TOOLS,
  ...FIB_TOOLS,
  ...SHAPE_TOOLS,
  ...TEXT_TOOLS,
  ...PREDICTION_TOOLS,
  ...PATTERN_TOOLS,
];

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  activeTool,
  onSelectTool,
  magnetMode,
  onToggleMagnet,
  drawingsLocked,
  onToggleLock,
  drawingsHidden,
  onToggleHide,
  onClearAllDrawings,
  favoriteTools,
  onToggleFavorite,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const [mobileDrawTab, setMobileDrawTab] = useState<'all' | 'favorites'>('all');
  const [toolUsage, setToolUsage] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem(TOOL_USAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return { trendline: 5, horizontal: 4, rectangle: 3, fibonacci: 2, brush: 2 };
  });

  const handleSelectWithUsage = (tool: DrawingTool) => {
    if (tool !== 'crosshair' && tool !== 'cursor' && tool !== 'dot' && tool !== 'eraser') {
      setToolUsage((prev) => {
        const next = { ...prev, [tool]: (prev[tool] || 0) + 1 };
        try {
          localStorage.setItem(TOOL_USAGE_KEY, JSON.stringify(next));
        } catch {}
        return next;
      });
    }
    onSelectTool(tool);
  };

  const favoriteItems = ALL_DRAWING_TOOLS.filter((t) => favoriteTools.includes(t.id));
  const oftenUsedItems = [...ALL_DRAWING_TOOLS]
    .filter((t) => (toolUsage[t.id] || 0) > 0)
    .sort((a, b) => (toolUsage[b.id] || 0) - (toolUsage[a.id] || 0))
    .slice(0, 8);
  const [openFlyout, setOpenFlyout] = useState<string | null>(null);
  const toolbarRef = useRef<HTMLElement | null>(null);

  // Close flyout when clicking or touching outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenFlyout(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, []);

  const renderGroupButton = (
    groupId: string,
    defaultIcon: React.ReactNode,
    items: ToolGroupItem[]
  ) => {
    const isGroupActive = items.some((i) => i.id === activeTool);
    const activeItem = items.find((i) => i.id === activeTool) || items[0];
    const isOpen = openFlyout === groupId;

    return (
      <div style={{ position: 'relative' }}>
        <button
          className={`tv-draw-tool-btn ${isGroupActive ? 'active' : ''}`}
          onClick={() => {
            if (typeof window !== 'undefined' && window.innerWidth <= 768) {
              setOpenFlyout(isOpen ? null : groupId);
            } else {
              onSelectTool(activeItem.id);
              setOpenFlyout(null);
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            setOpenFlyout(isOpen ? null : groupId);
          }}
          title={`${activeItem.label} (Click arrow to expand)`}
        >
          {activeItem.icon}
          <div
            style={{
              position: 'absolute',
              right: 0,
              bottom: 0,
              width: 12,
              height: 12,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'flex-end',
              padding: '1px',
              cursor: 'pointer',
            }}
            onClick={(e) => {
              e.stopPropagation();
              setOpenFlyout(isOpen ? null : groupId);
            }}
            title="More tools"
          >
            <div
              style={{
                width: 0,
                height: 0,
                borderLeft: '3px solid transparent',
                borderRight: '3px solid transparent',
                borderBottom: '3px solid var(--tv-text-secondary)',
              }}
            />
          </div>
        </button>

        {isOpen && (
          <div
            className="tv-drawing-flyout"
            style={{
              position: 'absolute',
              left: '100%',
              top: 0,
              marginLeft: 6,
              backgroundColor: 'var(--tv-bg-secondary)',
              border: '1px solid var(--tv-border)',
              borderRadius: 6,
              boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
              zIndex: 1000,
              width: 250,
              padding: 4,
            }}
          >
            {items.map((item) => {
              const isFav = favoriteTools.includes(item.id);
              return (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '6px 10px',
                    borderRadius: 4,
                    cursor: 'pointer',
                    fontSize: 12,
                    backgroundColor: activeTool === item.id ? 'var(--tv-bg-tertiary)' : undefined,
                    color: activeTool === item.id ? 'var(--tv-accent)' : 'var(--tv-text-primary)',
                  }}
                  onClick={() => {
                    handleSelectWithUsage(item.id);
                    setOpenFlyout(null);
                  }}
                >
                  {item.icon}
                  <span style={{ flex: 1 }}>{item.label}</span>
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(item.id);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 2,
                    }}
                    title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Star
                      size={13}
                      fill={isFav ? '#ffb703' : 'transparent'}
                      color={isFav ? '#ffb703' : 'var(--tv-text-secondary)'}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const MOBILE_GROUPS: { title: string; items: ToolGroupItem[] }[] = [
    { title: 'Trend Lines', items: LINE_TOOLS },
    { title: 'Fib & Gann', items: FIB_TOOLS },
    { title: 'Shapes & Brush', items: SHAPE_TOOLS },
    { title: 'Annotations', items: TEXT_TOOLS },
    { title: 'Forecast & Measure', items: PREDICTION_TOOLS },
    { title: 'Patterns', items: PATTERN_TOOLS },
  ];

  return (
    <>
      {isMobileOpen && (
        <div
          className="tv-mobile-draw-sheet-backdrop"
          onClick={() => onCloseMobile?.()}
        >
          <div className="tv-mobile-draw-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="tv-mobile-sheet-header">
              <span>Drawing tools</span>
              <button onClick={() => onCloseMobile?.()} title="Close">
                <X size={16} />
              </button>
            </div>

            {/* Quick Actions Row */}
            <div className="tv-mobile-draw-actions">
              <button
                className={`tv-mobile-draw-action-btn ${activeTool === 'crosshair' ? 'active' : ''}`}
                onClick={() => { onSelectTool('crosshair'); onCloseMobile?.(); }}
              >
                <Crosshair size={15} />
                <span>Crosshair</span>
              </button>
              <button
                className={`tv-mobile-draw-action-btn ${activeTool === 'eraser' ? 'active' : ''}`}
                onClick={() => { onSelectTool('eraser'); onCloseMobile?.(); }}
              >
                <Eraser size={15} />
                <span>Eraser</span>
              </button>
              <button
                className={`tv-mobile-draw-action-btn ${magnetMode ? 'active' : ''}`}
                onClick={onToggleMagnet}
              >
                <Magnet size={15} color={magnetMode ? '#00e676' : undefined} />
                <span>Magnet</span>
              </button>
              <button
                className={`tv-mobile-draw-action-btn ${drawingsLocked ? 'active' : ''}`}
                onClick={onToggleLock}
              >
                {drawingsLocked ? <Lock size={15} color="#ffb703" /> : <Unlock size={15} />}
                <span>{drawingsLocked ? 'Locked' : 'Lock'}</span>
              </button>
              <button
                className={`tv-mobile-draw-action-btn ${drawingsHidden ? 'active' : ''}`}
                onClick={onToggleHide}
              >
                {drawingsHidden ? <EyeOff size={15} color="#f23645" /> : <Eye size={15} />}
                <span>{drawingsHidden ? 'Hidden' : 'Hide'}</span>
              </button>
              <button
                className="tv-mobile-draw-action-btn danger"
                onClick={() => { onClearAllDrawings(); onCloseMobile?.(); }}
              >
                <Trash2 size={15} />
                <span>Clear</span>
              </button>
            </div>

            {/* Mobile Draw Tabs: All Tools | Favorites & Often Used */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <button
                onClick={() => setMobileDrawTab('all')}
                style={{
                  flex: 1,
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--tv-border)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: mobileDrawTab === 'all' ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
                  color: mobileDrawTab === 'all' ? '#fff' : 'var(--tv-text-secondary)',
                }}
              >
                All Tools
              </button>
              <button
                onClick={() => setMobileDrawTab('favorites')}
                style={{
                  flex: 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  padding: '6px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--tv-border)',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  backgroundColor: mobileDrawTab === 'favorites' ? 'var(--tv-accent)' : 'var(--tv-bg-tertiary)',
                  color: mobileDrawTab === 'favorites' ? '#fff' : 'var(--tv-text-secondary)',
                }}
              >
                <Star size={13} fill={mobileDrawTab === 'favorites' ? '#ffb703' : 'none'} color={mobileDrawTab === 'favorites' ? '#ffb703' : 'currentColor'} />
                <span>Favorites ({favoriteItems.length})</span>
              </button>
            </div>

            {/* Categorized Drawing Tools or Favorites & Often Used */}
            <div className="tv-mobile-draw-scroll">
              {mobileDrawTab === 'favorites' ? (
                <>
                  <div className="tv-mobile-draw-section">
                    <div className="tv-mobile-draw-section-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Star size={12} fill="#ffb703" color="#ffb703" />
                      <span>Favorite Tools</span>
                    </div>
                    {favoriteItems.length === 0 ? (
                      <div style={{ fontSize: 12, color: 'var(--tv-text-secondary)', padding: '6px 2px' }}>
                        Tap the star icon on any tool in "All Tools" to add it to Favorites.
                      </div>
                    ) : (
                      <div className="tv-mobile-draw-grid">
                        {favoriteItems.map((item) => (
                          <div
                            key={item.id}
                            className={`tv-mobile-draw-item ${activeTool === item.id ? 'active' : ''}`}
                            onClick={() => {
                              handleSelectWithUsage(item.id);
                              onCloseMobile?.();
                            }}
                          >
                            {item.icon}
                            <span style={{ flex: 1 }}>{item.label}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(item.id);
                              }}
                              style={{ background: 'transparent', border: 'none', padding: 2, cursor: 'pointer', display: 'inline-flex' }}
                              title="Remove from favorites"
                            >
                              <Star size={13} fill="#ffb703" color="#ffb703" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="tv-mobile-draw-section">
                    <div className="tv-mobile-draw-section-title" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={12} color="var(--tv-accent)" />
                      <span>Often Used Tools</span>
                    </div>
                    <div className="tv-mobile-draw-grid">
                      {oftenUsedItems.map((item) => {
                        const isFav = favoriteTools.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            className={`tv-mobile-draw-item ${activeTool === item.id ? 'active' : ''}`}
                            onClick={() => {
                              handleSelectWithUsage(item.id);
                              onCloseMobile?.();
                            }}
                          >
                            {item.icon}
                            <span style={{ flex: 1 }}>{item.label}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(item.id);
                              }}
                              style={{ background: 'transparent', border: 'none', padding: 2, cursor: 'pointer', display: 'inline-flex' }}
                              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                            >
                              <Star size={13} fill={isFav ? '#ffb703' : 'transparent'} color={isFav ? '#ffb703' : 'var(--tv-text-secondary)'} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                MOBILE_GROUPS.map((grp) => (
                  <div key={grp.title} className="tv-mobile-draw-section">
                    <div className="tv-mobile-draw-section-title">{grp.title}</div>
                    <div className="tv-mobile-draw-grid">
                      {grp.items.map((item) => {
                        const isFav = favoriteTools.includes(item.id);
                        return (
                          <div
                            key={item.id}
                            className={`tv-mobile-draw-item ${activeTool === item.id ? 'active' : ''}`}
                            onClick={() => {
                              handleSelectWithUsage(item.id);
                              onCloseMobile?.();
                            }}
                          >
                            {item.icon}
                            <span style={{ flex: 1 }}>{item.label}</span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite(item.id);
                              }}
                              style={{ background: 'transparent', border: 'none', padding: 2, cursor: 'pointer', display: 'inline-flex' }}
                              title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                            >
                              <Star size={13} fill={isFav ? '#ffb703' : 'transparent'} color={isFav ? '#ffb703' : 'var(--tv-text-secondary)'} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <aside ref={toolbarRef} className="tv-drawing-toolbar">
      {/* 0. Favorites & Often Used Tools */}
      {renderGroupButton('favorites', <Star size={18} color="#ffb703" />, [
        ...favoriteItems,
        ...oftenUsedItems.filter((o) => !favoriteTools.includes(o.id)),
      ])}

      {/* 1. Cursor Tools */}
      {renderGroupButton('cursor', <Crosshair size={18} />, CURSOR_TOOLS)}

      <div style={{ width: 24, height: 1, backgroundColor: 'var(--tv-border)', margin: '3px 0' }} />

      {/* 2. Trend Line Tools */}
      {renderGroupButton('lines', <TrendingUp size={18} />, LINE_TOOLS)}

      {/* 3. Gann and Fibonacci */}
      {renderGroupButton('fib', <Layers size={18} />, FIB_TOOLS)}

      {/* 4. Geometric Shapes */}
      {renderGroupButton('shapes', <Square size={18} />, SHAPE_TOOLS)}

      {/* 5. Annotation Tools */}
      {renderGroupButton('text', <Type size={18} />, TEXT_TOOLS)}

      {/* 6. Patterns */}
      {renderGroupButton('patterns', <Activity size={18} />, PATTERN_TOOLS)}

      {/* 7. Prediction & Measurement */}
      {renderGroupButton('prediction', <ArrowUpRight size={18} color="#089981" />, PREDICTION_TOOLS)}

      <div style={{ flex: 1 }} />

      {/* Quick Measure / Ruler tool */}
      <button
        className={`tv-draw-tool-btn ${activeTool === 'measure' ? 'active' : ''}`}
        onClick={() => onSelectTool('measure')}
        title="Measure (Shift + Click or Ruler)"
      >
        <Ruler size={18} />
      </button>

      {/* Magnet Mode */}
      <button
        className={`tv-draw-tool-btn ${magnetMode ? 'active' : ''}`}
        onClick={onToggleMagnet}
        title={magnetMode ? 'Magnet Mode ON (Snaps to High/Low/Close)' : 'Magnet Mode OFF'}
      >
        <Magnet size={18} color={magnetMode ? '#00e676' : undefined} />
      </button>

      {/* Lock Drawings */}
      <button
        className={`tv-draw-tool-btn ${drawingsLocked ? 'active' : ''}`}
        onClick={onToggleLock}
        title={drawingsLocked ? 'Unlock all drawings' : 'Lock all drawings'}
      >
        {drawingsLocked ? <Lock size={18} color="#ffb703" /> : <Unlock size={18} />}
      </button>

      {/* Hide / Show Drawings */}
      <button
        className={`tv-draw-tool-btn ${drawingsHidden ? 'active' : ''}`}
        onClick={onToggleHide}
        title={drawingsHidden ? 'Show all drawings' : 'Hide all drawings'}
      >
        {drawingsHidden ? <EyeOff size={18} color="#f23645" /> : <Eye size={18} />}
      </button>

      {/* Clear All Drawings */}
      <button
        className="tv-draw-tool-btn"
        onClick={onClearAllDrawings}
        title="Remove all drawings"
      >
        <Trash2 size={18} />
      </button>
    </aside>
    </>
  );
};
