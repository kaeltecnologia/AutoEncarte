import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { generatorService } from '../services/generatorService';
import { Encarte } from '../types';
import { Trash2, FileImage, Calendar, Package } from 'lucide-react';

const History: React.FC = () => {
  const [campaigns, setCampaigns] = useState<Encarte[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    try {
      const data = await generatorService.listEncartes(user.id);
      setCampaigns(data);
    } catch (err) {
      console.error('History error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remover este encarte do histórico?')) return;
    try {
      await generatorService.deleteEncarte(id);
      setCampaigns(prev => prev.filter(c => c.id !== id));
    } catch {
      alert('Erro ao excluir encarte.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Histórico de Encartes</h1>
        <p className="text-gray-600 mt-1">Visualize e gerencie seus encartes gerados.</p>
      </header>

      {campaigns.length === 0 ? (
        <div className="bg-white rounded-2xl p-20 text-center border-2 border-dashed border-gray-200">
          <FileImage size={48} className="mx-auto text-gray-200 mb-4" />
          <p className="text-gray-500 font-medium">Nenhum encarte gerado ainda.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map(camp => {
            const totalProdutos =
              (camp.metadata_json?.highlightProducts?.length || 0) +
              (camp.metadata_json?.secondaryProducts?.length || 0);
            const bgUrl = camp.metadata_json?.backgroundTemplateId;
            const headerStyle = camp.metadata_json?.headerStyle || 'classic';

            return (
              <div key={camp.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden group">
                {/* Preview placeholder */}
                <div
                  className="relative aspect-[3/4] flex items-center justify-center"
                  style={{ background: camp.metadata_json?.backgroundColor || '#f3f4f6' }}
                >
                  {bgUrl ? (
                    <img
                      src={bgUrl}
                      className="absolute inset-0 w-full h-full object-cover opacity-30"
                      alt=""
                    />
                  ) : null}
                  <div className="relative z-10 flex flex-col items-center gap-2 p-4 text-center">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: camp.metadata_json?.primaryColor || '#E10600' }}
                    >
                      <FileImage size={20} className="text-white" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-widest text-gray-600">
                      {camp.metadata_json?.headerTitle || 'Encarte'}
                    </span>
                  </div>

                  {/* Hover overlay com ações */}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                    <button
                      onClick={() => handleDelete(camp.id)}
                      className="w-11 h-11 bg-red-600 text-white rounded-full flex items-center justify-center hover:scale-110 transition-transform shadow-lg"
                      title="Excluir"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                <div className="p-4">
                  <p className="font-bold text-gray-900 text-sm">Encarte #{camp.id.slice(0, 8)}</p>
                  <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                    <div className="flex items-center gap-1 text-xs text-gray-400 font-bold">
                      <Calendar size={12} />
                      {new Date(camp.created_at).toLocaleDateString('pt-BR')}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-indigo-600 font-bold">
                      <Package size={12} />
                      {totalProdutos} produto{totalProdutos !== 1 ? 's' : ''}
                    </div>
                    <div className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] font-black rounded-full uppercase">
                      {headerStyle}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default History;
