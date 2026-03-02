import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { whatsappService } from '../services/whatsappService';

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Evolution API global config
  const [apiUrl, setApiUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [savingApi, setSavingApi] = useState(false);
  const [apiSaved, setApiSaved] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    loadStats();
    whatsappService.getSystemConfig().then(cfg => {
      if (cfg) { setApiUrl(cfg.apiUrl); setApiKey(cfg.apiKey); }
    });
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const data = await adminService.getDashboardStats();
      setStats(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const saveApiConfig = async () => {
    if (!apiUrl.trim() || !apiKey.trim()) { alert('Preencha a URL e a chave da API.'); return; }
    setSavingApi(true);
    setTestResult(null);
    try {
      await whatsappService.setSystemConfig(apiUrl.trim(), apiKey.trim());
      setApiSaved(true);
      setTimeout(() => setApiSaved(false), 3000);
    } catch (err: any) {
      alert(`Erro ao salvar: ${err.message}`);
    } finally {
      setSavingApi(false);
    }
  };

  const testApiConfig = async () => {
    if (!apiUrl.trim() || !apiKey.trim()) { alert('Preencha a URL e a chave antes de testar.'); return; }
    setTestingApi(true);
    setTestResult(null);
    try {
      const res = await fetch(`${apiUrl.trim()}/instance/fetchInstances`, {
        headers: { apikey: apiKey.trim() },
      });
      if (res.ok) {
        const data = await res.json().catch(() => []);
        const count = Array.isArray(data) ? data.length : '?';
        setTestResult({ ok: true, msg: `✓ Conectado! ${count} instância(s) encontrada(s).` });
      } else {
        const body = await res.text().catch(() => `HTTP ${res.status}`);
        setTestResult({ ok: false, msg: `Erro ${res.status}: ${body.slice(0, 200)}` });
      }
    } catch (err: any) {
      setTestResult({ ok: false, msg: `Falha de rede: ${err.message}` });
    } finally {
      setTestingApi(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-600"></i></div>;

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center text-green-600">
              <i className="fa-solid fa-dollar-sign text-xl"></i>
            </div>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Receita Mensal</span>
          </div>
          <h3 className="text-3xl font-black text-gray-900">R$ {stats.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h3>
          <p className="text-xs text-gray-400 mt-2 font-bold uppercase">Baseado em clientes ativos</p>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
              <i className="fa-solid fa-users text-xl"></i>
            </div>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Clientes</span>
          </div>
          <h3 className="text-3xl font-black text-gray-900">{stats.users.total}</h3>
          <div className="flex gap-2 mt-2">
            <span className="text-[10px] font-bold text-green-600 bg-green-50 px-1.5 py-0.5 rounded">{stats.users.active} Ativos</span>
            <span className="text-[10px] font-bold text-yellow-600 bg-yellow-50 px-1.5 py-0.5 rounded">{stats.users.paused} Pausados</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
              <i className="fa-solid fa-file-invoice text-xl"></i>
            </div>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Encartes Hoje</span>
          </div>
          <h3 className="text-3xl font-black text-gray-900">{stats.flyers.today}</h3>
          <p className="text-xs text-gray-400 mt-2 font-bold uppercase">Ontem: {stats.flyers.yesterday}</p>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600">
              <i className="fa-solid fa-layer-group text-xl"></i>
            </div>
            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Total Geral</span>
          </div>
          <h3 className="text-3xl font-black text-gray-900">{stats.flyers.total}</h3>
          <p className="text-xs text-gray-400 mt-2 font-bold uppercase">Encartes gerados</p>
        </div>
      </div>

      {/* Detailed Flyer Stats */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
        <h3 className="text-xl font-black text-gray-900 mb-6 uppercase tracking-tight">Desempenho de Geração</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Hoje', val: stats.flyers.today },
            { label: 'Ontem', val: stats.flyers.yesterday },
            { label: '3 Dias', val: stats.flyers.last3Days },
            { label: '7 Dias', val: stats.flyers.last7Days },
            { label: '15 Dias', val: stats.flyers.last15Days },
            { label: '30 Dias', val: stats.flyers.last30Days },
          ].map((item) => (
            <div key={item.label} className="p-4 bg-gray-50 rounded-2xl border border-gray-100 text-center">
              <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1">{item.label}</span>
              <span className="text-2xl font-black text-gray-800">{item.val}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Actions */}
        <div className="bg-indigo-900 p-8 rounded-3xl text-white relative overflow-hidden">
          <div className="relative z-10">
            <h3 className="text-2xl font-black mb-4">Acesso Rápido</h3>
            <p className="text-indigo-200 mb-8 max-w-xs">Gerencie seus clientes e mantenha a comunicação ativa com avisos globais.</p>
            <div className="flex gap-4">
              <button className="px-6 py-3 bg-white text-indigo-900 rounded-xl font-bold shadow-lg hover:bg-indigo-50 transition-all">
                Novo Cliente
              </button>
              <button className="px-6 py-3 bg-indigo-800 text-white rounded-xl font-bold border border-indigo-700 hover:bg-indigo-700 transition-all">
                Criar Aviso
              </button>
            </div>
          </div>
          <i className="fa-solid fa-rocket text-9xl absolute -right-8 -bottom-8 text-indigo-800 opacity-50 rotate-12"></i>
        </div>

        {/* Evolution API Config */}
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
              <i className="fa-brands fa-whatsapp text-green-600 text-xl"></i>
            </div>
            <div>
              <h3 className="text-lg font-black text-gray-900 uppercase tracking-tight">Evolution API</h3>
              <p className="text-xs text-gray-400 font-bold uppercase">Configuração global — compartilhada com todos os usuários</p>
            </div>
          </div>
          <div className="space-y-4">
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">URL da API</label>
              <input
                type="text"
                value={apiUrl}
                onChange={e => setApiUrl(e.target.value)}
                placeholder="https://api.seuservidor.com"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-800 outline-none focus:border-indigo-400 transition-colors"
              />
            </div>
            <div>
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block mb-1.5">API Key (Global)</label>
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sua-chave-secreta"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm font-bold text-gray-800 outline-none focus:border-indigo-400 transition-colors"
              />
            </div>
            <p className="text-[10px] text-gray-400 font-bold uppercase">
              Cada usuário receberá uma instância criada automaticamente (ae_xxxxxxxx)
            </p>

            {/* Resultado do teste */}
            {testResult && (
              <div
                className="px-4 py-3 rounded-xl text-xs font-bold"
                style={{
                  background: testResult.ok ? '#f0fdf4' : '#fef2f2',
                  color: testResult.ok ? '#15803d' : '#dc2626',
                  border: `1px solid ${testResult.ok ? '#bbf7d0' : '#fecaca'}`,
                }}
              >
                {testResult.msg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={testApiConfig}
                disabled={testingApi || savingApi}
                className="py-3 rounded-xl font-black text-sm uppercase tracking-wide transition-all disabled:opacity-50 border border-gray-200"
                style={{ color: '#374151' }}
              >
                {testingApi ? 'Testando...' : 'Testar API'}
              </button>
              <button
                onClick={saveApiConfig}
                disabled={savingApi || testingApi}
                className="py-3 rounded-xl font-black text-sm uppercase tracking-wide transition-all disabled:opacity-50"
                style={{
                  background: apiSaved
                    ? 'linear-gradient(135deg,#065f46,#059669)'
                    : 'linear-gradient(135deg,#1d4ed8,#3b82f6)',
                  color: '#fff'
                }}
              >
                {savingApi ? 'Salvando...' : apiSaved ? '✓ Salvo!' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
