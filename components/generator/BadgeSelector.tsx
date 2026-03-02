import React, { useEffect, useState } from 'react';
import { Asset, CanvasElement } from '../../types';
import { generatorService } from '../../services/generatorService';
import { useGenerator } from '../../context/GeneratorContext';
import { Loader2, X, ChevronUp, ChevronDown } from 'lucide-react';

interface BadgeSelectorProps {
  side: 'left' | 'right';
}

const BadgeSelector: React.FC<BadgeSelectorProps> = ({ side }) => {
  const { config, addCanvasElement, removeCanvasElement, updateCanvasElement } = useGenerator();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  const subtype = side === 'left' ? 'left_badge' : 'right_badge';

  // Elemento atual deste lado no canvas
  const currentBadge = config.canvasElements.find(el => el.subtype === subtype);

  useEffect(() => {
    generatorService.listAssets('brasao')
      .then(setAssets)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleSelect = (asset: Asset) => {
    // Remove badge anterior deste lado se existir
    if (currentBadge) {
      removeCanvasElement(currentBadge.id);
    }

    // Posição pré-definida: esquerdo = top-left, direito = top-right
    const x = side === 'left' ? 60 : 720; // canvas 1080px, badge 300px
    const el: CanvasElement = {
      id: `badge-${side}-${Date.now()}`,
      type: 'brasao',
      subtype,
      url: asset.url,
      x,
      y: 60,
      width: 300,
      height: 300,
      zIndex: 50,
    };
    addCanvasElement(el);
  };

  const handleRemove = () => {
    if (currentBadge) removeCanvasElement(currentBadge.id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8 gap-2" style={{ color: '#64748B' }}>
        <Loader2 size={18} className="animate-spin" />
        <span className="text-xs font-bold uppercase tracking-widest">Carregando...</span>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Badge atual */}
      {currentBadge && (
        <div
          className="flex items-center gap-2 rounded-xl p-3"
          style={{ background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)' }}
        >
          <img src={currentBadge.url} alt="" className="w-10 h-10 object-contain rounded-lg" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <span className="flex-1 text-[10px] font-bold" style={{ color: '#93C5FD' }}>
            {side === 'left' ? 'Ativo esq.' : 'Ativo dir.'} · camada {currentBadge.zIndex}
          </span>
          {/* Layer controls */}
          <button
            onClick={() => updateCanvasElement(currentBadge.id, { zIndex: currentBadge.zIndex + 1 })}
            className="p-1 rounded-lg" style={{ color: '#64748B' }}
            title="Para frente"
          ><ChevronUp size={12} /></button>
          <button
            onClick={() => updateCanvasElement(currentBadge.id, { zIndex: Math.max(0, currentBadge.zIndex - 1) })}
            className="p-1 rounded-lg" style={{ color: '#64748B' }}
            title="Para trás"
          ><ChevronDown size={12} /></button>
          <button
            onClick={handleRemove}
            className="p-1.5 rounded-lg"
            style={{ color: '#EF4444' }}
            title="Remover"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Grade de brasões */}
      {assets.length === 0 ? (
        <div className="text-center py-8" style={{ color: '#475569' }}>
          <p className="text-xs font-bold uppercase tracking-widest">Nenhum brasão disponível</p>
          <p className="text-[10px] mt-1" style={{ color: '#334155' }}>Faça upload em Mídias → Brasões</p>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {assets.map(asset => {
            const isSelected = currentBadge?.url === asset.url;
            return (
              <button
                key={asset.id}
                onClick={() => handleSelect(asset)}
                title={asset.name}
                className="aspect-square rounded-xl p-1.5 transition-all relative group"
                style={{
                  background: isSelected ? 'rgba(59,130,246,0.2)' : 'rgba(255,255,255,0.04)',
                  border: isSelected ? '2px solid #3B82F6' : '2px solid rgba(255,255,255,0.08)',
                }}
              >
                <img src={asset.url} alt={asset.name} className="w-full h-full object-contain" />
                {isSelected && (
                  <div
                    className="absolute top-1 right-1 w-4 h-4 rounded-full flex items-center justify-center"
                    style={{ background: '#3B82F6' }}
                  >
                    <span className="text-white text-[8px] font-black">✓</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      <p className="text-[9px] font-bold uppercase tracking-widest" style={{ color: '#334155' }}>
        {side === 'left'
          ? 'Posicionado no topo esquerdo — arraste para ajustar'
          : 'Posicionado no topo direito — arraste para ajustar'}
      </p>
    </div>
  );
};

export default BadgeSelector;
