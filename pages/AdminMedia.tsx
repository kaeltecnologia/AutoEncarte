import React, { useEffect, useRef, useState } from 'react';
import { generatorService } from '../services/generatorService';
import { supabase } from '../lib/supabase';
import { Asset, BackgroundTemplate } from '../types';

// ─── Tipos ────────────────────────────────────────────────────────
type Tab = 'fundos' | 'brasoes' | 'figurinhas';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'fundos',     label: 'Fundos / Templates', icon: 'fa-image' },
  { id: 'brasoes',    label: 'Brasões',             icon: 'fa-shield-halved' },
  { id: 'figurinhas', label: 'Figurinhas',          icon: 'fa-star' },
];

// ─── Componente ───────────────────────────────────────────────────
const AdminMedia: React.FC = () => {
  const [tab, setTab] = useState<Tab>('fundos');

  // Fundos
  const [backgrounds, setBackgrounds] = useState<BackgroundTemplate[]>([]);
  const [bgLoading, setBgLoading] = useState(false);
  const [bgUploading, setBgUploading] = useState(false);
  const [bgName, setBgName] = useState('');
  const bgRef = useRef<HTMLInputElement>(null);

  // Brasões / Figurinhas
  const [assets, setAssets] = useState<Asset[]>([]);
  const [assetLoading, setAssetLoading] = useState(false);
  const [assetUploading, setAssetUploading] = useState(false);
  const [assetName, setAssetName] = useState('');
  const assetRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // ── Carregar dados ─────────────────────────────────────────────
  useEffect(() => {
    if (tab === 'fundos') loadBackgrounds();
    else loadAssets(tab === 'brasoes' ? 'brasao' : 'sticker');
  }, [tab]);

  const loadBackgrounds = async () => {
    setBgLoading(true);
    try {
      const data = await generatorService.listBackgroundTemplates();
      setBackgrounds(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBgLoading(false);
    }
  };

  const loadAssets = async (type: 'brasao' | 'sticker') => {
    setAssetLoading(true);
    try {
      const data = await generatorService.listAssets(type);
      setAssets(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setAssetLoading(false);
    }
  };

  // ── Flash message ──────────────────────────────────────────────
  const flash = (msg: string, isError = false) => {
    if (isError) setError(msg);
    else setSuccess(msg);
    setTimeout(() => { setError(''); setSuccess(''); }, 3000);
  };

  // ── Upload fundo ───────────────────────────────────────────────
  const uploadBackground = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = bgRef.current?.files?.[0];
    if (!file || !bgName.trim()) return;
    setBgUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `global/bg_${Date.now()}.${fileExt}`;
      const { error: storageErr } = await supabase.storage
        .from('user-logos')
        .upload(fileName, file, { upsert: true });
      if (storageErr) throw storageErr;
      const { data: { publicUrl } } = supabase.storage.from('user-logos').getPublicUrl(fileName);
      const { error: dbErr } = await supabase
        .from('background_templates')
        .insert({ name: bgName.trim(), image_url: publicUrl, is_active: true, user_id: null });
      if (dbErr) throw dbErr;
      setBgName('');
      if (bgRef.current) bgRef.current.value = '';
      await loadBackgrounds();
      flash('Fundo enviado com sucesso!');
    } catch (e: any) {
      flash(e.message, true);
    } finally {
      setBgUploading(false);
    }
  };

  // ── Deletar fundo ──────────────────────────────────────────────
  const deleteBackground = async (id: string) => {
    if (!confirm('Remover este fundo?')) return;
    try {
      const { error } = await supabase.from('background_templates').delete().eq('id', id);
      if (error) throw error;
      setBackgrounds(prev => prev.filter(b => b.id !== id));
      flash('Fundo removido.');
    } catch (e: any) {
      flash(e.message, true);
    }
  };

  // ── Upload brasão/figurinha ────────────────────────────────────
  const uploadAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = assetRef.current?.files?.[0];
    if (!file || !assetName.trim()) return;
    setAssetUploading(true);
    try {
      const type = tab === 'brasoes' ? 'brasao' : 'sticker';
      await generatorService.uploadAsset(file, null, type, assetName.trim());
      setAssetName('');
      if (assetRef.current) assetRef.current.value = '';
      await loadAssets(type);
      flash(`${tab === 'brasoes' ? 'Brasão' : 'Figurinha'} enviado com sucesso!`);
    } catch (e: any) {
      flash(e.message, true);
    } finally {
      setAssetUploading(false);
    }
  };

  // ── Deletar asset ──────────────────────────────────────────────
  const deleteAsset = async (id: string) => {
    if (!confirm('Remover este item?')) return;
    try {
      await generatorService.deleteAsset(id);
      setAssets(prev => prev.filter(a => a.id !== id));
      flash('Item removido.');
    } catch (e: any) {
      flash(e.message, true);
    }
  };

  // ─── Render ───────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">Mídias Globais</h3>
          <p className="text-sm text-gray-400 mt-0.5">Gerencie fundos, brasões e figurinhas disponíveis para todos os usuários.</p>
        </div>
      </div>

      {/* Flash messages */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">
          <i className="fa-solid fa-triangle-exclamation"></i> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 px-4 py-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">
          <i className="fa-solid fa-check-circle"></i> {success}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 bg-white border border-gray-100 rounded-2xl p-1.5 w-fit shadow-sm">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${
              tab === t.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                : 'text-gray-500 hover:text-indigo-600 hover:bg-indigo-50'
            }`}
          >
            <i className={`fa-solid ${t.icon} text-xs`}></i>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Fundos ──────────────────────────────────────────────── */}
      {tab === 'fundos' && (
        <div className="space-y-6">
          {/* Upload form */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
            <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-upload mr-2"></i>Novo Fundo
            </h4>
            <form onSubmit={uploadBackground} className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Nome</label>
                <input
                  required
                  type="text"
                  value={bgName}
                  onChange={e => setBgName(e.target.value)}
                  placeholder="Ex: Natal Vermelho"
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Arquivo</label>
                <input
                  required
                  ref={bgRef}
                  type="file"
                  accept="image/*"
                  className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-bold file:text-xs file:uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={bgUploading}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 disabled:opacity-50 transition-all"
              >
                {bgUploading ? <><i className="fa-solid fa-spinner fa-spin mr-2"></i>Enviando...</> : 'Enviar'}
              </button>
            </form>
          </div>

          {/* Grid */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
            <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">
              Fundos cadastrados ({backgrounds.length})
            </h4>
            {bgLoading ? (
              <div className="flex justify-center py-12">
                <i className="fa-solid fa-spinner fa-spin text-2xl text-indigo-400"></i>
              </div>
            ) : backgrounds.length === 0 ? (
              <p className="text-center text-gray-400 py-12 text-sm">Nenhum fundo cadastrado.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {backgrounds.map(bg => (
                  <div key={bg.id} className="group relative rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 aspect-[9/16]">
                    <img src={bg.image_url} alt={bg.name} className="absolute inset-0 w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex flex-col items-center justify-end p-2 gap-1">
                      <p className="text-white text-[10px] font-black uppercase tracking-wide opacity-0 group-hover:opacity-100 transition-all text-center leading-tight">
                        {bg.name}
                      </p>
                      <button
                        onClick={() => deleteBackground(bg.id)}
                        className="opacity-0 group-hover:opacity-100 transition-all bg-red-600 text-white rounded-lg p-1.5 hover:bg-red-700"
                      >
                        <i className="fa-solid fa-trash-can text-xs"></i>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Brasões / Figurinhas ─────────────────────────────────── */}
      {(tab === 'brasoes' || tab === 'figurinhas') && (
        <div className="space-y-6">
          {/* Upload form */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
            <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-upload mr-2"></i>
              {tab === 'brasoes' ? 'Novo Brasão' : 'Nova Figurinha'}
            </h4>
            <form onSubmit={uploadAsset} className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Nome</label>
                <input
                  required
                  type="text"
                  value={assetName}
                  onChange={e => setAssetName(e.target.value)}
                  placeholder={tab === 'brasoes' ? 'Ex: Brasão Premium' : 'Ex: Promoção Relâmpago'}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Arquivo (PNG c/ transparência)</label>
                <input
                  required
                  ref={assetRef}
                  type="file"
                  accept="image/png,image/webp"
                  className="w-full text-sm text-gray-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-bold file:text-xs file:uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={assetUploading}
                className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm hover:bg-indigo-700 disabled:opacity-50 transition-all"
              >
                {assetUploading ? <><i className="fa-solid fa-spinner fa-spin mr-2"></i>Enviando...</> : 'Enviar'}
              </button>
            </form>
          </div>

          {/* Grid */}
          <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
            <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4">
              {tab === 'brasoes' ? 'Brasões' : 'Figurinhas'} cadastrados ({assets.length})
            </h4>
            {assetLoading ? (
              <div className="flex justify-center py-12">
                <i className="fa-solid fa-spinner fa-spin text-2xl text-indigo-400"></i>
              </div>
            ) : assets.length === 0 ? (
              <p className="text-center text-gray-400 py-12 text-sm">Nenhum item cadastrado.</p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
                {assets.map(asset => (
                  <div key={asset.id} className="group relative rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 aspect-square">
                    <img src={asset.url} alt={asset.name} className="absolute inset-0 w-full h-full object-contain p-2" />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex flex-col items-center justify-end p-2 gap-1">
                      <p className="text-white text-[9px] font-black uppercase tracking-wide opacity-0 group-hover:opacity-100 transition-all text-center leading-tight">
                        {asset.name}
                      </p>
                      <button
                        onClick={() => deleteAsset(asset.id)}
                        className="opacity-0 group-hover:opacity-100 transition-all bg-red-600 text-white rounded-lg p-1.5 hover:bg-red-700"
                      >
                        <i className="fa-solid fa-trash-can text-xs"></i>
                      </button>
                    </div>
                    {/* Badge global/privado */}
                    {asset.user_id === null ? (
                      <span className="absolute top-1.5 left-1.5 text-[8px] font-black uppercase bg-indigo-600 text-white px-1.5 py-0.5 rounded-md">Global</span>
                    ) : (
                      <span className="absolute top-1.5 left-1.5 text-[8px] font-black uppercase bg-gray-600 text-white px-1.5 py-0.5 rounded-md">Privado</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMedia;
