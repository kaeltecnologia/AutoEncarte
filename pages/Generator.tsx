import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft, ChevronDown, ChevronUp,
  Download, Save, FolderOpen, Edit3,
  Image, ShoppingBasket, Sparkles,
  Type, CheckCircle, Layers, LayoutTemplate,
  Shield, Send,
} from 'lucide-react';
import { toPng } from 'html-to-image';
import { whatsappService } from '../services/whatsappService';
import { GeneratorProvider, useGenerator } from '../context/GeneratorContext';
import { usePlan } from '../context/PlanContext';
import LayoutRenderer from '../components/generator/LayoutRenderer';
import TemplateSelector from '../components/generator/TemplateSelector';
import StyleSelector from '../components/generator/StyleSelector';
import ProductSelector from '../components/generator/ProductSelector';
import FrameSelector from '../components/generator/FrameSelector';
import TextLibrary from '../components/generator/TextLibrary';
import ElementSelector from '../components/generator/ElementSelector';
import BadgeSelector from '../components/generator/BadgeSelector';
import UpgradeModal from '../components/UpgradeModal';

// ─── Paleta metálica ──────────────────────────────────────────────
const META = {
  sidebarBg: '#0A0B14',
  sectionBorder: 'rgba(255,255,255,0.05)',
  labelColor: '#475569',
  textPrimary: '#E2E8F0',
  badgeBg: 'rgba(59,130,246,0.15)',
  badgeText: '#93C5FD',
  inputBorder: 'rgba(255,255,255,0.1)',
};

// ─── Seção colapsável metálica ────────────────────────────────────
interface SectionProps {
  id: string;
  title: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  badge?: number;
  children: React.ReactNode;
}

const Section: React.FC<SectionProps> = ({ id, title, icon, defaultOpen = false, badge, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div id={id} style={{ borderBottom: `1px solid ${META.sectionBorder}` }}>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between px-4 py-3.5 text-left transition-all"
        style={{ background: open ? 'rgba(255,255,255,0.03)' : 'transparent' }}
      >
        <div className="flex items-center gap-3">
          <span style={{ color: open ? '#60A5FA' : '#3D4F6B' }}>{icon}</span>
          <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: open ? '#E2E8F0' : '#64748B' }}>
            {title}
          </span>
          {badge !== undefined && badge > 0 && (
            <span className="px-2 py-0.5 text-[9px] font-black rounded-full uppercase" style={{ background: META.badgeBg, color: META.badgeText }}>
              {badge}
            </span>
          )}
        </div>
        {open
          ? <ChevronUp size={13} style={{ color: '#3B82F6' }} />
          : <ChevronDown size={13} style={{ color: '#2D3A4E' }} />
        }
      </button>
      {open && <div className="px-4 pb-4">{children}</div>}
    </div>
  );
};

const MetaLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: META.labelColor }}>
    {children}
  </p>
);

// ─── Conteúdo do gerador ──────────────────────────────────────────
const GeneratorContent: React.FC = () => {
  const navigate = useNavigate();
  const {
    config, flyerRef, frames, editMode, setEditMode,
    saveEncarte, exportPng, isSaving, isExporting,
    encartes, loadEncarte, updateConfig,
    updateHighlightProduct, updateSecondaryProduct,
  } = useGenerator();
  const { plan, limit } = usePlan();

  const [showSavedModal, setShowSavedModal] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [creatingCampaign, setCreatingCampaign] = useState(false);
  const [showLimitModal, setShowLimitModal] = useState(false);

  // Conta encartes deste mês para comparar com o limite do plano
  const encartesMes = encartes.filter(e => {
    const d = new Date(e.created_at);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const encarteLimitReached = (): boolean => {
    const lim = limit('encarte_limit');
    if (lim === -1) return false; // ilimitado
    return encartesMes >= lim;
  };

  const handleSave = async () => {
    if (encarteLimitReached()) {
      setShowLimitModal(true);
      return;
    }
    try { await saveEncarte(); setSaveSuccess(true); setTimeout(() => setSaveSuccess(false), 3000); }
    catch { alert('Erro ao salvar encarte.'); }
  };

  const handleExport = async () => {
    try { await exportPng(); }
    catch { alert('Erro ao exportar imagem.'); }
  };

  const handleCreateCampaign = async () => {
    if (!flyerRef.current) return;
    setCreatingCampaign(true);
    try {
      const dims = config.format === 'SQUARE'
        ? { width: 1080, height: 1080 }
        : config.format === 'STORY'
        ? { width: 1080, height: 1920 }
        : { width: 1080, height: 1527 };
      const dataUrl = await toPng(flyerRef.current, { width: dims.width, height: dims.height, pixelRatio: 1 });
      // Convert dataUrl to blob and upload
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const { data: { user } } = await (await import('../lib/supabase')).supabase.auth.getUser();
      if (!user) throw new Error('Não autenticado');
      const imageUrl = await whatsappService.uploadEncarteImage(blob, user.id);
      // Store in sessionStorage so Dispatch page can pick it up
      sessionStorage.setItem('dispatch_encarte_url', imageUrl);
      sessionStorage.setItem('dispatch_campaign_name', `Campanha ${new Date().toLocaleDateString('pt-BR')}`);
      navigate('/dispatch');
    } catch (err: any) {
      alert(`Erro ao criar campanha: ${err.message}`);
    } finally {
      setCreatingCampaign(false);
    }
  };

  const totalProducts = config.highlightProducts.length + config.secondaryProducts.length;
  const textElements = config.canvasElements.filter(el => el.type === 'text').length;
  const decorationElements = config.canvasElements.filter(
    el => el.type !== 'text' && el.subtype !== 'left_badge' && el.subtype !== 'right_badge'
  ).length;

  return (
    <div className="flex h-screen overflow-hidden -m-4" style={{ background: '#0D1117' }}>

      {/* ── SIDEBAR ─────────────────────────────────────────────── */}
      <div
        className="w-[380px] shrink-0 flex flex-col z-20"
        style={{ background: META.sidebarBg, borderRight: '1px solid rgba(255,255,255,0.07)', boxShadow: '4px 0 32px rgba(0,0,0,0.6)' }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ background: 'linear-gradient(135deg,#0f1729,#0a0b14)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="p-1.5 rounded-lg transition-colors"
              style={{ color: '#3D4F6B' }}
            >
              <ChevronLeft size={17} />
            </button>
            <div>
              <h1 className="text-xs font-black text-white uppercase tracking-tight">Criar Encarte</h1>
              <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: '#3B82F6' }}>
                Preview em tempo real
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowSavedModal(true)}
              className="p-2 rounded-lg transition-all"
              style={{ color: '#3D4F6B' }}
              title="Modelos salvos"
            >
              <FolderOpen size={16} />
            </button>
            <button
              onClick={() => setEditMode(!editMode)}
              className="p-2 rounded-lg transition-all"
              style={{
                background: editMode ? 'rgba(59,130,246,0.2)' : 'transparent',
                color: editMode ? '#60A5FA' : '#3D4F6B',
                border: editMode ? '1px solid rgba(59,130,246,0.35)' : '1px solid transparent',
              }}
              title={editMode ? 'Desativar edição' : 'Editar elementos no canvas'}
            >
              <Edit3 size={16} />
            </button>
          </div>
        </div>

        {editMode && (
          <div className="px-4 py-2 flex items-center gap-2" style={{ background: 'rgba(59,130,246,0.08)', borderBottom: '1px solid rgba(59,130,246,0.18)' }}>
            <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#3B82F6' }} />
            <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#60A5FA' }}>
              Modo edição — arraste e redimensione
            </span>
          </div>
        )}

        {/* Seções */}
        <div className="flex-1 overflow-y-auto">

          {/* 1. Modelo + Molduras — PRIMEIRO para definir o layout base */}
          <Section id="sec-style" title="Modelo + Molduras" icon={<LayoutTemplate size={14} />} defaultOpen>
            <StyleSelector />
            <div className="mt-4 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
              <MetaLabel>Molduras de Preço</MetaLabel>
              <FrameSelector />
            </div>
          </Section>

          {/* 2. Fundo */}
          <Section id="sec-template" title="Fundo / Template" icon={<Image size={14} />}>
            <TemplateSelector />
          </Section>

          {/* 3. Cor + Opacidade */}
          <Section id="sec-overlay" title="Cor + Opacidade" icon={<Layers size={14} />}>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <MetaLabel>Cor do Overlay</MetaLabel>
                  <div className="relative h-9 rounded-xl overflow-hidden" style={{ border: `1px solid ${META.inputBorder}` }}>
                    <input type="color" value={config.overlayColor ?? '#000000'}
                      onChange={e => updateConfig({ overlayColor: e.target.value })}
                      className="absolute inset-[-50%] w-[200%] h-[200%] cursor-pointer" />
                  </div>
                </div>
                <div>
                  <MetaLabel>Opacidade: {config.overlayOpacity ?? 0}%</MetaLabel>
                  <input type="range" min="0" max="100" value={config.overlayOpacity ?? 0}
                    onChange={e => updateConfig({ overlayOpacity: parseInt(e.target.value) })}
                    className="w-full mt-2.5 accent-blue-500" />
                </div>
              </div>
              <p className="text-[9px]" style={{ color: '#2D3A4E' }}>
                Escurece o fundo criando efeito de marca d'água
              </p>
            </div>
          </Section>

          {/* 4 & 5. Brasões */}
          <Section id="sec-badge-left" title="Brasão Esquerdo" icon={<Shield size={14} />}>
            <BadgeSelector side="left" />
          </Section>

          <Section id="sec-badge-right" title="Brasão Direito" icon={<Shield size={14} />}>
            <BadgeSelector side="right" />
          </Section>

          {/* 6. Decorações */}
          <Section id="sec-elements" title="Decorações / Figurinhas" icon={<Sparkles size={14} />} badge={decorationElements}>
            <ElementSelector />
          </Section>

          {/* 7. Textos */}
          <Section id="sec-texts" title="Textos" icon={<Type size={14} />} badge={textElements}>
            <TextLibrary />
          </Section>

          {/* 8. Produtos */}
          <Section id="sec-products" title="Produtos" icon={<ShoppingBasket size={14} />} badge={totalProducts} defaultOpen>
            <ProductSelector />
          </Section>

        </div>

        {/* Indicador de limite de encartes */}
        {plan && limit('encarte_limit') !== -1 && (
          <div className="px-4 py-2" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#334155' }}>
                Encartes este mês
              </span>
              <span className="text-[9px] font-black" style={{ color: encarteLimitReached() ? '#EF4444' : '#64748B' }}>
                {encartesMes} / {limit('encarte_limit')}
              </span>
            </div>
            <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (encartesMes / limit('encarte_limit')) * 100)}%`,
                  background: encarteLimitReached() ? '#EF4444' : 'linear-gradient(90deg,#3B82F6,#60A5FA)',
                }}
              />
            </div>
          </div>
        )}

        {/* Botões de ação */}
        <div className="px-4 py-4 space-y-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', background: META.sidebarBg }}>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="flex items-center justify-center gap-2 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all disabled:opacity-50"
              style={{
                background: saveSuccess ? 'linear-gradient(135deg,#065f46,#059669)' : 'linear-gradient(135deg,#1e293b,#334155)',
                color: '#E2E8F0',
                boxShadow: '0 2px 12px rgba(0,0,0,0.4)',
              }}
            >
              {isSaving ? <i className="fa-solid fa-spinner fa-spin" /> : saveSuccess ? <CheckCircle size={14} /> : <Save size={14} />}
              {saveSuccess ? 'Salvo!' : 'Salvar'}
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting}
              className="flex items-center justify-center gap-2 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)', color: '#fff', boxShadow: '0 2px 20px rgba(59,130,246,0.3)' }}
            >
              {isExporting ? <i className="fa-solid fa-spinner fa-spin" /> : <Download size={14} />}
              Baixar PNG
            </button>
          </div>
          <button
            onClick={handleCreateCampaign}
            disabled={creatingCampaign || totalProducts === 0}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)', color: '#fff', boxShadow: '0 2px 16px rgba(34,197,94,0.2)' }}
          >
            {creatingCampaign ? <i className="fa-solid fa-spinner fa-spin" /> : <Send size={14} />}
            {creatingCampaign ? 'Preparando...' : 'Criar Campanha WhatsApp'}
          </button>
        </div>
      </div>

      {/* ── PREVIEW ──────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto flex items-start justify-center p-8 relative" style={{ background: '#0D1117' }}>
        <div className="absolute top-5 left-1/2 -translate-x-1/2 z-10">
          <div className="backdrop-blur px-4 py-1.5 rounded-full flex items-center gap-3"
            style={{ background: 'rgba(10,11,20,0.9)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#22C55E' }} />
              <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#E2E8F0' }}>Preview ao vivo</span>
            </div>
            <div className="h-3 w-px" style={{ background: 'rgba(255,255,255,0.1)' }} />
            <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: '#60A5FA' }}>{config.format}</span>
            {totalProducts > 0 && (
              <>
                <div className="h-3 w-px" style={{ background: 'rgba(255,255,255,0.1)' }} />
                <span className="text-[10px] font-bold uppercase" style={{ color: '#334155' }}>{totalProducts} produtos</span>
              </>
            )}
          </div>
        </div>

        <div className="sticky top-12 mt-10">
          <LayoutRenderer
            ref={flyerRef}
            config={config}
            frames={frames}
            editMode={editMode}
            onUpdateElements={(elements) => updateConfig({ canvasElements: elements })}
            onUpdateProductName={(id, name, list) => {
              if (list === 'highlight') updateHighlightProduct(id, { name });
              else updateSecondaryProduct(id, { name });
            }}
          />
        </div>
      </div>

      {/* ── Modal modelos salvos ──────────────────────────────────── */}
      {showSavedModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.8)' }}>
          <div className="w-full max-w-2xl rounded-3xl overflow-hidden flex flex-col max-h-[80vh]"
            style={{ background: '#0D1020', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 24px 80px rgba(0,0,0,0.7)' }}>
            <div className="p-5 flex justify-between items-center" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <h3 className="text-sm font-black uppercase tracking-widest" style={{ color: '#E2E8F0' }}>Modelos Salvos</h3>
              <button onClick={() => setShowSavedModal(false)} className="p-1 rounded-lg" style={{ color: '#475569' }}>
                <i className="fa-solid fa-times" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {encartes.length === 0 ? (
                <div className="text-center py-16" style={{ color: '#2D3A4E' }}>
                  <FolderOpen size={40} className="mx-auto mb-3 opacity-30" />
                  <p className="font-bold uppercase text-xs tracking-widest">Nenhum encarte salvo</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {encartes.map(encarte => {
                    const total = (encarte.metadata_json.highlightProducts?.length || 0) + (encarte.metadata_json.secondaryProducts?.length || 0);
                    return (
                      <button
                        key={encarte.id}
                        onClick={() => { loadEncarte(encarte); setShowSavedModal(false); }}
                        className="p-4 rounded-2xl text-left transition-all"
                        style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
                      >
                        <span className="font-bold text-sm block" style={{ color: '#94A3B8' }}>Encarte #{encarte.id.slice(0, 8)}</span>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-[10px] uppercase font-bold" style={{ color: '#334155' }}>
                            {new Date(encarte.created_at).toLocaleDateString('pt-BR')}
                          </span>
                          <span className="text-[10px] px-2 py-1 rounded-full font-black" style={{ background: META.badgeBg, color: META.badgeText }}>
                            {total} prod
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal de limite de encartes ──────────────────────────── */}
      {showLimitModal && (
        <UpgradeModal
          feature="Limite de encartes atingido"
          requiredPlan="Pro"
          description={`Seu plano ${plan?.name ?? 'Start'} permite ${limit('encarte_limit')} encarte(s) por mês. Você já atingiu o limite. Faça upgrade para Pro ou Max para criar encartes ilimitados.`}
          onClose={() => setShowLimitModal(false)}
        />
      )}
    </div>
  );
};

const Generator: React.FC = () => (
  <GeneratorProvider>
    <GeneratorContent />
  </GeneratorProvider>
);

export default Generator;
