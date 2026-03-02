import React, { useRef, useImperativeHandle, forwardRef } from 'react';
import { toPng } from 'html-to-image';
import { EncarteConfig, CanvasElement, Frame } from '../../types';
import PriceTag from './PriceTag';
import DraggableCanvas from './DraggableCanvas';
import { getBuiltinFrames } from '../../lib/builtinFrames';

// Converte hex + opacidade (0-100) para rgba
function hexToRgba(hex: string, opacity: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${opacity / 100})`;
}

interface LayoutRendererProps {
  config: EncarteConfig;
  frames?: Frame[];
  editMode?: boolean;
  onUpdateElements?: (elements: CanvasElement[]) => void;
  onUpdateProductName?: (id: string, name: string, list: 'highlight' | 'secondary') => void;
}

// Estimated footer height for spacing calculation
const FOOTER_HEIGHT = 180;

const LayoutRenderer = forwardRef<any, LayoutRendererProps>(({
  config,
  frames = [],
  editMode = false,
  onUpdateElements,
  onUpdateProductName,
}, ref) => {
  const flyerRef = useRef<HTMLDivElement>(null);

  const getDimensions = () => {
    switch (config.format) {
      case 'SQUARE': return { width: 1080, height: 1080, scale: 0.333333, previewWidth: 360, previewHeight: 360 };
      case 'STORY':  return { width: 1080, height: 1920, scale: 0.333333, previewWidth: 360, previewHeight: 640 };
      case 'A4':
      default:       return { width: 1080, height: 1527, scale: 0.333333, previewWidth: 360, previewHeight: 509 };
    }
  };

  const dims = getDimensions();

  useImperativeHandle(ref, () => flyerRef.current);

  const getFrame = (frameId?: string): Frame | undefined => {
    if (!frameId || frameId === 'none') return undefined;
    // Check builtin frames first (with current frameColor), then Supabase frames
    const builtins = getBuiltinFrames(config.frameColor || config.primaryColor || '#E10600');
    return builtins.find(f => f.id === frameId) || frames.find(f => f.id === frameId);
  };

  const formatPrice = (price: string) => {
    if (!price) return '0,00';
    return price.replace('.', ',');
  };

  const resolveFrameImage = (product: { frameId?: string }): string | undefined => {
    const fid = (product.frameId === 'none' ? undefined : product.frameId) || config.defaultFrameId || undefined;
    return fid ? getFrame(fid)?.image_url : undefined;
  };

  // ── Auto-compute grid top position ──────────────────────────────
  const computeGridTop = (): number => {
    if (config.layoutType === 'split_column') return 12;
    if (config.showTopBar !== false) {
      return (config.topBarHeight || 300) + 24;
    }
    return 24;
  };

  const computeGridBottom = (): number => {
    if (config.showFooter !== false) return FOOTER_HEIGHT + 16;
    return 24;
  };

  // ── Render featured product (split layout) ───────────────────────
  const renderFeaturedProduct = (product: typeof config.highlightProducts[0]) => {
    const frameImg = resolveFrameImage(product);
    return (
      <div
        key={product.id}
        style={{ display: 'flex', alignItems: 'center', gap: 16, background: 'rgba(255,255,255,0.18)', borderRadius: 20, padding: 14 }}
      >
        <img
          src={product.image_url}
          alt={product.name}
          style={{ width: 110, height: 110, objectFit: 'contain', borderRadius: 16, background: 'rgba(255,255,255,0.28)', flexShrink: 0 }}
          onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
          <span style={{ fontFamily: config.fontFamily || 'Inter', fontSize: 38, fontWeight: 900, color: '#FFFFFF', lineHeight: 1.1 }}>
            {product.name}
          </span>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            {frameImg && (
              <img src={frameImg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
            )}
            <div style={{ position: 'relative', zIndex: 10 }}>
              {product.originalPrice && (
                <span style={{ fontSize: 28, fontWeight: 700, color: 'rgba(255,255,255,0.6)', textDecoration: 'line-through', display: 'block' }}>
                  R$ {formatPrice(product.originalPrice)}
                </span>
              )}
              <PriceTag
                price={formatPrice(product.price || '0,00')}
                variant="market"
                backgroundColor="transparent"
                fontColor={config.fontColorPrice ?? '#FFFFFF'}
                unit={product.unit}
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSecondaryProduct = (product: typeof config.secondaryProducts[0]) => {
    const frameImg = resolveFrameImage(product);
    return (
      <div
        key={product.id}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: 'rgba(255,255,255,0.12)', borderRadius: 20, padding: 10, gap: 8 }}
      >
        <img
          src={product.image_url}
          alt={product.name}
          style={{ width: 140, height: 120, objectFit: 'contain', borderRadius: 14, background: 'rgba(255,255,255,0.2)' }}
          onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }}
        />
        <span style={{ fontFamily: config.fontFamily || 'Inter', fontSize: 28, fontWeight: 900, color: '#FFFFFF', textAlign: 'center', lineHeight: 1.1 }}>
          {product.name}
        </span>
        <div style={{ position: 'relative', display: 'inline-block' }}>
          {frameImg && (
            <img src={frameImg} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
          )}
          <div style={{ position: 'relative', zIndex: 10 }}>
            {product.originalPrice && (
              <span style={{ fontSize: 24, fontWeight: 700, color: 'rgba(255,255,255,0.6)', textDecoration: 'line-through', display: 'block', textAlign: 'center' }}>
                R$ {formatPrice(product.originalPrice)}
              </span>
            )}
            <PriceTag
              price={formatPrice(product.price || '0,00')}
              variant="market"
              backgroundColor="transparent"
              fontColor={config.fontColorPrice ?? '#FFFFFF'}
              unit={product.unit}
            />
          </div>
        </div>
      </div>
    );
  };

  const renderSplitColumnLayout = () => {
    const colWidth = config.featuredColumnWidth ?? 340;
    const featuredBg = config.featuredColumnBgColor ?? '#F59E0B';
    const top = computeGridTop();
    const bottom = computeGridBottom();

    return (
      <div
        style={{
          position: 'absolute',
          top,
          left: 12,
          right: 12,
          bottom,
          display: 'flex',
          flexDirection: 'row',
          gap: 12,
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: colWidth,
            flexShrink: 0,
            background: featuredBg,
            borderRadius: 24,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            overflow: 'hidden',
          }}
        >
          {config.highlightProducts.slice(0, 3).map(renderFeaturedProduct)}
        </div>
        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 12,
            padding: 8,
            alignContent: 'start',
            overflow: 'hidden',
          }}
        >
          {config.secondaryProducts.slice(0, 6).map(renderSecondaryProduct)}
        </div>
      </div>
    );
  };

  const renderProducts = () => {
    if (config.layoutType === 'split_column') {
      return renderSplitColumnLayout();
    }

    const gridTop = computeGridTop();
    const gridBottom = computeGridBottom();

    const gridStyle: React.CSSProperties = {
      display: 'grid',
      gridTemplateColumns: `repeat(${config.gridColumns || 3}, 1fr)`,
      gap: `${config.gridGap || 24}px`,
      padding: '0 32px',
      position: 'absolute',
      top: gridTop,
      left: 0,
      right: 0,
      bottom: gridBottom,
      zIndex: 10,
      alignContent: 'start',
      overflow: 'hidden',
    };

    const allProducts = [...config.highlightProducts, ...config.secondaryProducts];

    const borderWidth = config.productBorderWidth ?? 4;
    const borderRadius = config.productBorderRadius ?? 24;
    const cardBg = hexToRgba(config.productCardBg ?? '#FFFFFF', config.productCardOpacity ?? 100);

    // Mapeamento correto: estilos do config → variantes do PriceTag
    const VARIANT_MAP: Record<string, "rounded" | "rectangular" | "retail" | "badge" | "market" | "tag"> = {
      market:  'rounded',     // Mercadão → círculo
      classic: 'rectangular', // Clássico → retângulo
      modern:  'retail',      // Moderno  → retail com borda
      badge:   'badge',       // Selo     → badge/escudo
      minimal: 'market',      // Minimal  → texto simples
    };
    const priceVariant = VARIANT_MAP[config.priceStyle] ?? 'rounded';

    return (
      <div style={gridStyle}>
        {allProducts.map(product => {
          const frameId = product.frameId === 'none'
            ? undefined
            : (product.frameId || config.defaultFrameId || undefined);
          const frame = getFrame(frameId);

          return (
            <div
              key={product.id}
              style={{
                background: cardBg,
                borderRadius: `${borderRadius}px`,
                padding: '14px 14px 16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
                border: borderWidth > 0 ? `${borderWidth}px solid ${config.productBorderColor || '#E10600'}` : 'none',
                // sem overflow:hidden para não cortar sombra/borda do price tag
              }}
            >
              {/* Imagem em destaque */}
              <img
                src={product.image_url}
                alt={product.name}
                style={{
                  width: '100%',
                  height: 230,
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.28))',
                  marginBottom: 10,
                }}
                onError={e => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
                {/* Preço */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', marginBottom: 8 }}>
                  {frame ? (
                    /* Com moldura de fundo */
                    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minWidth: 220, minHeight: 120, padding: '8px 16px' }}>
                      <img src={frame.image_url} alt={frame.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
                      <div style={{ position: 'relative', zIndex: 10, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        {product.originalPrice && (
                          <span style={{ textDecoration: 'line-through', color: 'rgba(255,255,255,0.7)', fontSize: 26, fontWeight: 700 }}>
                            R$ {formatPrice(product.originalPrice)}
                          </span>
                        )}
                        <PriceTag
                          price={formatPrice(product.price || '0,00')}
                          variant="market"
                          backgroundColor="transparent"
                          fontColor={config.fontColorPrice ?? '#FFFFFF'}
                          unit={product.unit}
                          size={52}
                        />
                      </div>
                    </div>
                  ) : (
                    /* Sem moldura — usa o estilo configurado */
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      {product.originalPrice && (
                        <span style={{ textDecoration: 'line-through', color: '#9CA3AF', fontSize: 26, fontWeight: 700, marginBottom: 4 }}>
                          R$ {formatPrice(product.originalPrice)}
                        </span>
                      )}
                      <PriceTag
                        price={formatPrice(product.price || '0,00')}
                        variant={priceVariant}
                        backgroundColor={config.priceColor}
                        fontColor={config.fontColorPrice ?? (priceVariant === 'market' ? config.priceColor || '#E10600' : '#FFFFFF')}
                        unit={product.unit}
                        size={44}
                      />
                    </div>
                  )}
                </div>

                {/* Product name — editable in edit mode */}
                {editMode && onUpdateProductName ? (
                  <input
                    type="text"
                    value={product.name}
                    onChange={e => {
                      const list = config.highlightProducts.some(p => p.id === product.id) ? 'highlight' : 'secondary';
                      onUpdateProductName(product.id, e.target.value, list);
                    }}
                    onClick={e => e.stopPropagation()}
                    style={{
                      fontFamily: config.fontFamily || 'Inter',
                      fontSize: 26,
                      fontWeight: 900,
                      color: '#111827',
                      textAlign: 'center',
                      textTransform: 'uppercase',
                      width: '100%',
                      background: 'rgba(59,130,246,0.06)',
                      border: '1px dashed rgba(59,130,246,0.4)',
                      borderRadius: 8,
                      outline: 'none',
                      padding: '2px 4px',
                      lineHeight: 1.2,
                    }}
                  />
                ) : (
                  <h3 style={{
                    fontFamily: config.fontFamily || 'Inter',
                    fontSize: 26,
                    fontWeight: 900,
                    color: '#111827',
                    textAlign: 'center',
                    textTransform: 'uppercase',
                    width: '100%',
                    lineHeight: 1.2,
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}>
                    {product.name}
                  </h3>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderHeader = () => {
    // Logo shows only if explicitly enabled
    const showLogoInHeader = config.showLogo === true && config.logoUrl && !config.canvasElements.some(el => el.type === 'logo');

    switch (config.headerStyle) {
      case 'hortifruti':
        return (
          <div className="absolute top-20 left-20 z-20">
            <div
              className="px-12 py-4 rounded-2xl text-6xl font-black mb-6 inline-block shadow-2xl border-4 border-white/30"
              style={{ backgroundColor: config.accentColor, color: config.primaryColor }}
            >
              {config.headerSubtitle || 'Terça e Quarta'}
            </div>
            <h1 className="text-[240px] font-black leading-[0.75] text-white uppercase drop-shadow-[0_10px_10px_rgba(0,0,0,0.3)]">
              {config.headerTitle?.split(' ')[0] || 'HORTI'}<br />
              <span style={{ color: config.accentColor }}>{config.headerTitle?.split(' ')[1] || 'FRUTI'}</span>
            </h1>
          </div>
        );
      case 'super_ofertas':
        return (
          <div className="absolute top-0 inset-x-0 h-[420px] flex flex-col items-center justify-center pt-8 z-20">
            <div className="relative flex flex-col items-center">
              <h1
                className="text-[160px] font-black uppercase leading-[0.8] italic tracking-tighter"
                style={{ color: config.headerTitleColor, filter: `drop-shadow(0 12px 0 ${config.accentColor})` }}
              >
                {config.headerTitle?.split(' ')[0] || 'SUPER'}
              </h1>
              <h1
                className="text-[180px] font-black uppercase leading-[0.8] italic tracking-tighter -mt-4"
                style={{ color: '#FFFFFF', filter: `drop-shadow(0 12px 0 ${config.accentColor})` }}
              >
                {config.headerTitle?.split(' ')[1] || 'OFERTAS'}
              </h1>
              <div
                className="mt-4 px-10 py-3 rounded-full text-4xl font-black uppercase shadow-2xl rotate-[-2deg] border-4"
                style={{ backgroundColor: '#FFFFFF', color: config.headerSubtitleColor, borderColor: config.headerSubtitleColor }}
              >
                {config.headerSubtitle}
              </div>
            </div>
          </div>
        );
      case 'minimal':
        return (
          <div className="absolute top-16 inset-x-0 px-20 flex justify-between items-center z-20">
            <h1 className="text-8xl font-black tracking-tight leading-none" style={{ color: config.headerTitleColor }}>
              {config.headerTitle}
            </h1>
            {showLogoInHeader && (
              <img src={config.logoUrl} alt="Logo" className="h-48 object-contain" />
            )}
          </div>
        );
      case 'classic':
      default:
        return (
          <div className="absolute top-24 inset-x-0 px-20 flex justify-between items-center z-20">
            <div className="flex flex-col">
              <h1
                className="text-9xl font-black italic tracking-tighter leading-none"
                style={{ color: config.headerTitleColor }}
              >
                {config.headerTitle}
              </h1>
              <p
                className="text-4xl font-bold uppercase tracking-[0.2em] mt-2"
                style={{ color: config.headerSubtitleColor }}
              >
                {config.headerSubtitle}
              </p>
            </div>
            {showLogoInHeader && (
              <img src={config.logoUrl} alt="Logo" className="h-64 object-contain drop-shadow-2xl" />
            )}
          </div>
        );
    }
  };

  const renderTextElement = (el: CanvasElement) => (
    <span
      style={{
        fontFamily: el.fontFamily || 'Inter',
        fontSize: el.fontSize || 80,
        color: el.color || '#FFFFFF',
        fontWeight: el.bold ? 'bold' : 'normal',
        fontStyle: el.italic ? 'italic' : 'normal',
        lineHeight: 1.1,
        display: 'block',
        wordBreak: 'break-word',
      }}
    >
      {el.text}
    </span>
  );

  return (
    <div className="flex flex-col items-center gap-8">
      <div
        className="relative shadow-2xl rounded-lg overflow-hidden bg-white"
        style={{ width: `${dims.previewWidth}px`, height: `${dims.previewHeight}px` }}
      >
        <div
          ref={flyerRef}
          className="absolute top-0 left-0 origin-top-left"
          style={{
            width: `${dims.width}px`,
            height: `${dims.height}px`,
            transform: `scale(${dims.scale})`,
            backgroundColor: config.backgroundColor || '#fff',
          }}
        >
          {/* Watermark */}
          {config.watermarkUrl && (
            <div
              className="absolute inset-0 z-[1] pointer-events-none"
              style={{
                backgroundImage: `url(${config.watermarkUrl})`,
                opacity: (config.watermarkOpacity ?? 20) / 100,
                backgroundSize: '400px',
                backgroundRepeat: 'repeat',
              }}
            />
          )}

          {/* Background Template */}
          <div
            className="absolute inset-0 z-0 bg-cover bg-center"
            style={{
              backgroundImage: config.backgroundTemplateId ? `url(${config.backgroundTemplateId})` : 'none',
              filter: `blur(${config.backgroundBlur || 0}px)`,
              opacity: (config.backgroundOpacity ?? 100) / 100,
            }}
          />

          {/* Overlay de cor */}
          {(config.overlayOpacity ?? 0) > 0 && (
            <div
              className="absolute inset-0 z-[2] pointer-events-none"
              style={{
                backgroundColor: config.overlayColor || '#000000',
                opacity: (config.overlayOpacity ?? 0) / 100,
              }}
            />
          )}

          {/* Top bar */}
          {config.layoutType !== 'split_column' && config.showTopBar !== false && (
            <div
              className="absolute top-0 inset-x-0 z-[5] shadow-md"
              style={{
                backgroundColor: config.topBarColor || config.primaryColor,
                height: `${config.topBarHeight || 300}px`,
              }}
            />
          )}

          {/* DraggableCanvas — elementos customizados */}
          <DraggableCanvas
            config={config}
            scale={dims.scale}
            renderTextElement={renderTextElement}
            onUpdateElement={(id, update) => {
              const elements = config.canvasElements.map(el => el.id === id ? { ...el, ...update } : el);
              onUpdateElements?.(elements);
            }}
            onRemoveElement={(id) => {
              const elements = config.canvasElements.filter(el => el.id !== id);
              onUpdateElements?.(elements);
            }}
            isEditing={editMode}
          />

          {/* Header */}
          {config.layoutType !== 'split_column' && config.showTopBar !== false && renderHeader()}

          {/* Grade de produtos */}
          {renderProducts()}

          {/* Footer */}
          {config.showFooter !== false && (
            <footer className="absolute bottom-0 w-full z-20 overflow-hidden">
              {config.headerStyle === 'super_ofertas' ? (
                <div className="flex flex-col">
                  <div
                    className="py-4 px-12 flex justify-between items-center border-t-8"
                    style={{ backgroundColor: config.accentColor, borderColor: config.headerTitleColor }}
                  >
                    <div className="flex flex-col">
                      <span className="text-white text-4xl font-black italic leading-none">{config.footer.footerTitle || 'PARCELE SUAS'}</span>
                      <span className="text-3xl font-black leading-none" style={{ color: config.headerTitleColor }}>{config.footer.footerSubtitle || 'COMPRAS EM 2X SEM JUROS'}</span>
                    </div>
                    <div className="text-white text-right">
                      <p className="text-xl font-bold">Ofertas válidas: {config.footer.validityText || 'enquanto durar'}</p>
                    </div>
                  </div>
                  <div
                    className="py-2 px-12 text-center font-bold text-lg"
                    style={{ backgroundColor: config.headerTitleColor, color: config.accentColor }}
                  >
                    {[config.footer.address, config.footer.city, config.footer.phone].filter(Boolean).join(' · ')}
                  </div>
                </div>
              ) : (
                <div
                  className="p-12 flex flex-col items-center gap-4"
                  style={{ backgroundColor: config.footer.backgroundColor || config.primaryColor }}
                >
                  {config.deliveryText && (
                    <div className="flex items-center gap-4 text-white text-5xl font-black mb-4">
                      <i className="fa-solid fa-motorcycle" style={{ color: config.headerTitleColor }}></i>
                      {config.deliveryText}
                    </div>
                  )}
                  <div className="flex gap-12 text-3xl font-bold flex-wrap justify-center" style={{ color: config.footer.textColor || '#FFFFFF' }}>
                    {config.footer.phone && (
                      <div className="flex items-center gap-3">
                        <i className="fa-solid fa-phone"></i>
                        {config.footer.phone}
                      </div>
                    )}
                    {config.footer.city && (
                      <div className="flex items-center gap-3">
                        <i className="fa-solid fa-location-dot"></i>
                        {config.footer.city}
                      </div>
                    )}
                  </div>
                  {config.footer.address && (
                    <p className="text-xl" style={{ color: `${config.footer.textColor || '#FFFFFF'}CC` }}>
                      {config.footer.address}
                    </p>
                  )}
                  {config.footer.validityText && (
                    <p
                      className="text-lg font-black uppercase tracking-widest mt-4 bg-black/20 px-6 py-2 rounded-full"
                      style={{ color: config.footer.textColor || '#FFFFFF' }}
                    >
                      {config.footer.validityText}
                    </p>
                  )}
                </div>
              )}
            </footer>
          )}
        </div>
      </div>
    </div>
  );
});

LayoutRenderer.displayName = 'LayoutRenderer';

export default LayoutRenderer;
