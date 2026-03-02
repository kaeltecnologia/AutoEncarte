import React, { useEffect, useRef, useState } from 'react';
import { supabaseAdmin } from '../lib/supabase';
import { GlobalProduct, Segment } from '../types';

// ─── AdminProducts ────────────────────────────────────────────────
const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<GlobalProduct[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  // product_id → segment_ids[]
  const [productSegMap, setProductSegMap] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterSegment, setFilterSegment] = useState('');

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '' });
  const [selectedSegIds, setSelectedSegIds] = useState<string[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // ── Load ───────────────────────────────────────────────────────
  const load = async () => {
    setLoading(true);
    try {
      const [{ data: prods }, { data: segs }, { data: ps }] = await Promise.all([
        supabaseAdmin.from('global_products').select('*').order('name'),
        supabaseAdmin.from('segments').select('*').order('name'),
        supabaseAdmin.from('global_product_segments').select('product_id, segment_id'),
      ]);

      setProducts(prods || []);
      setSegments(segs || []);

      // Build product → segments map
      const map: Record<string, string[]> = {};
      (ps || []).forEach(r => {
        if (!map[r.product_id]) map[r.product_id] = [];
        map[r.product_id].push(r.segment_id);
      });
      setProductSegMap(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── Filter ────────────────────────────────────────────────────
  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase());
    const matchSeg = !filterSegment || (productSegMap[p.id] || []).includes(filterSegment);
    return matchSearch && matchSeg;
  });

  // ── Segment toggle ───────────────────────────────────────────
  const toggleSeg = (id: string) => {
    setSelectedSegIds(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );
  };

  // ── Image pick ────────────────────────────────────────────────
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  // ── Save ──────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!form.name.trim()) { setSaveError('Informe o nome do produto.'); return; }
    if (selectedSegIds.length === 0) { setSaveError('Selecione ao menos um segmento.'); return; }
    if (!imageFile) { setSaveError('Selecione uma imagem.'); return; }

    setSaving(true);
    setSaveError('');
    try {
      // 1. Upload imagem
      const ext = imageFile.name.split('.').pop() || 'png';
      const path = `global/${Date.now()}.${ext}`;
      const { error: uploadErr } = await supabaseAdmin.storage
        .from('product-images')
        .upload(path, imageFile, { upsert: true });
      if (uploadErr) throw new Error(uploadErr.message);

      const { data: { publicUrl } } = supabaseAdmin.storage
        .from('product-images')
        .getPublicUrl(path);

      // 2. Inserir produto (segment_id = primeiro selecionado, para compat.)
      const { data: newProd, error: dbErr } = await supabaseAdmin
        .from('global_products')
        .insert({
          name: form.name.trim(),
          segment_id: selectedSegIds[0],
          image_url: publicUrl,
        })
        .select()
        .single();
      if (dbErr) throw new Error(dbErr.message);

      // 3. Inserir junction rows para todos os segmentos
      const junctionRows = selectedSegIds.map(sid => ({
        product_id: newProd.id,
        segment_id: sid,
      }));
      await supabaseAdmin.from('global_product_segments').insert(junctionRows);

      // 4. Reset e reload
      setForm({ name: '' });
      setSelectedSegIds([]);
      setImageFile(null);
      setImagePreview(null);
      setShowModal(false);
      await load();
    } catch (err: any) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este produto global? Essa ação não pode ser desfeita.')) return;
    setDeletingId(id);
    try {
      await supabaseAdmin.from('global_products').delete().eq('id', id);
      setProducts(prev => prev.filter(p => p.id !== id));
      setProductSegMap(prev => { const m = { ...prev }; delete m[id]; return m; });
    } finally {
      setDeletingId(null);
    }
  };

  const segName = (id: string) => segments.find(s => s.id === id)?.name || '';

  // ── Render ───────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-gray-900 uppercase tracking-tight">Produtos Globais</h2>
          <p className="text-xs text-gray-400 font-bold uppercase mt-0.5">
            {products.length} produto{products.length !== 1 ? 's' : ''} — visíveis a todos os usuários
          </p>
        </div>
        <button
          onClick={() => { setShowModal(true); setSaveError(''); setSelectedSegIds([]); setForm({ name: '' }); setImageFile(null); setImagePreview(null); }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm uppercase tracking-wide text-white shadow-md transition-all hover:opacity-90"
          style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)' }}
        >
          <i className="fa-solid fa-plus"></i>
          Novo Produto
        </button>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Buscar por nome..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 min-w-48 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-800 outline-none focus:border-indigo-400 transition-colors"
        />
        <select
          value={filterSegment}
          onChange={e => setFilterSegment(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-700 outline-none focus:border-indigo-400 transition-colors"
        >
          <option value="">Todos os segmentos</option>
          {segments.map(s => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </div>

      {/* Grid de produtos */}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-400"></i>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <i className="fa-solid fa-box-open text-5xl text-gray-300"></i>
          <p className="text-sm font-bold text-gray-400 uppercase">Nenhum produto encontrado</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filtered.map(product => {
            const segs = (productSegMap[product.id] || []).map(segName).filter(Boolean);
            return (
              <div
                key={product.id}
                className="group bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-all"
              >
                {/* Imagem */}
                <div className="relative aspect-square bg-gray-50">
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    onError={e => { (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%23f1f5f9" width="100" height="100"/><text x="50" y="55" text-anchor="middle" fill="%2394a3b8" font-size="28">?</text></svg>'; }}
                  />
                  {/* Overlay delete */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button
                      onClick={() => handleDelete(product.id)}
                      disabled={deletingId === product.id}
                      className="p-2 rounded-xl bg-red-500 text-white hover:bg-red-600 transition-colors disabled:opacity-50"
                    >
                      {deletingId === product.id
                        ? <i className="fa-solid fa-spinner fa-spin text-sm"></i>
                        : <i className="fa-solid fa-trash text-sm"></i>
                      }
                    </button>
                  </div>
                </div>

                {/* Info */}
                <div className="p-2.5 space-y-1">
                  <p className="text-[11px] font-black text-gray-800 truncate leading-tight">{product.name}</p>
                  <div className="flex flex-wrap gap-1">
                    {segs.slice(0, 2).map(s => (
                      <span key={s} className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest bg-indigo-50 text-indigo-600">
                        {s}
                      </span>
                    ))}
                    {segs.length > 2 && (
                      <span className="px-1.5 py-0.5 rounded text-[8px] font-black bg-gray-100 text-gray-500">
                        +{segs.length - 2}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal — Novo Produto */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="text-base font-black text-gray-900 uppercase tracking-tight">Novo Produto Global</h3>
                <p className="text-[10px] font-bold text-gray-400 uppercase mt-0.5">Visível para todos os usuários</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-all">
                <i className="fa-solid fa-xmark text-lg"></i>
              </button>
            </div>

            {/* Body — scrollable */}
            <div className="p-6 space-y-4 overflow-y-auto">
              {/* Nome */}
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">Nome do Produto</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="Ex: Arroz Branco 5kg"
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-800 outline-none focus:border-indigo-400 transition-colors"
                />
              </div>

              {/* Segmentos — multi-select */}
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-2">
                  Segmentos
                  <span className="ml-2 text-indigo-400 normal-case font-bold">(selecione um ou mais)</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {segments.map(seg => {
                    const checked = selectedSegIds.includes(seg.id);
                    return (
                      <button
                        key={seg.id}
                        type="button"
                        onClick={() => toggleSeg(seg.id)}
                        className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all text-xs font-bold"
                        style={{
                          background: checked ? 'rgba(59,130,246,0.08)' : '#f9fafb',
                          borderColor: checked ? '#3b82f6' : '#e5e7eb',
                          color: checked ? '#1d4ed8' : '#374151',
                        }}
                      >
                        <div
                          className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0"
                          style={{ background: checked ? '#3b82f6' : '#e5e7eb' }}
                        >
                          {checked && <i className="fa-solid fa-check text-white text-[8px]"></i>}
                        </div>
                        {seg.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Imagem */}
              <div>
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">Imagem do Produto</label>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                {imagePreview ? (
                  <div className="relative">
                    <img src={imagePreview} alt="Preview" className="w-full h-40 object-contain rounded-xl border border-gray-200 bg-gray-50" />
                    <button onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-500 text-white text-xs">
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                ) : (
                  <button onClick={() => fileRef.current?.click()} className="w-full h-32 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 hover:border-indigo-300 hover:bg-indigo-50 transition-all">
                    <i className="fa-solid fa-image text-2xl text-gray-300"></i>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Clique para selecionar</span>
                  </button>
                )}
              </div>

              {/* Erro */}
              {saveError && (
                <div className="px-4 py-3 rounded-xl bg-red-50 text-red-600 text-xs font-bold border border-red-100">
                  {saveError}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 pb-6 grid grid-cols-2 gap-3 flex-shrink-0 border-t border-gray-100 pt-4">
              <button onClick={() => setShowModal(false)} className="py-3 rounded-xl font-black text-sm uppercase tracking-wide border border-gray-200 text-gray-600 hover:bg-gray-50 transition-all">
                Cancelar
              </button>
              <button onClick={handleSave} disabled={saving} className="py-3 rounded-xl font-black text-sm uppercase tracking-wide text-white transition-all disabled:opacity-50" style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)' }}>
                {saving ? <span className="flex items-center justify-center gap-2"><i className="fa-solid fa-spinner fa-spin text-sm"></i>Salvando...</span> : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
