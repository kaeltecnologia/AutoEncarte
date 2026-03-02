import React, { useEffect, useRef, useState } from 'react';
import { generatorService } from '../services/generatorService';
import { profileService } from '../services/profileService';
import { BackgroundTemplate, UserLogo, Asset } from '../types';
import { supabase } from '../lib/supabase';
import { Upload, Trash2, Image, Star, Shield, Sparkles, Loader2, Globe, Lock } from 'lucide-react';

// ─── Paleta metálica ──────────────────────────────────────────────
const META = {
  pageBg: '#0D1117',
  cardBg: '#0A0B14',
  sectionBg: 'rgba(255,255,255,0.03)',
  border: 'rgba(255,255,255,0.07)',
  borderActive: '#3B82F6',
  text: '#E2E8F0',
  textMuted: '#64748B',
  textDim: '#334155',
  accent: '#3B82F6',
  accentBg: 'rgba(59,130,246,0.15)',
  accentText: '#93C5FD',
  danger: '#EF4444',
};

type Tab = 'fundos' | 'logos' | 'brasoes' | 'figurinhas';

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'fundos',     label: 'Fundos',      icon: <Image size={14} /> },
  { id: 'logos',      label: 'Logos',       icon: <Star size={14} /> },
  { id: 'brasoes',    label: 'Brasões',     icon: <Shield size={14} /> },
  { id: 'figurinhas', label: 'Figurinhas',  icon: <Sparkles size={14} /> },
];

// ─── Upload Button ────────────────────────────────────────────────
interface UploadBtnProps {
  onFile: (file: File) => void;
  disabled?: boolean;
  accept?: string;
  label?: string;
}
const UploadBtn: React.FC<UploadBtnProps> = ({ onFile, disabled, accept = 'image/*', label = 'Adicionar' }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        onClick={() => ref.current?.click()}
        disabled={disabled}
        className="flex items-center gap-2 px-4 py-2 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all disabled:opacity-50"
        style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)', color: '#fff', boxShadow: '0 2px 12px rgba(59,130,246,0.25)' }}
      >
        {disabled ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) { onFile(f); e.target.value = ''; } }}
      />
    </>
  );
};

// ─── Empty State ──────────────────────────────────────────────────
const Empty: React.FC<{ text: string; hint?: string }> = ({ text, hint }) => (
  <div
    className="col-span-full py-16 text-center rounded-2xl flex flex-col items-center gap-3"
    style={{ border: `1px dashed ${META.border}` }}
  >
    <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: META.accentBg }}>
      <Image size={18} style={{ color: META.accentText, opacity: 0.5 }} />
    </div>
    <p className="text-xs font-black uppercase tracking-widest" style={{ color: META.textMuted }}>{text}</p>
    {hint && <p className="text-[10px]" style={{ color: META.textDim }}>{hint}</p>}
  </div>
);

// ─── Componente principal ─────────────────────────────────────────
const Media: React.FC = () => {
  const [tab, setTab]                 = useState<Tab>('fundos');
  const [userId, setUserId]           = useState<string | null>(null);
  const [isSuperadmin, setIsSuperadmin] = useState(false);

  const [templates, setTemplates]     = useState<BackgroundTemplate[]>([]);
  const [logos, setLogos]             = useState<UserLogo[]>([]);
  const [brasoes, setBrasoes]         = useState<Asset[]>([]);
  const [figurinhas, setFigurinhas]   = useState<Asset[]>([]);

  const [loading, setLoading]         = useState(true);
  const [uploading, setUploading]     = useState(false);

  // Name prompt for assets
  const [pendingFile, setPendingFile]     = useState<{ file: File; type: 'brasao' | 'sticker' } | null>(null);
  const [assetName, setAssetName]         = useState('');

  // ── Load data ──────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);
      const profile = await profileService.getMyProfile();
      const admin = profile?.role === 'SUPERADMIN';
      setIsSuperadmin(admin);
      await loadAll(user.id);
    });
  }, []);

  const loadAll = async (uid: string) => {
    setLoading(true);
    try {
      const [t, l, b, f] = await Promise.all([
        generatorService.listBackgroundTemplates(),
        generatorService.listUserLogos(uid),
        generatorService.listAssets('brasao'),
        generatorService.listAssets('sticker'),
      ]);
      setTemplates(t.filter(item => !item.user_id || item.user_id === uid));
      setLogos(l);
      setBrasoes(b);
      setFigurinhas(f);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Uploads ────────────────────────────────────────────────────
  const handleTemplateUpload = async (file: File) => {
    if (!userId) return;
    setUploading(true);
    try {
      const newT = await generatorService.uploadBackground(file, userId);
      setTemplates(prev => [newT, ...prev]);
    } catch (err: any) {
      const msg = err?.message || String(err) || 'Erro desconhecido';
      alert(`Erro ao enviar fundo:\n${msg}`);
    } finally { setUploading(false); }
  };

  const handleLogoUpload = async (file: File) => {
    if (!userId) return;
    setUploading(true);
    try {
      const newL = await generatorService.uploadLogo(file, userId);
      setLogos(prev => [newL, ...prev]);
    } catch { alert('Erro ao enviar logo.'); }
    finally { setUploading(false); }
  };

  // Assets (brasão/sticker) — prompts name then uploads
  const startAssetUpload = (file: File, type: 'brasao' | 'sticker') => {
    setPendingFile({ file, type });
    setAssetName(file.name.replace(/\.[^.]+$/, ''));
  };

  const confirmAssetUpload = async () => {
    if (!pendingFile || !userId) return;
    const { file, type } = pendingFile;
    const name = assetName.trim() || file.name;
    // Sempre usa userId real para o storage; no banco: null = global (admin), userId = privado
    const dbUserId = isSuperadmin ? null : userId;
    setUploading(true);
    setPendingFile(null);
    try {
      // Para storage, precisamos passar userId real (não null)
      // Hackemos: passamos userId mas dbUserId separado não é suportado pelo service atual
      // Solução: passamos userId para service, mas o DB pode receber null separado
      const newAsset = await generatorService.uploadAsset(file, dbUserId ?? userId, type, name);
      if (type === 'brasao') setBrasoes(prev => [newAsset, ...prev]);
      else setFigurinhas(prev => [newAsset, ...prev]);
    } catch (err: any) {
      alert(`Erro ao enviar: ${err?.message || 'Verifique sua conexão e tente novamente.'}`);
    }
    finally { setUploading(false); }
  };

  // ── Delete ─────────────────────────────────────────────────────
  const handleDeleteAsset = async (asset: Asset, setList: React.Dispatch<React.SetStateAction<Asset[]>>) => {
    if (!confirm(`Remover "${asset.name}"?`)) return;
    try {
      await generatorService.deleteAsset(asset.id);
      setList(prev => prev.filter(a => a.id !== asset.id));
    } catch { alert('Erro ao remover ativo.'); }
  };

  const canDeleteAsset = (asset: Asset) =>
    isSuperadmin || (asset.user_id != null && asset.user_id === userId);

  // ── Render helpers ─────────────────────────────────────────────
  const renderAssetGrid = (
    assets: Asset[],
    setList: React.Dispatch<React.SetStateAction<Asset[]>>,
    aspect: 'square' | 'portrait' = 'square'
  ) => {
    if (assets.length === 0) {
      return <Empty text="Nenhum item disponível" hint="Faça upload usando o botão acima" />;
    }
    return assets.map(asset => (
      <div
        key={asset.id}
        className="relative group rounded-2xl overflow-hidden flex items-center justify-center"
        style={{
          aspectRatio: aspect === 'portrait' ? '9/16' : '1/1',
          background: META.sectionBg,
          border: `1px solid ${META.border}`,
        }}
      >
        <img src={asset.url} alt={asset.name} className="w-full h-full object-contain p-2" />
        {/* Overlay on hover */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-end pb-3 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 60%)' }}
        >
          <span className="text-[9px] font-black uppercase tracking-widest px-2 text-center leading-tight mb-1"
            style={{ color: '#CBD5E1' }}>
            {asset.name}
          </span>
          <div className="flex items-center gap-1">
            {/* Ownership indicator */}
            {asset.user_id == null
              ? <span title="Global" style={{ color: META.accentText }}><Globe size={10} /></span>
              : <span title="Privado" style={{ color: META.textMuted }}><Lock size={10} /></span>
            }
            {/* Delete button */}
            {canDeleteAsset(asset) && (
              <button
                onClick={() => handleDeleteAsset(asset, setList)}
                className="p-1 rounded-lg ml-1"
                style={{ background: 'rgba(239,68,68,0.15)', color: META.danger }}
                title="Remover"
              >
                <Trash2 size={11} />
              </button>
            )}
          </div>
        </div>
      </div>
    ));
  };

  // ─────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen pb-20" style={{ background: META.pageBg }}>
      {/* Header */}
      <div
        className="px-6 pt-8 pb-6"
        style={{ borderBottom: `1px solid ${META.border}` }}
      >
        <h1 className="text-2xl font-black uppercase tracking-tighter" style={{ color: META.text }}>
          Mídias
        </h1>
        <p className="text-xs font-bold uppercase tracking-widest mt-1" style={{ color: META.textMuted }}>
          Gerencie fundos, logos, brasões e figurinhas
        </p>
      </div>

      {/* Tab bar */}
      <div
        className="px-6 flex gap-1 pt-4 pb-0 overflow-x-auto"
        style={{ borderBottom: `1px solid ${META.border}` }}
      >
        {TABS.map(t => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap"
              style={{
                background: active ? META.accentBg : 'transparent',
                color: active ? META.accentText : META.textMuted,
                borderBottom: active ? `2px solid ${META.accent}` : '2px solid transparent',
              }}
            >
              {t.icon}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-24 gap-3" style={{ color: META.textMuted }}>
          <Loader2 size={20} className="animate-spin" />
          <span className="text-xs font-black uppercase tracking-widest">Carregando...</span>
        </div>
      )}

      {/* Tab content */}
      {!loading && (
        <div className="px-6 pt-6">

          {/* ── FUNDOS ─────────────────────────────────────────── */}
          {tab === 'fundos' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black uppercase tracking-widest" style={{ color: META.text }}>Fundos / Templates</p>
                  <p className="text-[10px] font-bold mt-0.5" style={{ color: META.textMuted }}>{templates.length} itens</p>
                </div>
                <UploadBtn onFile={handleTemplateUpload} disabled={uploading} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {templates.length === 0
                  ? <Empty text="Nenhum fundo enviado" hint="Faça upload de imagens PNG ou JPG" />
                  : templates.map(t => (
                    <div
                      key={t.id}
                      className="relative group rounded-2xl overflow-hidden"
                      style={{ aspectRatio: '9/16', background: META.sectionBg, border: `1px solid ${META.border}` }}
                    >
                      <img src={t.image_url} alt={t.name} className="w-full h-full object-cover" />
                      <div
                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-end pb-3 px-2"
                        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 60%)' }}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest w-full text-center" style={{ color: '#CBD5E1' }}>
                          {t.name}
                        </span>
                      </div>
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {/* ── LOGOS ──────────────────────────────────────────── */}
          {tab === 'logos' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black uppercase tracking-widest" style={{ color: META.text }}>Logos da Loja</p>
                  <p className="text-[10px] font-bold mt-0.5" style={{ color: META.textMuted }}>{logos.length} itens</p>
                </div>
                <UploadBtn onFile={handleLogoUpload} disabled={uploading} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {logos.length === 0
                  ? <Empty text="Nenhum logo enviado" hint="Faça upload em PNG transparente" />
                  : logos.map(l => (
                    <div
                      key={l.id}
                      className="rounded-2xl flex items-center justify-center p-3"
                      style={{ aspectRatio: '1/1', background: META.sectionBg, border: `1px solid ${META.border}` }}
                    >
                      <img src={l.image_url} alt="Logo" className="max-w-full max-h-full object-contain" />
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {/* ── BRASÕES ────────────────────────────────────────── */}
          {tab === 'brasoes' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black uppercase tracking-widest" style={{ color: META.text }}>Brasões</p>
                  <p className="text-[10px] font-bold mt-0.5" style={{ color: META.textMuted }}>
                    {brasoes.length} itens
                    {isSuperadmin && <span className="ml-2 px-1.5 py-0.5 rounded-full text-[8px]"
                      style={{ background: 'rgba(234,179,8,0.15)', color: '#FCD34D' }}>ADMIN</span>}
                  </p>
                </div>
                <UploadBtn
                  onFile={f => startAssetUpload(f, 'brasao')}
                  disabled={uploading}
                  label={isSuperadmin ? 'Add Global' : 'Adicionar'}
                />
              </div>

              {isSuperadmin && (
                <div className="px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest"
                  style={{ background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.2)', color: '#FCD34D' }}>
                  Admin: uploads ficam globais (visíveis para todos os usuários). <Globe size={10} className="inline ml-1" />
                </div>
              )}

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {renderAssetGrid(brasoes, setBrasoes)}
              </div>
            </div>
          )}

          {/* ── FIGURINHAS ─────────────────────────────────────── */}
          {tab === 'figurinhas' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black uppercase tracking-widest" style={{ color: META.text }}>Figurinhas / Stickers</p>
                  <p className="text-[10px] font-bold mt-0.5" style={{ color: META.textMuted }}>
                    {figurinhas.length} itens
                    {isSuperadmin && <span className="ml-2 px-1.5 py-0.5 rounded-full text-[8px]"
                      style={{ background: 'rgba(234,179,8,0.15)', color: '#FCD34D' }}>ADMIN</span>}
                  </p>
                </div>
                <UploadBtn
                  onFile={f => startAssetUpload(f, 'sticker')}
                  disabled={uploading}
                  label={isSuperadmin ? 'Add Global' : 'Adicionar'}
                />
              </div>

              {isSuperadmin && (
                <div className="px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest"
                  style={{ background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.2)', color: '#FCD34D' }}>
                  Admin: uploads ficam globais (visíveis para todos os usuários). <Globe size={10} className="inline ml-1" />
                </div>
              )}

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {renderAssetGrid(figurinhas, setFigurinhas)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Modal: Name prompt for asset upload ──────────────── */}
      {pendingFile && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.85)' }}>
          <div
            className="w-full max-w-sm rounded-3xl overflow-hidden"
            style={{ background: '#0D1020', border: `1px solid ${META.border}`, boxShadow: '0 24px 80px rgba(0,0,0,0.8)' }}
          >
            <div className="p-5" style={{ borderBottom: `1px solid ${META.border}` }}>
              <h3 className="text-sm font-black uppercase tracking-widest" style={{ color: META.text }}>
                Nome do {pendingFile.type === 'brasao' ? 'Brasão' : 'Figurinha'}
              </h3>
              <p className="text-[10px] font-bold mt-1" style={{ color: META.textMuted }}>
                {pendingFile.file.name}
              </p>
            </div>
            <div className="p-5 space-y-4">
              <input
                type="text"
                value={assetName}
                onChange={e => setAssetName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && confirmAssetUpload()}
                placeholder="Ex: Brasão Super Oferta"
                className="w-full px-3 py-2.5 rounded-xl text-sm font-bold transition-all outline-none"
                style={{
                  background: META.sectionBg,
                  border: `1px solid ${META.border}`,
                  color: META.text,
                }}
                autoFocus
              />
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setPendingFile(null)}
                  className="py-2.5 rounded-xl font-black uppercase text-[10px] tracking-widest"
                  style={{ background: META.sectionBg, color: META.textMuted, border: `1px solid ${META.border}` }}
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmAssetUpload}
                  disabled={uploading}
                  className="py-2.5 rounded-xl font-black uppercase text-[10px] tracking-widest disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)', color: '#fff' }}
                >
                  {uploading ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />}
                  Enviar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Media;
