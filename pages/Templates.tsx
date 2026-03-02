
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { templateService } from '../services/templateService';
import { BackgroundTemplate } from '../types';

const Templates: React.FC = () => {
  const [templates, setTemplates] = useState<BackgroundTemplate[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<BackgroundTemplate | null>(null);
  const [user, setUser] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    image_url: '',
    is_active: true
  });

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));
    fetchTemplates();
  }, []);

  const fetchTemplates = async () => {
    try {
      const data = await templateService.list();
      setTemplates(data);
    } catch (err) {
      console.error("Erro ao buscar templates:", err);
    }
  };

  const handleEdit = (t: BackgroundTemplate) => {
    setEditingTemplate(t);
    setFormData({
      name: t.name,
      image_url: t.image_url,
      is_active: t.is_active
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Excluir este template permanentemente?')) return;
    try {
      await templateService.delete(id);
      fetchTemplates();
    } catch (err) {
      alert('Erro ao excluir template.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      if (editingTemplate) {
        await templateService.update(editingTemplate.id, {
          name: formData.name,
          image_url: formData.image_url,
          is_active: formData.is_active
        });
      } else {
        await templateService.insert({
          name: formData.name,
          image_url: formData.image_url,
          is_active: formData.is_active
        });
      }
      
      closeModal();
      fetchTemplates();
    } catch (err: any) {
      alert(err.message || 'Erro ao salvar template.');
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTemplate(null);
    setFormData({ name: '', image_url: '', is_active: true });
  };

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Catálogo de Templates</h1>
          <p className="text-gray-600">Personalize seus layouts base A4.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-bold shadow-lg hover:bg-indigo-700 transition-all flex items-center gap-2">
          <i className="fa-solid fa-plus"></i> Novo Template
        </button>
      </header>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {templates.map(t => (
          <div key={t.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col group relative hover:border-indigo-300 transition-all">
            <div className="absolute top-2 right-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2">
              <button 
                onClick={() => handleEdit(t)}
                className="w-8 h-8 bg-white/90 text-indigo-600 rounded-full shadow flex items-center justify-center hover:bg-white"
              >
                <i className="fa-solid fa-pencil text-xs"></i>
              </button>
              <button 
                onClick={() => handleDelete(t.id)}
                className="w-8 h-8 bg-white/90 text-red-600 rounded-full shadow flex items-center justify-center hover:bg-white"
              >
                <i className="fa-solid fa-trash-can text-xs"></i>
              </button>
            </div>

            <div className="relative aspect-[2480/3508] bg-gray-50 overflow-hidden flex flex-col">
               <div className="absolute inset-0 z-0">
                  <img src={t.image_url} className="w-full h-full object-cover opacity-80" alt="Banner" />
               </div>
            </div>
            <div className="p-3 border-t bg-white relative z-30">
              <h3 className="font-bold text-xs truncate uppercase text-gray-700">{t.name}</h3>
              <p className="text-[10px] text-gray-400">{t.is_active ? 'Ativo' : 'Inativo'}</p>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold">{editingTemplate ? 'Editar Template' : 'Novo Template'}</h2>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-1">Nome do Template</label>
                <input required className="w-full px-4 py-2 border rounded-lg" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-bold mb-1">URL Fundo (A4)</label>
                <input required className="w-full px-4 py-2 border rounded-lg" value={formData.image_url} onChange={e => setFormData({...formData, image_url: e.target.value})} />
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="is_active" checked={formData.is_active} onChange={e => setFormData({...formData, is_active: e.target.checked})} />
                <label htmlFor="is_active" className="text-sm font-bold">Ativo</label>
              </div>
              <div className="flex gap-4 pt-4">
                <button type="button" onClick={closeModal} className="flex-1 py-3 font-bold text-gray-500">Fechar</button>
                <button type="submit" className="flex-1 bg-indigo-600 text-white py-3 rounded-lg font-bold">{editingTemplate ? 'Salvar Alterações' : 'Cadastrar'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Templates;
