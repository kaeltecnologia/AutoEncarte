import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { toPng } from 'html-to-image';
import {
  EncarteConfig,
  BackgroundTemplate,
  UserLogo,
  Encarte,
  UserProfile,
  CanvasElement,
  UserProduct,
  OfferProduct,
  Frame,
  PredefinedText,
} from '../types';
import { generatorService } from '../services/generatorService';
import { profileService } from '../services/profileService';
import { productService } from '../services/productService';
import { supabase } from '../lib/supabase';

const INITIAL_CONFIG: EncarteConfig = {
  backgroundTemplateId: '',
  backgroundColor: '#FFFFFF',
  watermarkUrl: '',
  watermarkOpacity: 20,
  format: 'A4',
  primaryColor: '#E10600',
  accentColor: '#FFD400',
  priceColor: '#FFD400',
  fontColorPrice: '#FFFFFF',
  logoUrl: '',
  fontFamily: 'Inter',
  fontColor: '#141414',
  headerStyle: 'classic',
  headerTitle: '',
  headerSubtitle: '',
  headerTitleColor: '#FFFFFF',
  headerSubtitleColor: '#FFFFFF',
  showTopBar: false,       // abre sem barra colorida
  showLogo: false,         // logo opcional — não aparece por padrão
  topBarColor: '#E10600',
  topBarHeight: 300,
  highlightStyle: 'none',
  highlightProducts: [],
  gridColumns: 3,
  gridGap: 24,
  gridYOffset: 80,
  secondaryProducts: [],
  productBorderColor: '#E10600',
  productBorderWidth: 4,
  productBorderRadius: 24,
  productCardBg: '#FFFFFF',
  productCardOpacity: 100,
  frameColor: '#E10600',
  defaultFrameId: '',
  canvasElements: [],
  priceStyle: 'market',
  layoutType: 'classic',
  featuredColumnBgColor: '#F59E0B',
  featuredColumnWidth: 340,
  overlayColor: '#000000',
  overlayOpacity: 0,
  promoLabel: 'OFERTA',
  showFooter: false,       // abre sem rodapé
  footer: {
    address: '',
    city: '',
    phone: '',
    backgroundColor: '#E10600',
    textColor: '#FFFFFF',
    footerTitle: '',
    footerSubtitle: '',
    validityText: '',
  },
};

interface LoadingState {
  products: boolean;
  templates: boolean;
  frames: boolean;
  texts: boolean;
}

interface GeneratorContextValue {
  // Config
  config: EncarteConfig;
  updateConfig: (partial: Partial<EncarteConfig>) => void;

  // Data
  userProducts: UserProduct[];
  templates: BackgroundTemplate[];
  logos: UserLogo[];
  frames: Frame[];
  predefinedTexts: PredefinedText[];
  encartes: Encarte[];
  profile: UserProfile | null;
  userId: string | null;
  loading: LoadingState;

  // Product actions
  addHighlightProduct: (product: UserProduct) => void;
  addSecondaryProduct: (product: UserProduct) => void;
  removeHighlightProduct: (id: string) => void;
  removeSecondaryProduct: (id: string) => void;
  updateHighlightProduct: (id: string, updates: Partial<OfferProduct>) => void;
  updateSecondaryProduct: (id: string, updates: Partial<OfferProduct>) => void;
  moveProductToHighlight: (id: string) => void;
  moveProductToSecondary: (id: string) => void;

  // Canvas element actions
  addCanvasElement: (el: CanvasElement) => void;
  updateCanvasElement: (id: string, updates: Partial<CanvasElement>) => void;
  removeCanvasElement: (id: string) => void;

  // UI state
  editMode: boolean;
  setEditMode: (v: boolean) => void;
  selectedElementId: string | null;
  setSelectedElementId: (id: string | null) => void;
  flyerRef: React.RefObject<HTMLDivElement | null>;

  // Persistence
  saveEncarte: () => Promise<void>;
  exportPng: () => Promise<void>;
  loadEncarte: (encarte: Encarte) => void;
  isSaving: boolean;
  isExporting: boolean;

  // Reload
  reloadProducts: () => Promise<void>;
  reloadTemplates: () => Promise<void>;
  reloadFrames: () => Promise<void>;
}

const GeneratorContext = createContext<GeneratorContextValue | null>(null);

export const useGenerator = () => {
  const ctx = useContext(GeneratorContext);
  if (!ctx) throw new Error('useGenerator must be used inside GeneratorProvider');
  return ctx;
};

export const GeneratorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<EncarteConfig>(INITIAL_CONFIG);
  const [userProducts, setUserProducts] = useState<UserProduct[]>([]);
  const [templates, setTemplates] = useState<BackgroundTemplate[]>([]);
  const [logos, setLogos] = useState<UserLogo[]>([]);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [predefinedTexts, setPredefinedTexts] = useState<PredefinedText[]>([]);
  const [encartes, setEncartes] = useState<Encarte[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState<LoadingState>({ products: false, templates: false, frames: false, texts: false });
  const [editMode, setEditMode] = useState(true); // ativo por padrão para drag/resize imediato
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const flyerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setUserId(user.id);
        loadAll(user.id);
      }
    });
  }, []);

  const loadAll = async (uid: string) => {
    setLoading({ products: true, templates: true, frames: true, texts: true });
    try {
      const [t, prods, f, texts, e, p, logoData] = await Promise.all([
        generatorService.listBackgroundTemplates().catch(() => [] as BackgroundTemplate[]),
        productService.listUserProducts(uid, 0).catch(() => ({ data: [] as UserProduct[], total: 0 })),
        generatorService.listFrames().catch(() => [] as Frame[]),
        generatorService.listPredefinedTexts().catch(() => [] as PredefinedText[]),
        generatorService.listEncartes(uid).catch(() => [] as Encarte[]),
        profileService.getMyProfile().catch(() => null),
        generatorService.listUserLogos(uid).catch(() => [] as UserLogo[]),
      ]);

      setTemplates(t);
      setUserProducts(prods.data);
      setFrames(f);
      setPredefinedTexts(texts);
      setEncartes(e);
      setProfile(p);
      setLogos(logoData);

      if (p) {
        setConfig(prev => ({
          ...prev,
          logoUrl: p.logo_url || (logoData.length > 0 ? logoData[0].image_url || logoData[0].url || '' : ''),
          footer: {
            ...prev.footer,
            phone: p.phone || '',
            address: p.address || '',
            city: p.city || '',
          },
        }));
      }
    } catch (err) {
      console.error('Error loading generator data:', err);
    } finally {
      setLoading({ products: false, templates: false, frames: false, texts: false });
    }
  };

  const reloadProducts = useCallback(async () => {
    if (!userId) return;
    setLoading(prev => ({ ...prev, products: true }));
    try {
      const result = await productService.listUserProducts(userId, 0);
      setUserProducts(result.data);
    } finally {
      setLoading(prev => ({ ...prev, products: false }));
    }
  }, [userId]);

  const reloadTemplates = useCallback(async () => {
    setLoading(prev => ({ ...prev, templates: true }));
    try {
      const t = await generatorService.listBackgroundTemplates();
      setTemplates(t);
    } finally {
      setLoading(prev => ({ ...prev, templates: false }));
    }
  }, []);

  const reloadFrames = useCallback(async () => {
    setLoading(prev => ({ ...prev, frames: true }));
    try {
      const f = await generatorService.listFrames();
      setFrames(f);
    } finally {
      setLoading(prev => ({ ...prev, frames: false }));
    }
  }, []);

  const updateConfig = useCallback((partial: Partial<EncarteConfig>) => {
    setConfig(prev => ({ ...prev, ...partial }));
  }, []);

  // Product actions
  const addHighlightProduct = useCallback((product: UserProduct) => {
    setConfig(prev => {
      const already = prev.highlightProducts.some(p => p.id === product.id) ||
                      prev.secondaryProducts.some(p => p.id === product.id);
      if (already) return prev;
      const offer: OfferProduct = { ...product, price: '' };
      return { ...prev, highlightProducts: [...prev.highlightProducts, offer] };
    });
  }, []);

  const addSecondaryProduct = useCallback((product: UserProduct) => {
    setConfig(prev => {
      const already = prev.highlightProducts.some(p => p.id === product.id) ||
                      prev.secondaryProducts.some(p => p.id === product.id);
      if (already) return prev;
      const offer: OfferProduct = { ...product, price: '' };
      return { ...prev, secondaryProducts: [...prev.secondaryProducts, offer] };
    });
  }, []);

  const removeHighlightProduct = useCallback((id: string) => {
    setConfig(prev => ({ ...prev, highlightProducts: prev.highlightProducts.filter(p => p.id !== id) }));
  }, []);

  const removeSecondaryProduct = useCallback((id: string) => {
    setConfig(prev => ({ ...prev, secondaryProducts: prev.secondaryProducts.filter(p => p.id !== id) }));
  }, []);

  const updateHighlightProduct = useCallback((id: string, updates: Partial<OfferProduct>) => {
    setConfig(prev => ({
      ...prev,
      highlightProducts: prev.highlightProducts.map(p => p.id === id ? { ...p, ...updates } : p),
    }));
  }, []);

  const updateSecondaryProduct = useCallback((id: string, updates: Partial<OfferProduct>) => {
    setConfig(prev => ({
      ...prev,
      secondaryProducts: prev.secondaryProducts.map(p => p.id === id ? { ...p, ...updates } : p),
    }));
  }, []);

  const moveProductToHighlight = useCallback((id: string) => {
    setConfig(prev => {
      const product = prev.secondaryProducts.find(p => p.id === id);
      if (!product) return prev;
      return {
        ...prev,
        secondaryProducts: prev.secondaryProducts.filter(p => p.id !== id),
        highlightProducts: [...prev.highlightProducts, product],
      };
    });
  }, []);

  const moveProductToSecondary = useCallback((id: string) => {
    setConfig(prev => {
      const product = prev.highlightProducts.find(p => p.id === id);
      if (!product) return prev;
      return {
        ...prev,
        highlightProducts: prev.highlightProducts.filter(p => p.id !== id),
        secondaryProducts: [...prev.secondaryProducts, product],
      };
    });
  }, []);

  // Canvas element actions
  const addCanvasElement = useCallback((el: CanvasElement) => {
    setConfig(prev => ({ ...prev, canvasElements: [...prev.canvasElements, el] }));
  }, []);

  const updateCanvasElement = useCallback((id: string, updates: Partial<CanvasElement>) => {
    setConfig(prev => ({
      ...prev,
      canvasElements: prev.canvasElements.map(el => el.id === id ? { ...el, ...updates } : el),
    }));
  }, []);

  const removeCanvasElement = useCallback((id: string) => {
    setConfig(prev => ({ ...prev, canvasElements: prev.canvasElements.filter(el => el.id !== id) }));
    setSelectedElementId(null);
  }, []);

  // Persistence
  const saveEncarte = useCallback(async () => {
    if (!userId) return;
    setIsSaving(true);
    try {
      const newEncarte = await generatorService.saveEncarte(userId, config);
      setEncartes(prev => [newEncarte, ...prev]);
    } finally {
      setIsSaving(false);
    }
  }, [userId, config]);

  const exportPng = useCallback(async () => {
    if (!flyerRef.current) return;
    setIsExporting(true);
    // Deselect canvas elements and disable edit mode for a clean export
    setSelectedElementId(null);
    setEditMode(false);
    await new Promise(resolve => setTimeout(resolve, 120));
    try {
      const dims = config.format === 'SQUARE'
        ? { width: 1080, height: 1080 }
        : config.format === 'STORY'
        ? { width: 1080, height: 1920 }
        : { width: 1080, height: 1527 };

      const dataUrl = await toPng(flyerRef.current, {
        width: dims.width,
        height: dims.height,
        pixelRatio: 2,
      });
      const link = document.createElement('a');
      link.download = `encarte-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setIsExporting(false);
      setEditMode(true); // restore edit mode
    }
  }, [config.format]);

  const loadEncarte = useCallback((encarte: Encarte) => {
    setConfig(encarte.metadata_json);
  }, []);

  const value: GeneratorContextValue = {
    config,
    updateConfig,
    userProducts,
    templates,
    logos,
    frames,
    predefinedTexts,
    encartes,
    profile,
    userId,
    loading,
    addHighlightProduct,
    addSecondaryProduct,
    removeHighlightProduct,
    removeSecondaryProduct,
    updateHighlightProduct,
    updateSecondaryProduct,
    moveProductToHighlight,
    moveProductToSecondary,
    addCanvasElement,
    updateCanvasElement,
    removeCanvasElement,
    editMode,
    setEditMode,
    selectedElementId,
    setSelectedElementId,
    flyerRef,
    saveEncarte,
    exportPng,
    loadEncarte,
    isSaving,
    isExporting,
    reloadProducts,
    reloadTemplates,
    reloadFrames,
  };

  return (
    <GeneratorContext.Provider value={value}>
      {children}
    </GeneratorContext.Provider>
  );
};
