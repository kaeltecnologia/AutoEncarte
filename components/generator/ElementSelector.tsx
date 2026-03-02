import React, { useEffect, useState } from 'react';
import { Asset, CanvasElement } from '../../types';
import { generatorService } from '../../services/generatorService';
import { Plus, Trash2, Loader2, ChevronUp, ChevronDown } from 'lucide-react';
import { useGenerator } from '../../context/GeneratorContext';

const ElementSelector: React.FC = () => {
  const { config, addCanvasElement, removeCanvasElement, updateCanvasElement } = useGenerator();
  const [stickers, setStickers] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    generatorService.listAssets('sticker')
      .then(setStickers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const addAsset = (asset: Asset) => {
    const el: CanvasElement = {
      id: `sticker-${Date.now()}`,
      type: 'sticker',
      subtype: 'decoration',
      url: asset.url,
      x: 400,
      y: 400,
      width: 200,
      height: 200,
      zIndex: config.canvasElements.length + 10,
    };
    addCanvasElement(el);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 gap-2" style={{ color: '#64748B' }}>
        <Loader2 size={18} className="animate-spin" />
        <span className="text-xs font-bold uppercase tracking-widest">Carregando...</span>
      </div>
    );
  }

  // Elementos de decoração no canvas (excluindo badges e textos)
  const decorationElements = config.canvasElements.filter(
    el => el.type !== 'text' && el.subtype !== 'left_badge' && el.subtype !== 'right_badge'
  );

  return (
    <div className="space-y-4">
      {stickers.length === 0 ? (
        <div className="text-center py-8" style={{ color: '#475569' }}>
          <p className="text-xs font-bold uppercase tracking-widest">Nenhuma figurinha disponível</p>
          <p className="text-[10px] mt-1" style={{ color: '#334155' }}>Faça upload em Mídias → Figurinhas</p>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {stickers.map(s => (
            <button
              key={s.id}
              onClick={() => addAsset(s)}
              title={s.name}
              className="aspect-square rounded-xl p-1.5 transition-all relative group"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '2px solid rgba(255,255,255,0.08)',
              }}
            >
              <img src={s.url} alt={s.name} className="w-full h-full object-contain" />
              <div
                className="absolute inset-0 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ background: 'rgba(59,130,246,0.2)' }}
              >
                <Plus size={16} style={{ color: '#60A5FA' }} />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Decorações no canvas */}
      {decorationElements.length > 0 && (
        <div className="pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <p className="text-[10px] font-black uppercase tracking-widest mb-2" style={{ color: '#475569' }}>
            Na tela ({decorationElements.length})
          </p>
          <div className="space-y-1">
            {decorationElements.map(el => (
              <div
                key={el.id}
                className="flex items-center gap-2 rounded-xl px-3 py-2"
                style={{ background: 'rgba(255,255,255,0.04)' }}
              >
                <img src={el.url} alt="" className="w-8 h-8 object-contain rounded-lg" />
                <span className="flex-1 text-[9px] font-bold capitalize truncate" style={{ color: '#94A3B8' }}>
                  Camada {el.zIndex}
                </span>
                {/* Layer controls */}
                <button
                  onClick={() => updateCanvasElement(el.id, { zIndex: (el.zIndex || 0) + 1 })}
                  className="p-1 rounded" style={{ color: '#475569' }}
                  title="Para frente"
                >
                  <ChevronUp size={12} />
                </button>
                <button
                  onClick={() => updateCanvasElement(el.id, { zIndex: Math.max(0, (el.zIndex || 0) - 1) })}
                  className="p-1 rounded" style={{ color: '#475569' }}
                  title="Para trás"
                >
                  <ChevronDown size={12} />
                </button>
                <button
                  onClick={() => removeCanvasElement(el.id)}
                  className="p-1 rounded"
                  style={{ color: '#475569' }}
                  title="Remover"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ElementSelector;
