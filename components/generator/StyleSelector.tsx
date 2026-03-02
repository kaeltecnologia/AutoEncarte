import React from 'react';
import { useGenerator } from '../../context/GeneratorContext';
import { usePlan } from '../../context/PlanContext';
import { usePlanGate } from '../UpgradeModal';

const CMYK_COLORS = [
  '#E10600', '#FFD400', '#0033A0', '#2E7D32', '#F27D26', '#141414', '#FFFFFF',
];

const FORMATS = [
  { id: 'A4',     label: 'A4',    icon: 'fa-file' },
  { id: 'SQUARE', label: 'Feed',  icon: 'fa-square' },
  { id: 'STORY',  label: 'Story', icon: 'fa-mobile-screen' },
];

const PRICE_STYLES = [
  { value: 'market',  label: 'Mercadão' },
  { value: 'classic', label: 'Clássico' },
  { value: 'modern',  label: 'Moderno'  },
  { value: 'badge',   label: 'Selo'     },
  { value: 'minimal', label: 'Minimal'  },
];

// ─── Paleta metálica ──────────────────────────────────────────────
const S = {
  card:       'rgba(255,255,255,0.04)',
  border:     'rgba(255,255,255,0.08)',
  text:       '#E2E8F0',
  textMuted:  '#64748B',
  accent:     '#3B82F6',
  accentBg:   'rgba(59,130,246,0.15)',
  accentText: '#93C5FD',
  input:      'rgba(255,255,255,0.06)',
};

// ─── Componentes reutilizáveis ────────────────────────────────────
const Toggle: React.FC<{ on: boolean; onToggle: () => void; label: string }> = ({ on, onToggle, label }) => (
  <div className="flex items-center justify-between">
    <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: S.textMuted }}>{label}</span>
    <button
      onClick={onToggle}
      className="relative w-10 h-5 rounded-full transition-all"
      style={{ background: on ? S.accent : 'rgba(255,255,255,0.12)' }}
    >
      <span
        className="absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all"
        style={{ left: on ? '22px' : '2px' }}
      />
    </button>
  </div>
);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[9px] font-black uppercase tracking-widest mb-2" style={{ color: S.textMuted }}>
    {children}
  </p>
);

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[9px] font-black uppercase tracking-widest mb-1.5" style={{ color: S.textMuted }}>
    {children}
  </p>
);

const ColorRow: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => (
  <div className="flex flex-wrap gap-1.5 items-center">
    {CMYK_COLORS.map(c => (
      <button
        key={c}
        onClick={() => onChange(c)}
        className="w-6 h-6 rounded-full border-2 transition-all"
        style={{
          backgroundColor: c,
          borderColor: value === c ? S.accent : 'rgba(255,255,255,0.15)',
          transform: value === c ? 'scale(1.2)' : 'scale(1)',
        }}
      />
    ))}
    <div className="relative w-6 h-6 rounded-full overflow-hidden" style={{ border: '2px solid rgba(255,255,255,0.15)' }}>
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="absolute inset-[-50%] w-[200%] h-[200%] cursor-pointer"
      />
    </div>
  </div>
);

const ColorPicker: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => (
  <div className="relative h-9 rounded-xl overflow-hidden" style={{ border: `1px solid ${S.border}` }}>
    <input
      type="color"
      value={value}
      onChange={e => onChange(e.target.value)}
      className="absolute inset-[-50%] w-[200%] h-[200%] cursor-pointer"
    />
  </div>
);

// ─── Componente principal ─────────────────────────────────────────
const StyleSelector: React.FC = () => {
  const { config, updateConfig } = useGenerator();
  const { can } = usePlan();
  const { gate, UpgradeGate } = usePlanGate();
  const isClassic = (config.layoutType ?? 'classic') !== 'split_column';

  const formatLocked = (formatId: string): boolean => {
    if (formatId === 'SQUARE') return !can('format_square');
    if (formatId === 'STORY')  return !can('format_story');
    return false; // A4 always allowed
  };

  const handleFormatClick = (formatId: string) => {
    if (formatLocked(formatId)) {
      gate(
        formatId === 'SQUARE' ? 'Formato Feed (Quadrado)' : 'Formato Story (Vertical)',
        'Pro',
        'O plano Start inclui apenas o formato A4. Faça upgrade para Pro ou Max para usar Feed e Story.'
      );
      return;
    }
    updateConfig({ format: formatId as any });
  };

  return (
    <div className="space-y-5">

      {/* ══════════════════════════════════════
          1. FORMATO E GRADE
         ══════════════════════════════════════ */}
      <div
        className="space-y-3 p-3 rounded-xl"
        style={{ background: S.card, border: `1px solid ${S.border}` }}
      >
        <SectionTitle>Formato do encarte</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          {FORMATS.map(f => {
            const active = config.format === f.id;
            const locked = formatLocked(f.id);
            return (
              <button
                key={f.id}
                onClick={() => handleFormatClick(f.id)}
                className="py-2 rounded-xl flex flex-col items-center gap-1 transition-all relative"
                style={{
                  background: active ? S.accentBg : locked ? 'rgba(255,255,255,0.02)' : 'transparent',
                  border: `1px solid ${active ? S.accent : locked ? 'rgba(255,255,255,0.06)' : S.border}`,
                  color: active ? S.accentText : locked ? '#2D3A4E' : S.textMuted,
                  opacity: locked ? 0.6 : 1,
                }}
              >
                {locked && (
                  <i className="fa-solid fa-lock absolute top-1.5 right-1.5 text-[8px]" style={{ color: '#3B82F6' }} />
                )}
                <i className={`fa-solid ${f.icon} text-sm`} />
                <span className="text-[9px] font-black uppercase tracking-widest">{f.label}</span>
              </button>
            );
          })}
        </div>
        {UpgradeGate}

        <SectionTitle>Tipo de grade</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: 'classic',      label: 'Grade',  icon: 'fa-table-cells' },
            { value: 'split_column', label: 'Split',  icon: 'fa-columns'     },
          ].map(opt => {
            const active = (config.layoutType ?? 'classic') === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => updateConfig({ layoutType: opt.value as any })}
                className="py-2 rounded-xl flex items-center justify-center gap-2 transition-all"
                style={{
                  background: active ? S.accentBg : 'transparent',
                  border: `1px solid ${active ? S.accent : S.border}`,
                  color: active ? S.accentText : S.textMuted,
                }}
              >
                <i className={`fa-solid ${opt.icon} text-xs`} />
                <span className="text-[10px] font-black uppercase tracking-widest">{opt.label}</span>
              </button>
            );
          })}
        </div>

        {/* Grade: Colunas + Espaço */}
        {isClassic && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label>Colunas</Label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateConfig({ gridColumns: Math.max(1, config.gridColumns - 1) })}
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-lg"
                  style={{ background: S.input, border: `1px solid ${S.border}`, color: S.text }}
                >-</button>
                <span className="flex-1 text-center font-black text-lg" style={{ color: S.text }}>{config.gridColumns}</span>
                <button
                  onClick={() => updateConfig({ gridColumns: Math.min(6, config.gridColumns + 1) })}
                  className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-lg"
                  style={{ background: S.input, border: `1px solid ${S.border}`, color: S.text }}
                >+</button>
              </div>
            </div>
            <div>
              <Label>Espaço: {config.gridGap}px</Label>
              <input
                type="range" min="0" max="60" step="4"
                value={config.gridGap}
                onChange={e => updateConfig({ gridGap: parseInt(e.target.value) })}
                className="w-full mt-3 accent-blue-500"
              />
            </div>
          </div>
        )}

        {/* Split: cor do card destaque */}
        {!isClassic && (
          <div>
            <Label>Cor do card destaque (split)</Label>
            <ColorPicker
              value={config.featuredColumnBgColor ?? '#F59E0B'}
              onChange={v => updateConfig({ featuredColumnBgColor: v })}
            />
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════
          2. PRODUTO — card, borda, imagem
         ══════════════════════════════════════ */}
      <div
        className="space-y-3 p-3 rounded-xl"
        style={{ background: S.card, border: `1px solid ${S.border}` }}
      >
        <SectionTitle>Card do produto</SectionTitle>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Fundo do card</Label>
            <ColorPicker
              value={config.productCardBg ?? '#FFFFFF'}
              onChange={v => updateConfig({ productCardBg: v })}
            />
          </div>
          <div>
            <Label>Opacidade: {config.productCardOpacity ?? 100}%</Label>
            <input
              type="range" min="0" max="100" step="5"
              value={config.productCardOpacity ?? 100}
              onChange={e => updateConfig({ productCardOpacity: parseInt(e.target.value) })}
              className="w-full mt-3 accent-blue-500"
            />
          </div>
        </div>

        <div>
          <Label>Cor da borda</Label>
          <ColorRow
            value={config.productBorderColor || '#E10600'}
            onChange={v => updateConfig({ productBorderColor: v })}
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label>Espessura da borda: {config.productBorderWidth ?? 4}px</Label>
            <input
              type="range" min="0" max="12" step="1"
              value={config.productBorderWidth ?? 4}
              onChange={e => updateConfig({ productBorderWidth: parseInt(e.target.value) })}
              className="w-full mt-2 accent-blue-500"
            />
          </div>
          <div>
            <Label>Arredondamento: {config.productBorderRadius ?? 24}px</Label>
            <input
              type="range" min="0" max="60" step="4"
              value={config.productBorderRadius ?? 24}
              onChange={e => updateConfig({ productBorderRadius: parseInt(e.target.value) })}
              className="w-full mt-2 accent-blue-500"
            />
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════
          3. PREÇO — estilo e cor
         ══════════════════════════════════════ */}
      <div
        className="space-y-3 p-3 rounded-xl"
        style={{ background: S.card, border: `1px solid ${S.border}` }}
      >
        <SectionTitle>Estilo do preço</SectionTitle>
        <div className="grid grid-cols-3 gap-1.5">
          {PRICE_STYLES.map(ps => {
            const active = config.priceStyle === ps.value;
            return (
              <button
                key={ps.value}
                onClick={() => updateConfig({ priceStyle: ps.value as any })}
                className="py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all"
                style={{
                  background: active ? S.accentBg : 'transparent',
                  border: `1px solid ${active ? S.accent : S.border}`,
                  color: active ? S.accentText : S.textMuted,
                }}
              >
                {ps.label}
              </button>
            );
          })}
        </div>
        <div>
          <Label>Cor de fundo do preço</Label>
          <ColorRow value={config.priceColor} onChange={v => updateConfig({ priceColor: v })} />
        </div>
        <div>
          <Label>Cor do texto do preço</Label>
          <ColorRow value={config.fontColorPrice ?? '#FFFFFF'} onChange={v => updateConfig({ fontColorPrice: v })} />
        </div>
      </div>

      {/* ══════════════════════════════════════
          4. BARRA DO CABEÇALHO
         ══════════════════════════════════════ */}
      {isClassic && (
        <div
          className="space-y-3 p-3 rounded-xl"
          style={{ background: S.card, border: `1px solid ${S.border}` }}
        >
          <Toggle
            label="Barra do cabeçalho"
            on={config.showTopBar ?? false}
            onToggle={() => updateConfig({ showTopBar: !(config.showTopBar ?? false) })}
          />
          {(config.showTopBar ?? false) && (
            <>
              <Toggle
                label="Mostrar logo na barra"
                on={config.showLogo ?? false}
                onToggle={() => updateConfig({ showLogo: !(config.showLogo ?? false) })}
              />
              <div>
                <Label>Altura: {config.topBarHeight || 300}px</Label>
                <input
                  type="range" min="100" max="700" step="20"
                  value={config.topBarHeight || 300}
                  onChange={e => updateConfig({ topBarHeight: parseInt(e.target.value) })}
                  className="w-full accent-blue-500"
                />
              </div>
              <div>
                <Label>Cor da barra</Label>
                <ColorRow
                  value={config.topBarColor || config.primaryColor}
                  onChange={v => updateConfig({ topBarColor: v })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Título</Label>
                  <input
                    type="text"
                    value={config.headerTitle || ''}
                    onChange={e => updateConfig({ headerTitle: e.target.value })}
                    placeholder="Ex: SUPER OFERTAS"
                    className="w-full px-2 py-1.5 rounded-lg text-xs font-bold outline-none"
                    style={{ background: S.input, border: `1px solid ${S.border}`, color: S.text }}
                  />
                </div>
                <div>
                  <Label>Subtítulo</Label>
                  <input
                    type="text"
                    value={config.headerSubtitle || ''}
                    onChange={e => updateConfig({ headerSubtitle: e.target.value })}
                    placeholder="Ex: Da semana"
                    className="w-full px-2 py-1.5 rounded-lg text-xs font-bold outline-none"
                    style={{ background: S.input, border: `1px solid ${S.border}`, color: S.text }}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════
          5. RODAPÉ
         ══════════════════════════════════════ */}
      <div
        className="space-y-3 p-3 rounded-xl"
        style={{ background: S.card, border: `1px solid ${S.border}` }}
      >
        <Toggle
          label="Rodapé"
          on={config.showFooter ?? false}
          onToggle={() => updateConfig({ showFooter: !(config.showFooter ?? false) })}
        />
        {(config.showFooter ?? false) && (
          <>
            <div>
              <Label>Cor do rodapé</Label>
              <ColorRow
                value={config.footer.backgroundColor || config.primaryColor}
                onChange={v => updateConfig({ footer: { ...config.footer, backgroundColor: v } })}
              />
            </div>
            {[
              { key: 'phone',        placeholder: 'Telefone / WhatsApp' },
              { key: 'address',      placeholder: 'Endereço' },
              { key: 'city',         placeholder: 'Cidade' },
              { key: 'validityText', placeholder: 'Validade das ofertas' },
            ].map(f => (
              <input
                key={f.key}
                type="text"
                placeholder={f.placeholder}
                value={(config.footer as any)[f.key] || ''}
                onChange={e => updateConfig({ footer: { ...config.footer, [f.key]: e.target.value } })}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold outline-none"
                style={{ background: S.input, border: `1px solid ${S.border}`, color: S.text }}
              />
            ))}
            <div>
              <Label>Texto de delivery (opcional)</Label>
              <input
                type="text"
                placeholder="Ex: TEMOS DELIVERY"
                value={config.deliveryText || ''}
                onChange={e => updateConfig({ deliveryText: e.target.value })}
                className="w-full px-3 py-2 rounded-xl text-xs font-bold outline-none"
                style={{ background: S.input, border: `1px solid ${S.border}`, color: S.text }}
              />
            </div>
          </>
        )}
      </div>

    </div>
  );
};

export default StyleSelector;
