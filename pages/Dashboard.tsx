
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { productService } from '../services/productService';
import { generatorService } from '../services/generatorService';
import { Encarte } from '../types';
import { Plus, FileImage, Package, ChevronRight } from 'lucide-react';
import { usePlan } from '../context/PlanContext';

const PLAN_STYLES: Record<string, { gradient: string; badge: string }> = {
  start: { gradient: 'from-slate-700 to-slate-600', badge: 'bg-slate-500' },
  pro:   { gradient: 'from-blue-700 to-blue-500',   badge: 'bg-blue-500'  },
  max:   { gradient: 'from-purple-700 to-purple-500',badge: 'bg-purple-500'},
};

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({ products: 0, campaigns: 0, encartesMes: 0 });
  const [recentCampaigns, setRecentCampaigns] = useState<Encarte[]>([]);
  const [user, setUser] = useState<any>(null);
  const { plan, limit } = usePlan();

  useEffect(() => {
    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUser(user);

      try {
        const [{ count, data: products }, campaigns] = await Promise.all([
          productService.listUserProducts(user.id),
          generatorService.listEncartes(user.id),
        ]);
        const now = new Date();
        const encartesMes = campaigns.filter(e => {
          const d = new Date(e.created_at);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        }).length;
        setStats({ products: count || products.length, campaigns: campaigns.length, encartesMes });
        setRecentCampaigns(campaigns.slice(0, 3));
      } catch (err) {
        console.error('Dashboard error:', err);
      }
    };
    fetchData();
  }, []);

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'usuário';

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Bem-vindo, {userName}!</h1>
        <p className="text-gray-600 mt-2">Aqui está o resumo do seu AutoEncarte hoje.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-5">
          <div className="w-14 h-14 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
            <Package size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Produtos Cadastrados</p>
            <p className="text-3xl font-extrabold">{stats.products}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center gap-5">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
            <FileImage size={24} />
          </div>
          <div>
            <p className="text-sm text-gray-500 font-medium">Encartes Gerados</p>
            <p className="text-3xl font-extrabold">{stats.campaigns}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <Link
            to="/generate"
            className="w-full h-full min-h-[80px] flex flex-col items-center justify-center gap-2 text-indigo-600 hover:bg-indigo-50 rounded-lg border-2 border-dashed border-indigo-200 transition-all"
          >
            <Plus size={24} />
            <span className="font-bold">Novo Encarte</span>
          </Link>
        </div>
      </div>

      {/* Card do plano */}
      {plan && (
        <div className={`bg-gradient-to-r ${PLAN_STYLES[plan.id]?.gradient ?? 'from-slate-700 to-slate-600'} rounded-xl p-5 text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-widest opacity-70">Seu plano atual</p>
              <h2 className="text-2xl font-black mt-0.5">AutoEncarte {plan.name}</h2>
              <p className="text-sm opacity-70 mt-1">{plan.description}</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-black">R$ {plan.price.toFixed(2)}</p>
              <p className="text-xs opacity-60">/mês</p>
            </div>
          </div>
          {limit('encarte_limit') !== -1 && (
            <div className="mt-4">
              <div className="flex justify-between text-xs font-bold opacity-80 mb-1">
                <span>Encartes este mês</span>
                <span>{stats.encartesMes} / {limit('encarte_limit')}</span>
              </div>
              <div className="h-1.5 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all"
                  style={{ width: `${Math.min(100, (stats.encartesMes / limit('encarte_limit')) * 100)}%` }}
                />
              </div>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            {plan.format_square && <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">Feed</span>}
            {plan.format_story && <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">Story</span>}
            {plan.bulk_dispatch && <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">Disparo em massa</span>}
            {plan.scheduling && <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">Agendamento</span>}
            {plan.segmentation && <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">Segmentação</span>}
            {limit('encarte_limit') === -1 && <span className="text-[10px] font-black bg-white/20 px-2 py-0.5 rounded-full">Encartes ilimitados</span>}
          </div>
        </div>
      )}

      <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-xl font-bold">Atividade Recente</h2>
          <Link to="/history" className="text-indigo-600 text-sm font-semibold hover:underline flex items-center gap-1">
            Ver tudo <ChevronRight size={14} />
          </Link>
        </div>
        <div className="divide-y divide-gray-100">
          {recentCampaigns.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              Nenhum encarte gerado ainda. Comece criando um agora!
            </div>
          ) : (
            recentCampaigns.map((camp) => {
              const totalProdutos =
                (camp.metadata_json?.highlightProducts?.length || 0) +
                (camp.metadata_json?.secondaryProducts?.length || 0);
              return (
                <div key={camp.id} className="p-6 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-16 bg-gray-100 rounded shadow-sm flex items-center justify-center">
                      <FileImage size={20} className="text-gray-400" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-800">Encarte #{camp.id.slice(0, 8)}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(camp.created_at).toLocaleDateString('pt-BR')} &middot; {totalProdutos} produto{totalProdutos !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/history"
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg text-sm font-bold hover:bg-indigo-100 transition-colors"
                  >
                    Ver histórico
                  </Link>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
