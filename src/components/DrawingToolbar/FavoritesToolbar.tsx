import React, { useState, useRef, useEffect } from 'react';
import {
  GripVertical,
  TrendingUp,
  Minus,
  MoveRight,
  Maximize2,
  Layers,
  Square,
  Circle,
  Paintbrush,
  Spline,
  Type,
  ArrowUpRight,
  ArrowDownRight,
  BarChartHorizontal,
  Activity,
  Ruler,
  Calendar,
  X,
  Crosshair,
  MousePointer,
  Bookmark,
  MessageSquare,
} from 'lucide-react';
import { DrawingTool } from '../../types';

interface FavoritesToolbarProps {
  favoriteTools: DrawingTool[];
  activeTool: DrawingTool;
  onSelectTool: (tool: DrawingTool) => void;
  onRemoveFavorite: (tool: DrawingTool) => void;
  onClose?: () => void;
}

const TOOL_ICONS: Record<string, { label: string; icon: React.ReactNode }> = {
  crosshair: { label: 'Crosshair', icon: <Crosshair size={15} /> },
  cursor: { label: 'Cursor', icon: <MousePointer size={15} /> },
  trendline: { label: 'Trend Line', icon: <TrendingUp size={15} /> },
  ray: { label: 'Ray', icon: <MoveRight size={15} /> },
  info_line: { label: 'Info Line', icon: <TrendingUp size={15} /> },
  extended_line: { label: 'Extended Line', icon: <Maximize2 size={15} /> },
  horizontal: { label: 'Horizontal Line', icon: <Minus size={15} /> },
  horizontal_ray: { label: 'Horizontal Ray', icon: <MoveRight size={15} /> },
  vertical: { label: 'Vertical Line', icon: <Minus size={15} style={{ transform: 'rotate(90deg)' }} /> },
  cross_line: { label: 'Cross Line', icon: <TrendingUp size={15} /> },
  trend_angle: { label: 'Trend Angle', icon: <TrendingUp size={15} /> },
  arrow: { label: 'Arrow', icon: <MoveRight size={15} /> },
  parallel_channel: { label: 'Parallel Channel', icon: <Layers size={15} /> },
  fibonacci: { label: 'Fib Retracement', icon: <Layers size={15} /> },
  fib_extension: { label: 'Fib Extension', icon: <Layers size={15} /> },
  pitchfork: { label: 'Pitchfork', icon: <Layers size={15} /> },
  brush: { label: 'Brush', icon: <Paintbrush size={15} /> },
  rectangle: { label: 'Rectangle', icon: <Square size={15} /> },
  circle: { label: 'Circle', icon: <Circle size={15} /> },
  path: {
    label: 'Path',
    icon: (
      <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="4 17 9 8 15 14 20 6" />
        <polyline points="16 6 20 6 20 10" />
        <circle cx="4" cy="17" r="1.5" fill="currentColor" />
        <circle cx="9" cy="8" r="1.5" fill="currentColor" />
        <circle cx="15" cy="14" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
  curve: { label: 'Curve', icon: <Spline size={15} /> },
  text: { label: 'Text Note', icon: <Type size={15} /> },
  callout: { label: 'Callout', icon: <MessageSquare size={15} /> },
  sticky_note: { label: 'Sticky Note', icon: <Bookmark size={15} /> },
  long_position: { label: 'Long Position', icon: <ArrowUpRight size={15} color="#089981" /> },
  short_position: { label: 'Short Position', icon: <ArrowDownRight size={15} color="#f23645" /> },
  fixed_range_volume_profile: { label: 'Fixed Range Volume Profile', icon: <BarChartHorizontal size={15} color="#2962ff" /> },
  anchored_vwap: { label: 'Anchored VWAP', icon: <Activity size={15} color="#ffeb3b" /> },
  forecast: { label: 'Forecast', icon: <TrendingUp size={15} /> },
  date_range: { label: 'Date Range', icon: <Calendar size={15} /> },
  date_price_range: { label: 'Date & Price Range', icon: <Calendar size={15} /> },
  measure: { label: 'Measure Ruler', icon: <Ruler size={15} /> },
  head_and_shoulders: { label: 'Head and Shoulders', icon: <Activity size={15} /> },
  double_top: { label: 'Double Top', icon: <Activity size={15} /> },
  xabcd_pattern: { label: 'XABCD Pattern', icon: <Activity size={15} /> },
  abcd_pattern: { label: 'ABCD Pattern', icon: <Activity size={15} /> },
  elliott_impulse: { label: 'Elliott Impulse (12345)', icon: <Activity size={15} /> },
  elliott_correction: { label: 'Elliott Correction (ABC)', icon: <Activity size={15} /> },
};

export const FavoritesToolbar: React.FC<FavoritesToolbarProps> = ({
  favoriteTools,
  activeTool,
  onSelectTool,
  onRemoveFavorite,
  onClose,
}) => {
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    try {
      const saved = localStorage.getItem('tv_favorites_pos');
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return { x: 75, y: 110 };
  });

  const isDraggingRef = useRef(false);
  const dragStartRef = useRef<{ startMouseX: number; startMouseY: number; startX: number; startY: number }>({
    startMouseX: 0,
    startMouseY: 0,
    startX: 0,
    startY: 0,
  });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartRef.current.startMouseX;
      const dy = e.clientY - dragStartRef.current.startMouseY;
      const newX = Math.max(10, Math.min(window.innerWidth - 120, dragStartRef.current.startX + dx));
      const newY = Math.max(10, Math.min(window.innerHeight - 80, dragStartRef.current.startY + dy));
      setPos({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      if (isDraggingRef.current) {
        isDraggingRef.current = false;
        try {
          localStorage.setItem('tv_favorites_pos', JSON.stringify(pos));
        } catch {
          // ignore
        }
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [pos]);

  const handleGripMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDraggingRef.current = true;
    dragStartRef.current = {
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startX: pos.x,
      startY: pos.y,
    };
  };

  if (favoriteTools.length === 0) return null;

  return (
    <div
      className="tv-favorites-toolbar"
      style={{
        position: 'absolute',
        left: pos.x,
        top: pos.y,
        zIndex: 35,
        display: 'flex',
        alignItems: 'center',
        gap: 3,
        padding: '3px 6px',
        backgroundColor: 'var(--tv-bg-secondary)',
        border: '1px solid var(--tv-border)',
        borderRadius: 8,
        boxShadow: '0 6px 20px rgba(0,0,0,0.5)',
        backdropFilter: 'blur(8px)',
        userSelect: 'none',
      }}
    >
      {/* Draggable Grip */}
      <div
        onMouseDown={handleGripMouseDown}
        style={{
          cursor: 'grab',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2px 1px',
          color: 'var(--tv-text-secondary)',
        }}
        title="Drag Favorites Toolbar"
      >
        <GripVertical size={14} />
      </div>

      <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />

      {/* Favorite Tools Buttons */}
      {favoriteTools.map((tool) => {
        const item = TOOL_ICONS[tool] || { label: tool, icon: <TrendingUp size={15} /> };
        const isActive = activeTool === tool;

        return (
          <button
            key={tool}
            className={`tv-draw-tool-btn ${isActive ? 'active' : ''}`}
            style={{
              width: 28,
              height: 28,
              padding: 0,
              backgroundColor: isActive ? 'var(--tv-accent)' : 'transparent',
              color: isActive ? '#ffffff' : 'var(--tv-text-primary)',
              borderRadius: 4,
            }}
            onClick={() => onSelectTool(tool)}
            title={item.label}
          >
            {item.icon}
          </button>
        );
      })}

      {/* Close button */}
      {onClose && (
        <>
          <div style={{ width: 1, height: 16, backgroundColor: 'var(--tv-border)', margin: '0 2px' }} />
          <button
            style={{
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              padding: '2px',
              display: 'flex',
              alignItems: 'center',
              color: 'var(--tv-text-secondary)',
            }}
            onClick={onClose}
            title="Hide Favorites Bar"
          >
            <X size={13} />
          </button>
        </>
      )}
    </div>
  );
};
