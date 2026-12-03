import React, { useState } from 'react';
import { Play, RotateCcw, FileCode, Check } from 'lucide-react';
import { STRATEGY_TEMPLATES, StrategyTemplate } from '../../services/pineScriptEngine';

interface PineEditorProps {
  code: string;
  onChangeCode: (code: string) => void;
  onRunStrategy: () => void;
}

export const PineEditor: React.FC<PineEditorProps> = ({ code, onChangeCode, onRunStrategy }) => {
  const [selectedTemplate, setSelectedTemplate] = useState<string>('sma_cross');

  const handleSelectTemplate = (tmpl: StrategyTemplate) => {
    setSelectedTemplate(tmpl.id);
    onChangeCode(tmpl.code);
  };

  return (
    <div className="tv-pine-editor">
      {/* Pine Toolbar */}
      <div className="tv-pine-toolbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--tv-accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <FileCode size={14} /> Pine Editor (v5)
          </span>

          <select
            className="tv-btn"
            style={{
              height: 24,
              fontSize: 11,
              backgroundColor: 'var(--tv-bg-tertiary)',
              border: '1px solid var(--tv-border)',
              borderRadius: 3,
            }}
            value={selectedTemplate}
            onChange={(e) => {
              const tmpl = STRATEGY_TEMPLATES.find((t) => t.id === e.target.value);
              if (tmpl) handleSelectTemplate(tmpl);
            }}
          >
            {STRATEGY_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            className="tv-btn"
            style={{
              height: 24,
              padding: '0 10px',
              backgroundColor: 'var(--tv-accent)',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: 11,
            }}
            onClick={onRunStrategy}
            title="Execute strategy on historical candlestick data"
          >
            <Play size={12} fill="#ffffff" />
            <span>Apply to Chart & Backtest</span>
          </button>
        </div>
      </div>

      {/* Editor Textarea */}
      <textarea
        className="tv-pine-textarea"
        value={code}
        onChange={(e) => onChangeCode(e.target.value)}
        spellCheck={false}
        placeholder="Write Pine Script code here..."
      />
    </div>
  );
};
