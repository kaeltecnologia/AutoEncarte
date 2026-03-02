import React, { useState, useMemo, useEffect } from 'react';
import { Search, Plus, Trash2, Star, ArrowUp, ArrowDown, ChevronDown, ChevronUp } from 'lucide-react';
import { useGenerator } from '../../context/GeneratorContext';
import { UserProduct, GlobalProduct, OfferProduct, Frame } from '../../types';
import { productService } from '../../services/productService';

type Tab = 'meus' | 'favoritos' | 'base';

// ─── Paleta metálica ──────────────────────────────────────────────
const S = {
  card:       'rgba(255,255,255,0.04)',
  cardHover:  'rgba(255,255,255,0.07)',
  border:     'rgba(255,255,255,0.08)',
  text:       '#E2E8F0',
  textMuted:  '#64748B',
  accent:     '#3B82F6',
  accentBg:   'rgba(59,130,246,0.15)',
  accentText: '#93C5FD',
  amber:      '#F59E0B',
  amberBg:    'rgba(245,158,11,0.12)',
  amberText:  '#FCD34D',
  input:      'rgba(255,255,255,0.06)',
  danger:     '#EF4444',
};

const ProductSelector: React.FC = () => {
  const {
    userProducts,
    config,
    addHighlightProduct,
    addSecondaryProduct,
    removeHighlightProduct,
    removeSecondaryProduct,
    updateHighlightProduct,
    updateSecondaryProduct,
    moveProductToHighlight,
    moveProductToSecondary,
    frames,
    loading,
    userId,
  } = useGenerator();

  const [tab, setTab] = useState<Tab>('meus');
  const [search, setSearch] = useState('');
  const [globalProducts, setGlobalProducts] = useState<GlobalProduct[]>([]);
  const [loadingGlobal, setLoadingGlobal] = useState(false);
  const [showHighlight, setShowHighlight] = useState(true);
  const [showSecondary, setShowSecondary] = useState(true);

  useEffect(() => {
    if (tab === 'base' && globalProducts.length === 0) {
      setLoadingGlobal(true);
      productService.listGlobalProducts(undefined, 0)
        .then(r => setGlobalProducts(r.data))
        .catch(console.error)
        .finally(() => setLoadingGlobal(false));
    }
  }, [tab]);

  const sourceProducts: UserProduct[] = useMemo(() => {
    if (tab === 'favoritos') return userProducts.filter(p => p.is_favorite);
    return userProducts;
  }, [tab, userProducts]);

  const filteredSource = useMemo(() => {
    const term = search.toLowerCase();
    if (tab === 'base') {
      return globalProducts.filter(p => p.name.toLowerCase().includes(term));
    }
    return sourceProducts.filter(p => p.name.toLowerCase().includes(term));
  }, [tab, sourceProducts, globalProducts, search]);

  const allAdded = useMemo(() => {
    return new Set([
      ...config.highlightProducts.map(p => p.id),
      ...config.secondaryProducts.map(p => p.id),
    ]);
  }, [config.highlightProducts, config.secondaryProducts]);

  const handleAdd = (product: UserProduct | GlobalProduct) => {
    const asUser: UserProduct = 'user_id' in product
      ? product
      : { ...(product as any), user_id: userId || '', origin: 'global' as const, created_at: '' };
    addSecondaryProduct(asUser);
  };

  const TABS: { id: Tab; label: string }[] = [
    { id: 'meus',      label: 'Meus' },
    { id: 'favoritos', label: 'Favoritos' },
    { id: 'base',      label: 'Base' },
  ];

  return (
    <div className="space-y-4">
      {/* Abas */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${S.border}` }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="flex-1 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all"
            style={{
              background: tab === t.id ? S.accentBg : 'transparent',
              color: tab === t.id ? S.accentText : S.textMuted,
              border: `1px solid ${tab === t.id ? S.accent : 'transparent'}`,
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Busca */}
      <div className="relative">
        <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: S.textMuted }} />
        <input
          type="text"
          placeholder="Buscar produto..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-8 py-2 rounded-xl text-xs font-bold outline-none transition-colors"
          style={{ background: S.input, border: `1px solid ${S.border}`, color: S.text }}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-lg leading-none"
            style={{ color: S.textMuted }}
          >
            ×
          </button>
        )}
      </div>

      {/* Lista de produtos disponíveis */}
      <div className="max-h-52 overflow-y-auto space-y-1 pr-0.5">
        {(loading.products || loadingGlobal) ? (
          <div className="text-center py-4 text-xs font-bold uppercase tracking-widest" style={{ color: S.textMuted }}>
            Carregando...
          </div>
        ) : filteredSource.length === 0 ? (
          <div className="text-center py-4 text-xs font-bold uppercase tracking-widest" style={{ color: S.textMuted }}>
            {search ? 'Nenhum produto encontrado' : tab === 'favoritos' ? 'Nenhum favorito' : 'Nenhum produto'}
          </div>
        ) : (
          filteredSource.map(product => {
            const added = allAdded.has(product.id);
            return (
              <div
                key={product.id}
                className="flex items-center gap-2 px-2 py-2 rounded-xl transition-all"
                style={{
                  background: added ? S.accentBg : S.card,
                  border: `1px solid ${added ? S.accent : S.border}`,
                  opacity: added ? 0.6 : 1,
                }}
              >
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-9 h-9 object-contain rounded-lg shrink-0"
                  style={{ background: 'rgba(255,255,255,0.08)', border: `1px solid ${S.border}` }}
                  onError={e => {
                    (e.target as HTMLImageElement).src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIGZpbGw9IiMxZTI5M2IiLz48dGV4dCB4PSI1MCUiIHk9IjU1JSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iIzM3NDE1MSIgZm9udC1zaXplPSIxOCI+8J+TrTwvdGV4dD48L3N2Zz4=';
                  }}
                />
                <span className="flex-1 text-xs font-bold line-clamp-2" style={{ color: S.text }}>{product.name}</span>
                {('is_favorite' in product) && product.is_favorite && (
                  <Star size={11} style={{ color: S.amber, fill: S.amber, flexShrink: 0 }} />
                )}
                {!added ? (
                  <button
                    onClick={() => handleAdd(product)}
                    className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors"
                    style={{ background: S.accent, color: '#fff' }}
                    title="Adicionar ao encarte"
                  >
                    <Plus size={14} />
                  </button>
                ) : (
                  <span className="text-[10px] font-black shrink-0" style={{ color: S.accentText }}>✓</span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Destaques */}
      <div className="rounded-xl overflow-hidden" style={{ border: `1px solid rgba(245,158,11,0.25)` }}>
        <button
          onClick={() => setShowHighlight(v => !v)}
          className="w-full flex items-center justify-between px-4 py-2.5 transition-colors"
          style={{ background: S.amberBg }}
        >
          <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: S.amberText }}>
            ⭐ Destaques ({config.highlightProducts.length})
          </span>
          {showHighlight
            ? <ChevronUp size={13} style={{ color: S.amberText }} />
            : <ChevronDown size={13} style={{ color: S.amberText }} />}
        </button>
        {showHighlight && (
          <div style={{ borderTop: `1px solid rgba(245,158,11,0.15)` }}>
            {config.highlightProducts.length === 0 ? (
              <p className="px-4 py-3 text-xs font-bold uppercase tracking-widest" style={{ color: S.textMuted }}>
                Adicione produtos e use ↑ para destaque
              </p>
            ) : (
              config.highlightProducts.map(p => (
                <ProductRow
                  key={p.id}
                  product={p}
                  section="highlight"
                  frames={frames}
                  onPriceChange={price => updateHighlightProduct(p.id, { price })}
                  onOriginalPriceChange={originalPrice => updateHighlightProduct(p.id, { originalPrice })}
                  onUnitChange={unit => updateHighlightProduct(p.id, { unit })}
                  onFrameChange={frameId => updateHighlightProduct(p.id, { frameId })}
                  onRemove={() => removeHighlightProduct(p.id)}
                  onMoveDown={() => moveProductToSecondary(p.id)}
                />
              ))
            )}
          </div>
        )}
      </div>

      {/* Grade */}
      <div className="rounded-xl overflow-hidden" style={{ border: `1px solid ${S.border}` }}>
        <button
          onClick={() => setShowSecondary(v => !v)}
          className="w-full flex items-center justify-between px-4 py-2.5 transition-colors"
          style={{ background: S.card }}
        >
          <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: S.textMuted }}>
            Grade de Produtos ({config.secondaryProducts.length})
          </span>
          {showSecondary
            ? <ChevronUp size={13} style={{ color: S.textMuted }} />
            : <ChevronDown size={13} style={{ color: S.textMuted }} />}
        </button>
        {showSecondary && (
          <div style={{ borderTop: `1px solid ${S.border}` }}>
            {config.secondaryProducts.length === 0 ? (
              <p className="px-4 py-3 text-xs font-bold uppercase tracking-widest" style={{ color: S.textMuted }}>
                Adicione produtos acima clicando em +
              </p>
            ) : (
              config.secondaryProducts.map(p => (
                <ProductRow
                  key={p.id}
                  product={p}
                  section="secondary"
                  frames={frames}
                  onPriceChange={price => updateSecondaryProduct(p.id, { price })}
                  onOriginalPriceChange={originalPrice => updateSecondaryProduct(p.id, { originalPrice })}
                  onUnitChange={unit => updateSecondaryProduct(p.id, { unit })}
                  onFrameChange={frameId => updateSecondaryProduct(p.id, { frameId })}
                  onRemove={() => removeSecondaryProduct(p.id)}
                  onMoveUp={() => moveProductToHighlight(p.id)}
                />
              ))
            )}
          </div>
        )}
      </div>

      <p className="text-[9px] text-center font-bold uppercase tracking-widest" style={{ color: S.textMuted }}>
        Total: {config.highlightProducts.length + config.secondaryProducts.length} produto(s)
      </p>
    </div>
  );
};

// ─── ProductRow ────────────────────────────────────────────────────
interface ProductRowProps {
  product: OfferProduct;
  section: 'highlight' | 'secondary';
  frames: Frame[];
  onPriceChange: (v: string) => void;
  onOriginalPriceChange: (v: string) => void;
  onUnitChange: (v: string) => void;
  onFrameChange: (v: string) => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}

const S2 = {
  card:      'rgba(255,255,255,0.04)',
  border:    'rgba(255,255,255,0.08)',
  text:      '#E2E8F0',
  textMuted: '#64748B',
  accent:    '#3B82F6',
  amber:     '#F59E0B',
  input:     'rgba(255,255,255,0.06)',
  danger:    '#EF4444',
};

const ProductRow: React.FC<ProductRowProps> = ({
  product, frames,
  onPriceChange, onOriginalPriceChange, onUnitChange, onFrameChange, onRemove,
  onMoveUp, onMoveDown,
}) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="px-3 py-2" style={{ borderBottom: `1px solid ${S2.border}` }}>
      <div className="flex items-center gap-2">
        <img
          src={product.image_url}
          alt={product.name}
          className="w-8 h-8 object-contain rounded-lg shrink-0"
          style={{ background: 'rgba(255,255,255,0.06)', border: `1px solid ${S2.border}` }}
        />
        <div className="flex-1 min-w-0">
          <p className="text-xs font-bold truncate" style={{ color: S2.text }}>{product.name}</p>
          <div className="flex items-center gap-1 mt-0.5">
            <span className="text-[9px] font-black" style={{ color: S2.textMuted }}>R$</span>
            <input
              type="text"
              placeholder="0,00"
              value={product.price || ''}
              onChange={e => onPriceChange(e.target.value)}
              className="w-20 text-xs font-black outline-none bg-transparent"
              style={{
                color: S2.accent,
                borderBottom: `1px dashed ${S2.border}`,
              }}
            />
            {product.unit && (
              <span className="text-[9px] font-bold" style={{ color: S2.textMuted }}>/{product.unit}</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {onMoveUp && (
            <button
              onClick={onMoveUp}
              title="Mover para destaque"
              className="p-1 rounded transition-colors"
              style={{ color: S2.amber }}
            >
              <ArrowUp size={12} />
            </button>
          )}
          {onMoveDown && (
            <button
              onClick={onMoveDown}
              title="Mover para grade"
              className="p-1 rounded transition-colors"
              style={{ color: S2.textMuted }}
            >
              <ArrowDown size={12} />
            </button>
          )}
          <button
            onClick={() => setExpanded(v => !v)}
            className="p-1 rounded transition-colors"
            style={{ color: S2.textMuted }}
          >
            {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          <button
            onClick={onRemove}
            className="p-1 rounded transition-colors"
            style={{ color: S2.danger }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-2 ml-10 grid grid-cols-2 gap-2">
          <div>
            <label className="text-[9px] font-black uppercase tracking-widest block mb-1" style={{ color: S2.textMuted }}>
              Preço riscado
            </label>
            <input
              type="text"
              placeholder="ex: 12,90"
              value={product.originalPrice || ''}
              onChange={e => onOriginalPriceChange(e.target.value)}
              className="w-full text-xs rounded-lg px-2 py-1.5 outline-none"
              style={{ background: S2.input, border: `1px solid ${S2.border}`, color: S2.text }}
            />
          </div>
          <div>
            <label className="text-[9px] font-black uppercase tracking-widest block mb-1" style={{ color: S2.textMuted }}>
              Unidade
            </label>
            <input
              type="text"
              placeholder="kg, un, pcte"
              value={product.unit || ''}
              onChange={e => onUnitChange(e.target.value)}
              className="w-full text-xs rounded-lg px-2 py-1.5 outline-none"
              style={{ background: S2.input, border: `1px solid ${S2.border}`, color: S2.text }}
            />
          </div>
          {frames.length > 0 && (
            <div className="col-span-2">
              <label className="text-[9px] font-black uppercase tracking-widest block mb-1" style={{ color: S2.textMuted }}>
                Moldura individual
              </label>
              <select
                value={product.frameId || ''}
                onChange={e => onFrameChange(e.target.value)}
                className="w-full text-xs rounded-lg px-2 py-1.5 outline-none"
                style={{ background: S2.input, border: `1px solid ${S2.border}`, color: S2.text }}
              >
                <option value="">Usar moldura padrão</option>
                <option value="none">Sem moldura</option>
                {frames.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductSelector;
