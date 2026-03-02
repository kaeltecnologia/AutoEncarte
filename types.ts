
export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Segment {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface GlobalProduct {
  id: string;
  segment_id: string;
  name: string;
  image_url: string;
  created_at: string;
}

export interface UserProduct {
  id: string;
  user_id: string;
  name: string;
  image_url: string;
  origin: 'user' | 'global';
  global_product_id?: string;
  is_favorite?: boolean;
  created_at: string;
}

export interface Product extends UserProduct {}

export interface SlotConfig {
  slot: number;
  image: { x: number; y: number; w: number; h: number };
  name: { x: number; y: number; max_width: number };
  price: { x: number; y: number };
}

export interface TemplateLayout {
  canvas: { width: number; height: number };
  slots: SlotConfig[];
}

export interface Template {
  id: string;
  user_id?: string;
  name: string;
  background_image_url: string;
  layout_json: TemplateLayout;
  created_at?: string;
}

export interface BackgroundTemplate {
  id: string;
  user_id?: string;
  name: string;
  image_url: string;
  is_active: boolean;
  created_at: string;
}

export interface UserLogo {
  id: string;
  user_id: string;
  image_url: string;
  url?: string;
  created_at: string;
}

// Moldura de preço — imagem PNG/SVG com fundo transparente aplicada atrás do valor
export interface Frame {
  id: string;
  name: string;
  image_url: string;
  category: 'promo' | 'desconto' | 'oferta' | 'custom';
  is_global: boolean;
  user_id?: string;
  is_active: boolean;
  created_at: string;
}

// Texto pré-definido da biblioteca
export interface PredefinedText {
  id: string;
  text: string;
  category: 'header' | 'promo' | 'footer' | 'custom';
  is_global: boolean;
  user_id?: string;
  is_active: boolean;
}

export interface OfferProduct extends UserProduct {
  price: string;
  originalPrice?: string; // preço riscado
  frameId?: string;       // moldura individual para este produto
  unit?: string;          // ex: "kg", "un", "pacote"
}

export type EncarteFormat = 'A4' | 'SQUARE' | 'STORY';

export interface CanvasElement {
  id: string;
  type: 'brasao' | 'sticker' | 'logo' | 'figure' | 'text';
  subtype?: 'left_badge' | 'right_badge' | 'decoration'; // identifica posição/papel do elemento
  url?: string;
  text?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  color?: string;
  fontSize?: number;
  fontFamily?: string;
  bold?: boolean;
  italic?: boolean;
  zIndex: number;
}

export type HeaderStyle = 'classic' | 'hortifruti' | 'super_ofertas' | 'minimal' | 'custom';
export type HighlightStyle = 'grid' | 'banner' | 'featured' | 'none';

export interface EncarteConfig {
  backgroundTemplateId: string;
  backgroundColor: string;
  watermarkUrl?: string;
  watermarkOpacity?: number;
  format: EncarteFormat;
  primaryColor: string;
  logoUrl: string;
  fontFamily: string;
  fontColor: string;

  // Modular Header
  headerStyle: HeaderStyle;
  showTopBar?: boolean;      // true por padrão; false = sem barra colorida
  topBarColor?: string;
  topBarHeight?: number;
  headerTitle?: string;
  headerSubtitle?: string;
  headerTitleColor?: string;
  headerSubtitleColor?: string;
  accentColor?: string;

  // Modular Highlights
  highlightStyle: HighlightStyle;
  highlightProducts: OfferProduct[];

  // Dynamic Product Grid
  gridColumns: number;
  gridGap: number;
  gridYOffset: number;
  secondaryProducts: OfferProduct[];
  productBorderColor?: string;
  productBackgroundColor?: string;

  // Molduras de preço
  defaultFrameId?: string; // moldura padrão aplicada a todos os produtos

  // Custom Elements (canvas)
  canvasElements: CanvasElement[];

  // Layout type
  layoutType?: 'classic' | 'split_column';
  featuredColumnBgColor?: string;  // cor do card de destaque no split_column
  featuredColumnWidth?: number;    // largura em px da coluna de destaque

  // Overlay de cor sobre o fundo (efeito marca d'água)
  overlayColor?: string;    // cor sobreposta ao fundo
  overlayOpacity?: number;  // 0-100

  // Global Styles
  priceStyle: 'classic' | 'modern' | 'badge' | 'minimal' | 'market';
  priceColor: string;
  fontColorPrice?: string;

  promoLabel?: string;
  backgroundBlur?: number;
  backgroundOpacity?: number;
  deliveryText?: string;
  legalText?: string;

  showFooter?: boolean;     // true por padrão; false = sem rodapé
  footerHeight?: number;    // altura em px (padrão automático)

  // Logo na barra de cabeçalho
  showLogo?: boolean;       // false por padrão — logo é opcional

  // Card de produto
  productBorderWidth?: number;   // 0-12px, padrão 4
  productBorderRadius?: number;  // 0-60px, padrão 24
  productCardBg?: string;        // cor de fundo do card
  productCardOpacity?: number;   // 0-100, padrão 100

  // Moldura de preço
  frameColor?: string;           // cor das molduras built-in (padrão = primaryColor)

  footer: {
    phone: string;
    address: string;
    city: string;
    validityText: string;
    footerTitle?: string;
    footerSubtitle?: string;
    backgroundColor?: string;
    textColor?: string;
  };
}

export interface Asset {
  id: string;
  name: string;
  url: string;
  type: 'brasao' | 'sticker' | 'watermark' | 'price_icon';
  category?: string;
  user_id?: string | null;
  is_active: boolean;
  created_at: string;
}

export type UserRole = 'USER' | 'SUPERADMIN';
export type UserStatus = 'ATIVO' | 'PAUSADO' | 'CANCELADO';
export type PlanId = 'start' | 'pro' | 'max';

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  description?: string;
  // Formatos permitidos
  format_square: boolean; // Feed/SQUARE
  format_story: boolean;  // Story/STORY
  // Encartes
  encarte_limit: number;  // -1 = ilimitado
  // WhatsApp
  wa_lists: number;       // -1 = ilimitado
  scheduling: boolean;
  bulk_dispatch: boolean;
  // Outros recursos
  store: boolean;
  segmentation: boolean;
  custom_branding: boolean;
  multi_unit: boolean;
  reports: boolean;
  auto_dispatch: boolean;
  priority_support: boolean;
}

export interface UserProfile {
  id: string;
  nome: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  mensalidade_valor: number;
  plan_id?: PlanId;
  segment_id?: string;
  logo_url?: string;
  phone?: string;
  address?: string;
  city?: string;
  is_demo?: boolean;
  demo_expires_at?: string;
  created_at: string;
}

export type InboxTipo = 'demo_request' | 'suporte';
export type InboxStatus = 'pendente' | 'aprovado' | 'rejeitado';

export interface InboxMessage {
  id: string;
  tipo: InboxTipo;
  nome: string;
  email: string;
  telefone?: string;
  segment_id?: string;
  mensagem?: string;
  user_id?: string;
  status: InboxStatus;
  created_at: string;
}

export interface Referral {
  id: string;
  referrer_id: string;
  referrer_nome?: string;
  indicado_nome: string;
  indicado_phone: string;
  created_at: string;
}

export interface Aviso {
  id: string;
  titulo: string;
  mensagem: string;
  tipo_exibicao: 'ALWAYS' | 'ONCE_A_DAY' | 'ONCE';
  dias_duracao: number;
  ativo: boolean;
  created_at: string;
}

export interface AvisoVisualizacao {
  id: string;
  aviso_id: string;
  user_id: string;
  visualizado_em: string;
}

export interface Encarte {
  id: string;
  user_id: string;
  template_id?: string;
  total_produtos: number;
  metadata_json: EncarteConfig;
  created_at: string;
}
