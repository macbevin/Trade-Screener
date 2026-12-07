import React, { useState, useEffect } from 'react';
import { X, Trash2, Copy, Lock, Unlock, Palette, Sliders, MapPin, RotateCcw } from 'lucide-react';
import {
  DEFAULT_FRVP_OPTIONS,
  DrawingElement,
  getDefaultFillOpacity,
  isFillOpacityTool,
  VolumeProfileOptions,
} from '../../types';
import { mergeFrvpOptions } from '../../services/volumeProfile';
import { saveToolPreferences, FibOptions, mergeFibOptions } from './DrawingOverlay';

interface DrawingSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  drawing: DrawingElement | null;
  onUpdateDrawing: (drawing: DrawingElement) => void;
  onDeleteDrawing?: (id: string) => void;
  onCloneDrawing?: (id: string) => void;
}

const PALETTE = ['#ffffff', '#2962ff', '#089981', '#f23645', '#ffb703', '#ab47bc', '#e91e63', '#00e676'];

export const DrawingSettingsModal: React.FC<DrawingSettingsModalProps> = ({
  isOpen,
  onClose,
  drawing,
  onUpdateDrawing,
  onDeleteDrawing,
  onCloneDrawing,
}) => {
  const isFrvp = drawing?.tool === 'fixed_range_volume_profile';
  const isPosition = drawing?.tool === 'long_position' || drawing?.tool === 'short_position';
  const isFib = drawing?.tool === 'fibonacci' || drawing?.tool === 'fib_extension';
  const [activeTab, setActiveTab] = useState<'inputs' | 'style' | 'coordinates'>(isFrvp || isPosition ? 'inputs' : 'style');
  const [draft, setDraft] = useState<DrawingElement | null>(drawing);

  useEffect(() => {
    setDraft(drawing);
    if (drawing?.tool === 'fixed_range_volume_profile' || drawing?.tool === 'long_position' || drawing?.tool === 'short_position') {
      setActiveTab((prev) => (prev === 'style' || prev === 'coordinates' || prev === 'inputs' ? prev : 'inputs'));
    } else {
      setActiveTab((prev) => (prev === 'inputs' ? 'style' : prev));
    }
  }, [drawing, isOpen]);

  if (!isOpen || !draft) return null;

  const frvpOpts: VolumeProfileOptions = mergeFrvpOptions(draft.extraData);
  const updateFrvp = (patch: Partial<VolumeProfileOptions>) => {
    setDraft({
      ...draft,
      extraData: { ...frvpOpts, ...patch },
    });
  };

  const posEd = (draft.extraData || {}) as Record<string, any>;
  const updatePosExtra = (patch: Record<string, any>) => {
    setDraft({
      ...draft,
      extraData: { ...(draft.extraData || {}), ...patch },
    });
  };
  const posEntryPrice = draft.points[0]?.price ?? 0;
  const posTargetPrice = draft.points[1]?.price ?? (draft.tool === 'long_position' ? posEntryPrice * 1.03 : posEntryPrice * 0.97);
  const posStopPrice = draft.points[2]?.price ?? (draft.tool === 'long_position' ? posEntryPrice * 0.985 : posEntryPrice * 1.015);
  const posTickMult = Math.abs(posEntryPrice) < 0.01 ? 100000 : Math.abs(posEntryPrice) < 1 ? 10000 : Math.abs(posEntryPrice) < 100 ? 1000 : 100;
  const posProfitTicks = Math.abs(Math.round((posTargetPrice - posEntryPrice) * posTickMult));
  const posStopTicks = Math.abs(Math.round((posEntryPrice - posStopPrice) * posTickMult));

  const fibOpts: FibOptions = mergeFibOptions(draft.extraData);
  const updateFib = (patch: Partial<FibOptions>) => {
    setDraft({
      ...draft,
      extraData: { ...fibOpts, ...patch },
    });
  };

  const handleApply = () => {
    if (draft) {
      onUpdateDrawing(draft);
      saveToolPreferences(draft.tool, {
        color: draft.color,
        lineWidth: draft.lineWidth,
        lineStyle: draft.lineStyle,
        ...(draft.fillOpacity !== undefined ? { fillOpacity: draft.fillOpacity } : {}),
        ...(draft.extraData ? { extraData: draft.extraData } : {}),
      });
      onClose();
    }
  };

  const toolTitle = draft.tool.replace(/_/g, ' ').toUpperCase();

  return (
    <div className="tv-modal-backdrop" onClick={onClose}>
      <div
        className="tv-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ width: isFrvp ? 500 : 440, maxHeight: '85vh', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <div className="tv-modal-header">
          <div className="tv-modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontWeight: 700 }}>{toolTitle} SETTINGS</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <button
              className="tv-btn tv-btn-icon"
              onClick={() => {
                const nextLocked = !draft.locked;
                setDraft({ ...draft, locked: nextLocked });
                onUpdateDrawing({ ...draft, locked: nextLocked });
              }}
              title={draft.locked ? 'Unlock Drawing' : 'Lock Drawing'}
            >
              {draft.locked ? <Lock size={15} color="var(--tv-accent)" /> : <Unlock size={15} />}
            </button>
            {onCloneDrawing && (
              <button
                className="tv-btn tv-btn-icon"
                onClick={() => {
                  onCloneDrawing(draft.id);
                  onClose();
                }}
                title="Clone / Duplicate"
              >
                <Copy size={15} />
              </button>
            )}
            {onDeleteDrawing && (
              <button
                className="tv-btn tv-btn-icon"
                onClick={() => {
                  onDeleteDrawing(draft.id);
                  onClose();
                }}
                title="Delete Drawing"
              >
                <Trash2 size={15} color="#f23645" />
              </button>
            )}
            <button className="tv-btn tv-btn-icon" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--tv-border)', padding: '0 16px' }}>
          {(draft.tool === 'fixed_range_volume_profile' || isPosition) && (
            <button
              className={`tv-settings-tab-btn ${activeTab === 'inputs' ? 'active' : ''}`}
              style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => setActiveTab('inputs')}
            >
              <Sliders size={14} />
              <span>Inputs</span>
            </button>
          )}
          <button
            className={`tv-settings-tab-btn ${activeTab === 'style' ? 'active' : ''}`}
            style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={() => setActiveTab('style')}
          >
            <Palette size={14} />
            <span>Style</span>
          </button>
          <button
            className={`tv-settings-tab-btn ${activeTab === 'coordinates' ? 'active' : ''}`}
            style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={() => setActiveTab('coordinates')}
          >
            <MapPin size={14} />
            <span>Coordinates</span>
          </button>
        </div>

        {/* Tab Content */}
        <div style={{ padding: '16px 20px', flex: 1, overflowY: 'auto' }}>
          {/* LONG / SHORT POSITION - INPUTS TAB (100% TradingView Parity) */}
          {isPosition && activeTab === 'inputs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Account size</span>
                <input
                  type="number"
                  step="any"
                  className="tv-input"
                  style={{ width: 170, height: 28, fontSize: 12 }}
                  value={typeof posEd.accountSize === 'number' ? posEd.accountSize : 1000}
                  onChange={(e) => updatePosExtra({ accountSize: Math.max(0, parseFloat(e.target.value) || 0) })}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Lot size</span>
                <input
                  type="number"
                  step="any"
                  className="tv-input"
                  style={{ width: 170, height: 28, fontSize: 12 }}
                  value={typeof posEd.lotSize === 'number' ? posEd.lotSize : 1}
                  onChange={(e) => updatePosExtra({ lotSize: Math.max(0.0001, parseFloat(e.target.value) || 1) })}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span>Risk</span>
                <div style={{ display: 'flex', gap: 6, width: 170 }}>
                  <input
                    type="number"
                    step="any"
                    className="tv-input"
                    style={{ flex: 1, height: 28, fontSize: 12 }}
                    value={typeof posEd.riskValue === 'number' ? posEd.riskValue : 25}
                    onChange={(e) => updatePosExtra({ riskValue: Math.max(0, parseFloat(e.target.value) || 0) })}
                  />
                  <select
                    className="tv-input"
                    style={{ width: 64, height: 28, fontSize: 11.5 }}
                    value={posEd.riskType === 'percent' ? 'percent' : 'currency'}
                    onChange={(e) => updatePosExtra({ riskType: e.target.value as 'percent' | 'currency' })}
                  >
                    <option value="currency">$</option>
                    <option value="percent">%</option>
                  </select>
                </div>
              </div>

              <div style={{ height: 1, backgroundColor: 'var(--tv-border)', margin: '2px 0' }} />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Entry price</span>
                <input
                  type="number"
                  step="any"
                  className="tv-input"
                  style={{ width: 170, height: 28, fontSize: 12 }}
                  value={posEntryPrice}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                      const pts = [...draft.points];
                      pts[0] = { ...pts[0], price: val };
                      setDraft({ ...draft, points: pts });
                    }
                  }}
                />
              </div>

              <div style={{ fontSize: 11, fontWeight: 700, color: '#089981', marginTop: 2 }}>PROFIT LEVEL</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Ticks</span>
                <input
                  type="number"
                  step={1}
                  min={1}
                  className="tv-input"
                  style={{ width: 170, height: 28, fontSize: 12 }}
                  value={posProfitTicks}
                  onChange={(e) => {
                    const ticks = Math.max(1, parseInt(e.target.value, 10) || 1);
                    const delta = ticks / posTickMult;
                    const nextTarget = draft.tool === 'long_position' ? posEntryPrice + delta : Math.max(0, posEntryPrice - delta);
                    const pts = [...draft.points];
                    if (pts[1]) pts[1] = { ...pts[1], price: nextTarget };
                    setDraft({ ...draft, points: pts });
                  }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Price</span>
                <input
                  type="number"
                  step="any"
                  className="tv-input"
                  style={{ width: 170, height: 28, fontSize: 12 }}
                  value={posTargetPrice}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                      const pts = [...draft.points];
                      if (pts[1]) pts[1] = { ...pts[1], price: val };
                      setDraft({ ...draft, points: pts });
                    }
                  }}
                />
              </div>

              <div style={{ fontSize: 11, fontWeight: 700, color: '#f23645', marginTop: 2 }}>STOP LEVEL</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Ticks</span>
                <input
                  type="number"
                  step={1}
                  min={1}
                  className="tv-input"
                  style={{ width: 170, height: 28, fontSize: 12 }}
                  value={posStopTicks}
                  onChange={(e) => {
                    const ticks = Math.max(1, parseInt(e.target.value, 10) || 1);
                    const delta = ticks / posTickMult;
                    const nextStop = draft.tool === 'long_position' ? Math.max(0, posEntryPrice - delta) : posEntryPrice + delta;
                    const pts = [...draft.points];
                    if (pts[2]) pts[2] = { ...pts[2], price: nextStop };
                    setDraft({ ...draft, points: pts });
                  }}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Price</span>
                <input
                  type="number"
                  step="any"
                  className="tv-input"
                  style={{ width: 170, height: 28, fontSize: 12 }}
                  value={posStopPrice}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!isNaN(val)) {
                      const pts = [...draft.points];
                      if (pts[2]) pts[2] = { ...pts[2], price: val };
                      else if (pts[1]) pts[2] = { ...pts[1], price: val };
                      setDraft({ ...draft, points: pts });
                    }
                  }}
                />
              </div>
            </div>
          )}

          {/* LONG / SHORT POSITION - STYLE TAB (100% TradingView Parity) */}
          {isPosition && activeTab === 'style' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Line color</span>
                <input
                  type="color"
                  value={posEd.lineColor || '#787b86'}
                  onChange={(e) => updatePosExtra({ lineColor: e.target.value })}
                  style={{ width: 32, height: 24, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Stop color</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="color"
                    value={posEd.stopColor || '#f23645'}
                    onChange={(e) => updatePosExtra({ stopColor: e.target.value })}
                    style={{ width: 28, height: 24, border: 'none', background: 'transparent', cursor: 'pointer' }}
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="tv-input"
                    style={{ width: 54, height: 26, fontSize: 11.5 }}
                    value={Math.round((typeof posEd.stopOpacity === 'number' ? posEd.stopOpacity : 0.2) * 100)}
                    onChange={(e) => updatePosExtra({ stopOpacity: Math.max(0, Math.min(1, (parseInt(e.target.value, 10) || 20) / 100)) })}
                    title="Stop Opacity %"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Target color</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="color"
                    value={posEd.targetColor || '#089981'}
                    onChange={(e) => updatePosExtra({ targetColor: e.target.value })}
                    style={{ width: 28, height: 24, border: 'none', background: 'transparent', cursor: 'pointer' }}
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    className="tv-input"
                    style={{ width: 54, height: 26, fontSize: 11.5 }}
                    value={Math.round((typeof posEd.targetOpacity === 'number' ? posEd.targetOpacity : 0.2) * 100)}
                    onChange={(e) => updatePosExtra({ targetOpacity: Math.max(0, Math.min(1, (parseInt(e.target.value, 10) || 20) / 100)) })}
                    title="Target Opacity %"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Text color &amp; size</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="color"
                    value={posEd.textColor || '#ffffff'}
                    onChange={(e) => updatePosExtra({ textColor: e.target.value })}
                    style={{ width: 28, height: 24, border: 'none', background: 'transparent', cursor: 'pointer' }}
                  />
                  <select
                    className="tv-input"
                    style={{ width: 62, height: 26, fontSize: 11.5 }}
                    value={typeof posEd.fontSize === 'number' ? posEd.fontSize : 10.5}
                    onChange={(e) => updatePosExtra({ fontSize: parseFloat(e.target.value) })}
                  >
                    <option value={9.5}>9.5</option>
                    <option value={10.5}>10.5</option>
                    <option value={12}>12</option>
                    <option value={14}>14</option>
                  </select>
                </div>
              </div>

              <div style={{ height: 1, backgroundColor: 'var(--tv-border)', margin: '2px 0' }} />

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={posEd.showPriceLabels !== false}
                  onChange={(e) => updatePosExtra({ showPriceLabels: e.target.checked })}
                />
                <span>Show price labels</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={posEd.alwaysShowStats !== false}
                  onChange={(e) => updatePosExtra({ alwaysShowStats: e.target.checked })}
                />
                <span>Always show stats</span>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={Boolean(posEd.compactMode)}
                  onChange={(e) => updatePosExtra({ compactMode: e.target.checked })}
                />
                <span>Compact stats mode</span>
              </label>
            </div>
          )}

          {/* FIXED RANGE VOLUME PROFILE - INPUTS TAB */}
          {draft.tool === 'fixed_range_volume_profile' && activeTab === 'inputs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: 'var(--tv-text-primary)' }}>Rows Layout</span>
                <select
                  className="tv-input"
                  style={{ width: 190, height: 30, fontSize: 12 }}
                  value={frvpOpts.rowsLayout}
                  onChange={(e) => updateFrvp({ rowsLayout: e.target.value as 'Number of Rows' | 'Ticks per Row' })}
                >
                  <option value="Number of Rows">Number of Rows</option>
                  <option value="Ticks per Row">Ticks per Row</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: 'var(--tv-text-primary)' }}>
                  {frvpOpts.rowsLayout === 'Ticks per Row' ? 'Ticks per Row' : 'Row Size'}
                </span>
                <input
                  type="number"
                  min={5}
                  max={200}
                  className="tv-input"
                  style={{ width: 190, height: 30, fontSize: 12 }}
                  value={frvpOpts.rowSize}
                  onChange={(e) => updateFrvp({ rowSize: Math.max(5, Math.min(200, parseInt(e.target.value, 10) || 24)) })}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: 'var(--tv-text-primary)' }}>Volume</span>
                <select
                  className="tv-input"
                  style={{ width: 190, height: 30, fontSize: 12 }}
                  value={frvpOpts.volumeType}
                  onChange={(e) => updateFrvp({ volumeType: e.target.value as 'Up/Down' | 'Total' | 'Delta' })}
                >
                  <option value="Up/Down">Up/Down</option>
                  <option value="Total">Total</option>
                  <option value="Delta">Delta</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 12, color: 'var(--tv-text-primary)' }}>Value Area Volume (%)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  className="tv-input"
                  style={{ width: 190, height: 30, fontSize: 12 }}
                  value={frvpOpts.valueAreaVolume}
                  onChange={(e) =>
                    updateFrvp({ valueAreaVolume: Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 70)) })
                  }
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer', marginTop: 4 }}>
                <input
                  type="checkbox"
                  checked={frvpOpts.extendRight}
                  onChange={(e) => updateFrvp({ extendRight: e.target.checked })}
                />
                <span>Extend Right (Profile &amp; Lines)</span>
              </label>
            </div>
          )}

          {/* FIXED RANGE VOLUME PROFILE - STYLE TAB */}
          {draft.tool === 'fixed_range_volume_profile' && activeTab === 'style' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              {/* Volume Profile Main Row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={frvpOpts.showVolumeProfile}
                    onChange={(e) => updateFrvp({ showVolumeProfile: e.target.checked })}
                  />
                  <span>Volume Profile</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>Placement</span>
                  <select
                    className="tv-input"
                    style={{ width: 90, height: 28, fontSize: 11 }}
                    value={frvpOpts.placement}
                    onChange={(e) => updateFrvp({ placement: e.target.value as 'Left' | 'Right' })}
                  >
                    <option value="Left">Left</option>
                    <option value="Right">Right</option>
                  </select>
                </div>
              </div>

              {/* Width % */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--tv-text-secondary)' }}>Width (% of the Box)</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={frvpOpts.widthPct}
                    onChange={(e) => updateFrvp({ widthPct: parseInt(e.target.value, 10) })}
                    style={{ width: 110 }}
                  />
                  <span style={{ width: 36, textAlign: 'right', fontFamily: 'monospace' }}>{frvpOpts.widthPct}%</span>
                </div>
              </div>

              {/* Values Toggle */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={frvpOpts.values}
                    onChange={(e) => updateFrvp({ values: e.target.checked })}
                  />
                  <span>Values (Volume Numbers)</span>
                </label>
                <input
                  type="color"
                  value={frvpOpts.valuesColor}
                  onChange={(e) => updateFrvp({ valuesColor: e.target.value })}
                  style={{ width: 28, height: 24, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </div>

              <div style={{ height: 1, backgroundColor: 'var(--tv-border)', margin: '2px 0' }} />

              {/* Volume Colors & Opacity */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Up Volume</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="color"
                      value={frvpOpts.upVolumeColor}
                      onChange={(e) => updateFrvp({ upVolumeColor: e.target.value })}
                      style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      className="tv-input"
                      style={{ width: 48, height: 24, fontSize: 11, padding: '0 4px' }}
                      value={Math.round(frvpOpts.upVolumeOpacity * 100)}
                      onChange={(e) => updateFrvp({ upVolumeOpacity: Math.max(0.1, Math.min(1, (parseInt(e.target.value, 10) || 35) / 100)) })}
                      title="Opacity %"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Down Volume</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="color"
                      value={frvpOpts.downVolumeColor}
                      onChange={(e) => updateFrvp({ downVolumeColor: e.target.value })}
                      style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      className="tv-input"
                      style={{ width: 48, height: 24, fontSize: 11, padding: '0 4px' }}
                      value={Math.round(frvpOpts.downVolumeOpacity * 100)}
                      onChange={(e) => updateFrvp({ downVolumeOpacity: Math.max(0.1, Math.min(1, (parseInt(e.target.value, 10) || 35) / 100)) })}
                      title="Opacity %"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Value Area Up</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="color"
                      value={frvpOpts.valueAreaUpColor}
                      onChange={(e) => updateFrvp({ valueAreaUpColor: e.target.value })}
                      style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      className="tv-input"
                      style={{ width: 48, height: 24, fontSize: 11, padding: '0 4px' }}
                      value={Math.round(frvpOpts.valueAreaUpOpacity * 100)}
                      onChange={(e) => updateFrvp({ valueAreaUpOpacity: Math.max(0.1, Math.min(1, (parseInt(e.target.value, 10) || 78) / 100)) })}
                      title="Opacity %"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>Value Area Down</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="color"
                      value={frvpOpts.valueAreaDownColor}
                      onChange={(e) => updateFrvp({ valueAreaDownColor: e.target.value })}
                      style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                    />
                    <input
                      type="number"
                      min={10}
                      max={100}
                      className="tv-input"
                      style={{ width: 48, height: 24, fontSize: 11, padding: '0 4px' }}
                      value={Math.round(frvpOpts.valueAreaDownOpacity * 100)}
                      onChange={(e) => updateFrvp({ valueAreaDownOpacity: Math.max(0.1, Math.min(1, (parseInt(e.target.value, 10) || 78) / 100)) })}
                      title="Opacity %"
                    />
                  </div>
                </div>
              </div>

              <div style={{ height: 1, backgroundColor: 'var(--tv-border)', margin: '2px 0' }} />

              {/* POC Settings */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={frvpOpts.showPOC}
                    onChange={(e) => updateFrvp({ showPOC: e.target.checked })}
                  />
                  <span>POC</span>
                </label>
                <input
                  type="color"
                  value={frvpOpts.pocColor}
                  onChange={(e) => updateFrvp({ pocColor: e.target.value })}
                  style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <select
                  className="tv-input"
                  style={{ width: 62, height: 24, fontSize: 11 }}
                  value={frvpOpts.pocLineWidth}
                  onChange={(e) => updateFrvp({ pocLineWidth: parseInt(e.target.value, 10) })}
                >
                  {[1, 2, 3, 4].map((w) => (
                    <option key={w} value={w}>{w}px</option>
                  ))}
                </select>
                <select
                  className="tv-input"
                  style={{ width: 76, height: 24, fontSize: 11 }}
                  value={frvpOpts.pocLineStyle}
                  onChange={(e) => updateFrvp({ pocLineStyle: e.target.value as 'solid' | 'dashed' | 'dotted' })}
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }} title="Extend POC line right">
                  <input
                    type="checkbox"
                    checked={frvpOpts.extendPocRight}
                    onChange={(e) => updateFrvp({ extendPocRight: e.target.checked })}
                  />
                  <span>Ext</span>
                </label>
              </div>

              {/* Developing POC */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={frvpOpts.showDevelopingPOC}
                    onChange={(e) => updateFrvp({ showDevelopingPOC: e.target.checked })}
                  />
                  <span>Developing POC</span>
                </label>
                <input
                  type="color"
                  value={frvpOpts.developingPocColor}
                  onChange={(e) => updateFrvp({ developingPocColor: e.target.value })}
                  style={{ width: 26, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </div>

              {/* VAH / VAL Settings */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', flex: 1 }}>
                  <input
                    type="checkbox"
                    checked={frvpOpts.showVA}
                    onChange={(e) => updateFrvp({ showVA: e.target.checked })}
                  />
                  <span>VAH / VAL</span>
                </label>
                <input
                  type="color"
                  value={frvpOpts.vahColor}
                  onChange={(e) => updateFrvp({ vahColor: e.target.value })}
                  title="VAH Color"
                  style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <input
                  type="color"
                  value={frvpOpts.valColor}
                  onChange={(e) => updateFrvp({ valColor: e.target.value })}
                  title="VAL Color"
                  style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <select
                  className="tv-input"
                  style={{ width: 76, height: 24, fontSize: 11 }}
                  value={frvpOpts.vaLineStyle}
                  onChange={(e) => updateFrvp({ vaLineStyle: e.target.value as 'solid' | 'dashed' | 'dotted' })}
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, cursor: 'pointer' }} title="Extend VAH/VAL lines right">
                  <input
                    type="checkbox"
                    checked={frvpOpts.extendVaRight}
                    onChange={(e) => updateFrvp({ extendVaRight: e.target.checked })}
                  />
                  <span>Ext</span>
                </label>
              </div>

              {/* Developing VA */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={frvpOpts.showDevelopingVA}
                    onChange={(e) => updateFrvp({ showDevelopingVA: e.target.checked })}
                  />
                  <span>Developing VA</span>
                </label>
                <input
                  type="color"
                  value={frvpOpts.developingVaColor}
                  onChange={(e) => updateFrvp({ developingVaColor: e.target.value })}
                  style={{ width: 26, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </div>

              {/* Histogram Box & Price Labels */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={frvpOpts.showHistogramBox}
                    onChange={(e) => updateFrvp({ showHistogramBox: e.target.checked })}
                  />
                  <span>Histogram Box</span>
                </label>
                <input
                  type="color"
                  value={frvpOpts.histogramBoxColor}
                  onChange={(e) => updateFrvp({ histogramBoxColor: e.target.value })}
                  style={{ width: 26, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={frvpOpts.showLabels}
                  onChange={(e) => updateFrvp({ showLabels: e.target.checked })}
                />
                <span>Show POC / VAH / VAL Price Labels</span>
              </label>
            </div>
          )}

          {/* FIBONACCI RETRACEMENT / EXTENSION - STYLE TAB (100% TradingView Parity) */}
          {isFib && activeTab === 'style' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontSize: 12 }}>
              {/* Trend Line */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={fibOpts.showTrendLine}
                    onChange={(e) => updateFib({ showTrendLine: e.target.checked })}
                  />
                  <span>Trend line</span>
                </label>
                <input
                  type="color"
                  value={fibOpts.trendLineColor}
                  onChange={(e) => updateFib({ trendLineColor: e.target.value })}
                  style={{ width: 28, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </div>

              {/* Levels Line Width & Style */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span>Levels line</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <select
                    className="tv-input"
                    style={{ width: 64, height: 26, fontSize: 11.5 }}
                    value={draft.lineWidth}
                    onChange={(e) => setDraft({ ...draft, lineWidth: parseInt(e.target.value, 10) })}
                  >
                    {[1, 2, 3, 4].map((w) => (
                      <option key={w} value={w}>{w}px</option>
                    ))}
                  </select>
                  <select
                    className="tv-input"
                    style={{ width: 84, height: 26, fontSize: 11.5 }}
                    value={draft.lineStyle}
                    onChange={(e) => setDraft({ ...draft, lineStyle: e.target.value as 'solid' | 'dashed' | 'dotted' })}
                  >
                    <option value="solid">Solid</option>
                    <option value="dashed">Dashed</option>
                    <option value="dotted">Dotted</option>
                  </select>
                </div>
              </div>

              {/* Extend Left & Right */}
              <div style={{ display: 'flex', gap: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={fibOpts.extendLeft}
                    onChange={(e) => updateFib({ extendLeft: e.target.checked })}
                  />
                  <span>Extend lines left</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={fibOpts.extendRight}
                    onChange={(e) => updateFib({ extendRight: e.target.checked })}
                  />
                  <span>Extend lines right</span>
                </label>
              </div>

              {/* Levels Grid (2 columns like TradingView) */}
              <div style={{ borderTop: '1px solid var(--tv-border)', paddingTop: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--tv-text-secondary)', marginBottom: 8 }}>
                  LEVELS
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, maxHeight: 190, overflowY: 'auto' }}>
                  {fibOpts.levels.map((lvl, idx) => (
                    <div key={lvl.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={lvl.enabled}
                        onChange={(e) => {
                          const next = fibOpts.levels.map((l, i) => (i === idx ? { ...l, enabled: e.target.checked } : l));
                          updateFib({ levels: next });
                        }}
                      />
                      <input
                        type="number"
                        step="0.001"
                        className="tv-input"
                        style={{ width: 68, height: 24, fontSize: 11.5, padding: '0 6px' }}
                        value={lvl.value}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (!isNaN(val)) {
                            const next = fibOpts.levels.map((l, i) => (i === idx ? { ...l, value: val } : l));
                            updateFib({ levels: next });
                          }
                        }}
                      />
                      <input
                        type="color"
                        value={lvl.color}
                        onChange={(e) => {
                          const next = fibOpts.levels.map((l, i) => (i === idx ? { ...l, color: e.target.value } : l));
                          updateFib({ levels: next });
                        }}
                        style={{ width: 24, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Reverse, Background, Prices, Levels format, Alignment */}
              <div style={{ borderTop: '1px solid var(--tv-border)', paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={fibOpts.showBackground}
                      onChange={(e) => updateFib({ showBackground: e.target.checked })}
                    />
                    <span>Background</span>
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input
                      type="range"
                      min={0}
                      max={60}
                      value={Math.round(fibOpts.backgroundOpacity * 100)}
                      onChange={(e) => updateFib({ backgroundOpacity: (parseInt(e.target.value, 10) || 0) / 100 })}
                      style={{ width: 90 }}
                    />
                    <span style={{ fontSize: 11, width: 32 }}>{Math.round(fibOpts.backgroundOpacity * 100)}%</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 16 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={fibOpts.reverse}
                      onChange={(e) => updateFib({ reverse: e.target.checked })}
                    />
                    <span>Reverse</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={fibOpts.showPrices}
                      onChange={(e) => updateFib({ showPrices: e.target.checked })}
                    />
                    <span>Prices</span>
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={fibOpts.showLevels}
                      onChange={(e) => updateFib({ showLevels: e.target.checked })}
                    />
                    <span>Levels</span>
                  </label>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <select
                      className="tv-input"
                      style={{ width: 84, height: 26, fontSize: 11.5 }}
                      value={fibOpts.levelsFormat}
                      onChange={(e) => updateFib({ levelsFormat: e.target.value as 'values' | 'percent' })}
                    >
                      <option value="values">Values</option>
                      <option value="percent">Percent</option>
                    </select>
                    <select
                      className="tv-input"
                      style={{ width: 78, height: 26, fontSize: 11.5 }}
                      value={fibOpts.labelsAlign}
                      onChange={(e) => updateFib({ labelsAlign: e.target.value as 'left' | 'center' | 'right' })}
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STANDARD DRAWINGS STYLE TAB */}
          {draft.tool !== 'fixed_range_volume_profile' && !isPosition && !isFib && activeTab === 'style' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Color Palette */}
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 8 }}>
                  Line Color
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {PALETTE.map((c) => (
                    <div
                      key={c}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        backgroundColor: c,
                        cursor: 'pointer',
                        border: draft.color === c ? '2px solid var(--tv-accent)' : '1px solid var(--tv-border)',
                        boxShadow: draft.color === c ? '0 0 6px var(--tv-accent)' : 'none',
                      }}
                      onClick={() => setDraft({ ...draft, color: c })}
                      title={c}
                    />
                  ))}
                  <input
                    type="color"
                    value={draft.color || '#ffffff'}
                    onChange={(e) => setDraft({ ...draft, color: e.target.value })}
                    style={{
                      width: 24,
                      height: 24,
                      border: 'none',
                      padding: 0,
                      background: 'transparent',
                      cursor: 'pointer',
                      borderRadius: 4,
                    }}
                    title="Custom Color"
                  />
                </div>
              </div>

              {/* Line Width */}
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 8 }}>
                  Line Thickness
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[1, 2, 3, 4].map((w) => (
                    <button
                      key={w}
                      className={`tv-btn ${draft.lineWidth === w ? 'active' : ''}`}
                      style={{
                        padding: '4px 14px',
                        fontSize: 11,
                        fontWeight: 700,
                        borderColor: draft.lineWidth === w ? 'var(--tv-accent)' : undefined,
                      }}
                      onClick={() => setDraft({ ...draft, lineWidth: w })}
                    >
                      {w}px
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Style */}
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 8 }}>
                  Line Style
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['solid', 'dashed', 'dotted'] as const).map((st) => (
                    <button
                      key={st}
                      className={`tv-btn ${(draft.lineStyle || 'solid') === st ? 'active' : ''}`}
                      style={{
                        padding: '4px 12px',
                        fontSize: 11,
                        textTransform: 'capitalize',
                        borderColor: (draft.lineStyle || 'solid') === st ? 'var(--tv-accent)' : undefined,
                      }}
                      onClick={() => setDraft({ ...draft, lineStyle: st })}
                    >
                      {st === 'solid' ? '— Solid' : st === 'dashed' ? '- - Dashed' : '··· Dotted'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Background Opacity for Range / Position / Filled Tools */}
              {isFillOpacityTool(draft.tool) && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--tv-text-secondary)' }}>
                      Background Opacity
                    </label>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--tv-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                      {Math.round((draft.fillOpacity ?? getDefaultFillOpacity(draft.tool)) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={Math.round((draft.fillOpacity ?? getDefaultFillOpacity(draft.tool)) * 100)}
                    onChange={(e) => setDraft({ ...draft, fillOpacity: Number(e.target.value) / 100 })}
                    aria-label="Background opacity"
                    style={{ width: '100%', accentColor: 'var(--tv-accent)', cursor: 'pointer' }}
                  />
                </div>
              )}

              {/* Text note / Label if applicable */}
              {(draft.tool === 'text' || draft.tool === 'callout' || draft.tool === 'price_label' || draft.tool === 'sticky_note') && (
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--tv-text-secondary)', display: 'block', marginBottom: 8 }}>
                    Text / Annotation
                  </label>
                  <input
                    type="text"
                    className="tv-input"
                    value={draft.text || ''}
                    onChange={(e) => setDraft({ ...draft, text: e.target.value })}
                    placeholder="Enter annotation text..."
                    style={{ width: '100%', height: 32 }}
                  />
                </div>
              )}
            </div>
          )}

          {activeTab === 'coordinates' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ fontSize: 11, color: 'var(--tv-text-secondary)' }}>
                Exact price and timestamp anchor coordinates:
              </div>
              {draft.points.map((p, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '8px 12px',
                    backgroundColor: 'var(--tv-bg-tertiary)',
                    borderRadius: 6,
                    border: '1px solid var(--tv-border)',
                  }}
                >
                  <span style={{ fontSize: 11, fontWeight: 700, minWidth: 90 }}>
                    {draft.tool === 'long_position' || draft.tool === 'short_position'
                      ? idx === 0
                        ? 'Entry Price:'
                        : idx === 1
                        ? 'Target Price:'
                        : idx === 2
                        ? 'Stop Loss:'
                        : `Point ${idx + 1}:`
                      : draft.tool === 'price_range'
                      ? idx === 0
                        ? 'Start Level:'
                        : 'End Level:'
                      : `Point ${idx + 1}:`}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                    <span style={{ fontSize: 10, color: 'var(--tv-text-secondary)' }}>Price:</span>
                    <input
                      type="number"
                      className="tv-input"
                      value={p.price !== undefined ? p.price : ''}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (!isNaN(val)) {
                          const newPoints = [...draft.points];
                          newPoints[idx] = { ...newPoints[idx], price: val };
                          setDraft({ ...draft, points: newPoints });
                        }
                      }}
                      style={{ width: '100%', height: 28, fontSize: 11 }}
                    />
                  </div>
                  {draft.tool === 'fixed_range_volume_profile' && p.time !== undefined && (
                    <div style={{ fontSize: 10, color: 'var(--tv-text-secondary)', fontFamily: 'monospace' }}>
                      {new Date(p.time * 1000).toISOString().slice(0, 16).replace('T', ' ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="tv-modal-footer" style={{ justifyContent: isFrvp ? 'space-between' : 'flex-end' }}>
          {isFrvp && (
            <button
              className="tv-btn"
              style={{ display: 'flex', alignItems: 'center', gap: 5 }}
              onClick={() => setDraft({ ...draft, extraData: { ...DEFAULT_FRVP_OPTIONS } })}
            >
              <RotateCcw size={13} />
              <span>Defaults</span>
            </button>
          )}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="tv-btn" onClick={onClose}>
              Cancel
            </button>
            <button className="tv-btn tv-btn-primary" onClick={handleApply}>
              Ok
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
