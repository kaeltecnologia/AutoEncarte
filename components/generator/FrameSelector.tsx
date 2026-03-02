import React, { useRef } from 'react';
import { Upload, Check } from 'lucide-react';
import { useGenerator } from '../../context/GeneratorContext';
import { generatorService } from '../../services/generatorService';
import { FRAME_TEMPLATES, CATEGORY_LABELS, getBuiltinFrames } from '../../lib/builtinFrames';

const CMYK_COLORS = [
  '#E10600', '#FFD400', '#0033A0', '#2E7D32', '#F27D26', '#141414', '#7C3AED',
];

// ─── Paleta metálica ──────────────────────────────────────────────
const S = {
  card:       'rgba(255,255,255,0.04)',
  border:     'rgba(255,255,255,0.08)',
  borderActive: '#3B82F6',
  text:       '#E2E8F0',
  textMuted:  '#64748B',
  accent:     '#3B82F6',
  accentBg:   'rgba(59,130,246,0.15)',
  accentText: '#93C5FD',
  input:      'rgba(255,255,255,0.06)',
};

const FrameSelector: React.FC = () => {
  const { config, updateConfig, frames, userId, reloadFrames } = useGenerator();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);

  const frameColor = config.frameColor || config.primaryColor || '#E10600';

  // Builtin frames rendered with current color + Supabase frames
  const builtinFrames = getBuiltinFrames(frameColor);
  const allFrames = [...builtinFrames, ...frames];
  const categories = Array.from(new Set(FRAME_TEMPLATES.map(t => t.category)));
  const supabaseCategories = Array.from(new Set(frames.map(f => f.category)));

  const handleSelect = (frameId: string) => {
    // Toggle: clicking the active frame deselects it
    updateConfig({ defaultFrameId: frameId === config.defaultFrameId ? '' : frameId });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setUploading(true);
    try {
      await generatorService.uploadFrame(file, userId, `Moldura ${Date.now()}`, 'custom');
      await reloadFrames();
    } catch (err: any) {
      alert(`Erro ao enviar moldura: ${err?.message || 'Tente novamente'}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">

      {/* ── COR DAS MOLDURAS ──────────────────────────────────────── */}
      <div
        className="p-3 rounded-xl space-y-2"
        style={{ background: S.card, border: `1px solid ${S.border}` }}
      >
        <p className="text-[9px] font-black uppercase tracking-widest" style={{ color: S.textMuted }}>
          Cor das molduras
        </p>
        <div className="flex flex-wrap gap-1.5 items-center">
          {CMYK_COLORS.map(c => (
            <button
              key={c}
              onClick={() => updateConfig({ frameColor: c })}
              className="w-6 h-6 rounded-full border-2 transition-all"
              style={{
                backgroundColor: c,
                borderColor: frameColor === c ? S.accent : 'rgba(255,255,255,0.15)',
                transform: frameColor === c ? 'scale(1.25)' : 'scale(1)',
              }}
            />
          ))}
          {/* Custom color picker */}
          <div
            className="relative w-6 h-6 rounded-full overflow-hidden"
            style={{ border: '2px solid rgba(255,255,255,0.15)' }}
          >
            <input
              type="color"
              value={frameColor}
              onChange={e => updateConfig({ frameColor: e.target.value })}
              className="absolute inset-[-50%] w-[200%] h-[200%] cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* ── SEM MOLDURA ──────────────────────────────────────────── */}
      <button
        onClick={() => updateConfig({ defaultFrameId: '' })}
        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest"
        style={{
          border: !config.defaultFrameId ? `2px solid ${S.borderActive}` : `2px solid ${S.border}`,
          background: !config.defaultFrameId ? S.accentBg : S.card,
          color: !config.defaultFrameId ? S.accentText : S.textMuted,
        }}
      >
        {!config.defaultFrameId ? <Check size={14} /> : <span className="w-3.5 h-3.5 rounded-full border border-current opacity-30 inline-block" />}
        Sem moldura
      </button>

      {/* ── MOLDURAS POR CATEGORIA ───────────────────────────────── */}
      {categories.map(cat => {
        const templates = FRAME_TEMPLATES.filter(t => t.category === cat);
        return (
          <div key={cat}>
            <p className="text-[9px] font-black uppercase tracking-widest mb-2" style={{ color: S.textMuted }}>
              {CATEGORY_LABELS[cat] || cat}
            </p>
            <div className="grid grid-cols-4 gap-2">
              {templates.map(template => {
                const frame = builtinFrames.find(f => f.id === template.id)!;
                const isSelected = config.defaultFrameId === frame.id;
                return (
                  <button
                    key={frame.id}
                    onClick={() => handleSelect(frame.id)}
                    className="relative rounded-xl overflow-hidden transition-all flex items-center justify-center"
                    style={{
                      aspectRatio: '1',
                      border: isSelected ? `2px solid ${S.borderActive}` : `2px solid ${S.border}`,
                      background: S.card,
                      boxShadow: isSelected ? `0 0 14px rgba(59,130,246,0.35)` : 'none',
                    }}
                    title={frame.name}
                  >
                    <img
                      src={frame.image_url}
                      alt={frame.name}
                      className="w-full h-full object-contain p-1.5"
                    />
                    {/* Preço de exemplo por cima */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 900,
                          color: '#fff',
                          textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                        }}
                      >
                        R$9,99
                      </span>
                    </div>
                    {isSelected && (
                      <div
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full flex items-center justify-center"
                        style={{ background: S.accent }}
                      >
                        <Check size={8} className="text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* ── MOLDURAS PERSONALIZADAS (Supabase) ─────────────────── */}
      {frames.length > 0 && (
        <div>
          <p className="text-[9px] font-black uppercase tracking-widest mb-2" style={{ color: S.textMuted }}>
            Personalizado (seus uploads)
          </p>
          <div className="grid grid-cols-4 gap-2">
            {frames.map(frame => {
              const isSelected = config.defaultFrameId === frame.id;
              return (
                <button
                  key={frame.id}
                  onClick={() => handleSelect(frame.id)}
                  className="relative rounded-xl overflow-hidden transition-all flex items-center justify-center"
                  style={{
                    aspectRatio: '1',
                    border: isSelected ? `2px solid ${S.borderActive}` : `2px solid ${S.border}`,
                    background: S.card,
                    boxShadow: isSelected ? `0 0 14px rgba(59,130,246,0.35)` : 'none',
                  }}
                  title={frame.name}
                >
                  <img src={frame.image_url} alt={frame.name} className="w-full h-full object-contain p-1.5" />
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span style={{ fontSize: 10, fontWeight: 900, color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}>
                      R$9,99
                    </span>
                  </div>
                  {isSelected && (
                    <div className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full flex items-center justify-center" style={{ background: S.accent }}>
                      <Check size={8} className="text-white" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ── UPLOAD ───────────────────────────────────────────────── */}
      <div className="pt-2" style={{ borderTop: `1px solid ${S.border}` }}>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/svg+xml,image/webp"
          className="hidden"
          onChange={handleUpload}
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading || !userId}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-40"
          style={{ border: `2px dashed ${S.border}`, color: S.textMuted }}
        >
          <Upload size={13} />
          {uploading ? 'Enviando...' : 'Enviar moldura PNG personalizada'}
        </button>
        <p className="text-[9px] text-center mt-1 font-bold uppercase tracking-widest" style={{ color: '#2D3A4E' }}>
          PNG com fundo transparente — melhor resultado
        </p>
      </div>
    </div>
  );
};

export default FrameSelector;
