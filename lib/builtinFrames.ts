import { Frame } from '../types';

const svgUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

// ─── Templates de moldura com cor configurável ─────────────────────
export interface FrameTemplate {
  id: string;
  name: string;
  category: 'promo' | 'desconto' | 'oferta' | 'custom';
  build: (color: string) => string;
}

export const FRAME_TEMPLATES: FrameTemplate[] = [
  {
    id: 'builtin-circle',
    name: 'Círculo',
    category: 'promo',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <circle cx="100" cy="100" r="96" fill="${c}"/>
      <circle cx="100" cy="100" r="82" fill="none" stroke="white" stroke-width="3" stroke-dasharray="6 4" opacity="0.7"/>
    </svg>`),
  },
  {
    id: 'builtin-oval',
    name: 'Oval',
    category: 'promo',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 180">
      <ellipse cx="140" cy="90" rx="134" ry="84" fill="${c}"/>
      <ellipse cx="140" cy="90" rx="120" ry="70" fill="none" stroke="white" stroke-width="3" opacity="0.6"/>
    </svg>`),
  },
  {
    id: 'builtin-rect',
    name: 'Retângulo',
    category: 'oferta',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 140">
      <rect x="4" y="4" width="292" height="132" rx="18" fill="${c}"/>
      <rect x="14" y="14" width="272" height="112" rx="10" fill="none" stroke="white" stroke-width="3" opacity="0.5"/>
    </svg>`),
  },
  {
    id: 'builtin-rect-sharp',
    name: 'Placa',
    category: 'oferta',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120">
      <rect x="2" y="2" width="316" height="116" rx="6" fill="${c}"/>
      <rect x="8" y="8" width="304" height="104" rx="4" fill="none" stroke="white" stroke-width="2" opacity="0.5"/>
    </svg>`),
  },
  {
    id: 'builtin-tag',
    name: 'Etiqueta',
    category: 'desconto',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 160">
      <path d="M20,4 L260,4 Q276,4 276,20 L276,120 L140,156 L4,120 L4,20 Q4,4 20,4 Z" fill="${c}"/>
      <path d="M24,14 L256,14 Q266,14 266,24 L266,116 L140,146 L14,116 L14,24 Q14,14 24,14 Z" fill="none" stroke="white" stroke-width="2" opacity="0.5"/>
    </svg>`),
  },
  {
    id: 'builtin-ribbon',
    name: 'Faixa',
    category: 'desconto',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 120">
      <polygon points="0,0 300,0 320,60 300,120 0,120 20,60" fill="${c}"/>
      <polygon points="8,8 292,8 308,60 292,112 8,112 24,60" fill="none" stroke="white" stroke-width="2" opacity="0.45"/>
    </svg>`),
  },
  {
    id: 'builtin-diamond',
    name: 'Diamante',
    category: 'custom',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
      <path d="M110,6 L214,110 L110,214 L6,110 Z" fill="${c}"/>
      <path d="M110,24 L196,110 L110,196 L24,110 Z" fill="none" stroke="white" stroke-width="3" opacity="0.5"/>
    </svg>`),
  },
  {
    id: 'builtin-shield',
    name: 'Escudo',
    category: 'custom',
    build: c => svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220">
      <path d="M100,8 L188,44 L188,110 Q188,172 100,212 Q12,172 12,110 L12,44 Z" fill="${c}"/>
      <path d="M100,22 L176,54 L176,110 Q176,162 100,198 Q24,162 24,110 L24,54 Z" fill="none" stroke="white" stroke-width="3" opacity="0.5"/>
    </svg>`),
  },
];

export function getBuiltinFrames(color: string): Frame[] {
  return FRAME_TEMPLATES.map(t => ({
    id: t.id,
    name: t.name,
    category: t.category,
    image_url: t.build(color),
    is_active: true,
    is_global: true,
    created_at: '',
  }));
}

export const CATEGORY_LABELS: Record<string, string> = {
  promo:    'Promoção',
  desconto: 'Desconto',
  oferta:   'Oferta',
  custom:   'Personalizado',
};
