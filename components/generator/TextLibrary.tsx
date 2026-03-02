import React, { useState } from 'react';
import { Plus, Trash2, Bold, Italic, Type, ChevronUp, ChevronDown } from 'lucide-react';
import { useGenerator } from '../../context/GeneratorContext';
import { CanvasElement } from '../../types';

// ─── Fontes de impacto / chamada de atenção ───────────────────────
const FONT_FAMILIES = [
  // Impacto / chamada de atenção
  { value: 'Anton',          label: 'Anton',          group: 'Impacto' },
  { value: 'Bungee',         label: 'Bungee',          group: 'Impacto' },
  { value: 'Bebas Neue',     label: 'Bebas Neue',      group: 'Impacto' },
  { value: 'Righteous',      label: 'Righteous',       group: 'Impacto' },
  { value: 'Russo One',      label: 'Russo One',       group: 'Impacto' },
  { value: 'Teko',           label: 'Teko Bold',       group: 'Impacto' },
  { value: 'Lilita One',     label: 'Lilita One',      group: 'Impacto' },
  { value: 'Archivo Black',  label: 'Archivo Black',   group: 'Impacto' },
  { value: 'Black Han Sans', label: 'Black Han Sans',  group: 'Impacto' },
  { value: 'Impact',         label: 'Impact',          group: 'Impacto' },
  // Sem serifa clássicas
  { value: 'Oswald',         label: 'Oswald',          group: 'Sem Serifa' },
  { value: 'Montserrat',     label: 'Montserrat',      group: 'Sem Serifa' },
  { value: 'Inter',          label: 'Inter',           group: 'Sem Serifa' },
  { value: 'Arial',          label: 'Arial',           group: 'Sem Serifa' },
  { value: 'Roboto',         label: 'Roboto',          group: 'Sem Serifa' },
  // Serifa / display
  { value: 'Georgia',        label: 'Georgia',         group: 'Serifa' },
];

const CATEGORY_LABELS: Record<string, string> = {
  header: 'Cabeçalho',
  promo: 'Promoções',
  footer: 'Rodapé',
  custom: 'Outros',
};

// ─── Paleta metálica ──────────────────────────────────────────────
const S = {
  card:        'rgba(255,255,255,0.04)',
  cardHover:   'rgba(255,255,255,0.07)',
  border:      'rgba(255,255,255,0.08)',
  borderFocus: '#3B82F6',
  text:        '#E2E8F0',
  textMuted:   '#64748B',
  textDim:     '#334155',
  accent:      '#3B82F6',
  accentBg:    'rgba(59,130,246,0.15)',
  accentText:  '#93C5FD',
  danger:      '#EF4444',
  dangerBg:    'rgba(239,68,68,0.1)',
};

const TextLibrary: React.FC = () => {
  const { predefinedTexts, config, addCanvasElement, updateCanvasElement, removeCanvasElement } = useGenerator();
  const [activeCategory, setActiveCategory] = useState<string>('promo');

  const textElements = config.canvasElements.filter(el => el.type === 'text');

  const addText = (text: string) => {
    const newEl: CanvasElement = {
      id: `text-${Date.now()}`,
      type: 'text',
      text,
      x: 80,
      y: 100,
      width: 700,
      height: 140,
      fontSize: 100,
      fontFamily: 'Anton',
      color: '#FFFFFF',
      bold: false,
      italic: false,
      zIndex: 200 + config.canvasElements.length,
    };
    addCanvasElement(newEl);
  };

  const categories: string[] = Array.from(new Set(predefinedTexts.map(t => t.category)));

  const moveLayer = (el: CanvasElement, dir: 'up' | 'down') => {
    const delta = dir === 'up' ? 1 : -1;
    updateCanvasElement(el.id, { zIndex: Math.max(0, (el.zIndex || 0) + delta) });
  };

  return (
    <div className="space-y-5">
      {/* Biblioteca de textos pré-definidos */}
      <div>
        {/* Abas de categoria */}
        <div className="flex gap-1 mb-3 flex-wrap">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest transition-all"
              style={{
                background: activeCategory === cat ? S.accentBg : S.card,
                color: activeCategory === cat ? S.accentText : S.textMuted,
                border: `1px solid ${activeCategory === cat ? S.accent : S.border}`,
              }}
            >
              {CATEGORY_LABELS[cat] || cat}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {predefinedTexts
            .filter(t => t.category === activeCategory)
            .map(t => (
              <button
                key={t.id}
                onClick={() => addText(t.text)}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-all group"
                style={{ background: S.card, border: `1px solid ${S.border}` }}
              >
                <span className="text-[10px] font-bold line-clamp-1" style={{ color: S.text }}>
                  {t.text}
                </span>
                <Plus size={13} style={{ color: S.textMuted, flexShrink: 0 }} />
              </button>
            ))}
        </div>
        {/* Texto em branco */}
        <button
          onClick={() => addText('TEXTO LIVRE')}
          className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
          style={{ border: `2px dashed ${S.border}`, color: S.textMuted }}
        >
          <Type size={13} />
          Texto em branco
        </button>
      </div>

      {/* Textos adicionados ao encarte */}
      {textElements.length > 0 && (
        <div>
          <p className="text-[9px] font-black uppercase tracking-widest mb-2" style={{ color: S.textMuted }}>
            No encarte ({textElements.length})
          </p>
          <div className="space-y-2">
            {textElements.map(el => (
              <TextElementEditor
                key={el.id}
                element={el}
                onUpdate={(updates) => updateCanvasElement(el.id, updates)}
                onRemove={() => removeCanvasElement(el.id)}
                onMoveLayer={(dir) => moveLayer(el, dir)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Editor de texto individual ───────────────────────────────────
interface TextElementEditorProps {
  element: CanvasElement;
  onUpdate: (updates: Partial<CanvasElement>) => void;
  onRemove: () => void;
  onMoveLayer: (dir: 'up' | 'down') => void;
}

const TextElementEditor: React.FC<TextElementEditorProps> = ({ element, onUpdate, onRemove, onMoveLayer }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{ background: S.card, border: `1px solid ${S.border}` }}
    >
      {/* Row compacta */}
      <div className="flex items-center gap-2 px-3 py-2">
        {/* Toggle expand */}
        <button
          onClick={() => setExpanded(v => !v)}
          className="flex-1 text-left text-[10px] font-black truncate"
          style={{ color: S.text }}
        >
          {element.text || '…'}
        </button>
        {/* Camada */}
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => onMoveLayer('up')}
            className="w-6 h-6 rounded-lg flex items-center justify-center transition-colors"
            style={{ color: S.textMuted }}
            title="Trazer para frente"
          >
            <ChevronUp size={12} />
          </button>
          <button
            onClick={() => onMoveLayer('down')}
            className="w-6 h-6 rounded-lg flex items-center justify-center transition-colors"
            style={{ color: S.textMuted }}
            title="Enviar para trás"
          >
            <ChevronDown size={12} />
          </button>
        </div>
        {/* Remover */}
        <button
          onClick={onRemove}
          className="w-6 h-6 rounded-lg flex items-center justify-center"
          style={{ color: S.danger }}
          title="Remover"
        >
          <Trash2 size={12} />
        </button>
      </div>

      {/* Opções expandidas */}
      {expanded && (
        <div className="px-3 pb-3 space-y-2" style={{ borderTop: `1px solid ${S.border}` }}>
          {/* Texto */}
          <textarea
            value={element.text || ''}
            onChange={e => onUpdate({ text: e.target.value })}
            rows={2}
            className="w-full mt-2 px-3 py-2 rounded-xl text-sm font-bold resize-none outline-none transition-all"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: `1px solid ${S.border}`,
              color: S.text,
            }}
          />

          {/* Fonte */}
          <select
            value={element.fontFamily || 'Anton'}
            onChange={e => onUpdate({ fontFamily: e.target.value })}
            className="w-full px-2 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-widest outline-none"
            style={{
              background: 'rgba(255,255,255,0.06)',
              border: `1px solid ${S.border}`,
              color: S.text,
            }}
          >
            {(() => {
              const groups = Array.from(new Set(FONT_FAMILIES.map(f => f.group)));
              return groups.map(group => (
                <optgroup key={group} label={group}>
                  {FONT_FAMILIES.filter(f => f.group === group).map(f => (
                    <option key={f.value} value={f.value}>{f.label}</option>
                  ))}
                </optgroup>
              ));
            })()}
          </select>

          {/* Tamanho + Cor */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[9px] font-black uppercase mb-1" style={{ color: S.textMuted }}>Tamanho</p>
              <input
                type="number"
                value={element.fontSize || 100}
                onChange={e => onUpdate({ fontSize: Number(e.target.value) })}
                min={20}
                max={500}
                step={10}
                className="w-full px-2 py-1.5 rounded-xl text-xs font-bold outline-none"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: `1px solid ${S.border}`,
                  color: S.text,
                }}
              />
            </div>
            <div>
              <p className="text-[9px] font-black uppercase mb-1" style={{ color: S.textMuted }}>Cor</p>
              <div
                className="relative h-8 rounded-xl overflow-hidden"
                style={{ border: `1px solid ${S.border}` }}
              >
                <input
                  type="color"
                  value={element.color || '#FFFFFF'}
                  onChange={e => onUpdate({ color: e.target.value })}
                  className="absolute inset-[-50%] w-[200%] h-[200%] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Negrito / Itálico */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onUpdate({ bold: !element.bold })}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all"
              style={{
                background: element.bold ? S.accentBg : S.card,
                color: element.bold ? S.accentText : S.textMuted,
                border: `1px solid ${element.bold ? S.accent : S.border}`,
              }}
            >
              <Bold size={11} /> Negrito
            </button>
            <button
              onClick={() => onUpdate({ italic: !element.italic })}
              className="flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all"
              style={{
                background: element.italic ? S.accentBg : S.card,
                color: element.italic ? S.accentText : S.textMuted,
                border: `1px solid ${element.italic ? S.accent : S.border}`,
              }}
            >
              <Italic size={11} /> Itálico
            </button>
          </div>

          {/* Camada (z-index) */}
          <div>
            <p className="text-[9px] font-black uppercase mb-1" style={{ color: S.textMuted }}>
              Camada: {element.zIndex}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => onMoveLayer('down')}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest"
                style={{ background: S.card, border: `1px solid ${S.border}`, color: S.textMuted }}
              >
                <ChevronDown size={11} /> Para trás
              </button>
              <button
                onClick={() => onMoveLayer('up')}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest"
                style={{ background: S.card, border: `1px solid ${S.border}`, color: S.textMuted }}
              >
                <ChevronUp size={11} /> Para frente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TextLibrary;
