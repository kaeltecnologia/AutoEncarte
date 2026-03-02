import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminService } from '../services/adminService';
import { UserProfile, UserStatus, Segment, Plan, PlanId } from '../types';
import { supabase, supabaseAdmin } from '../lib/supabase';
import { planService } from '../services/planService';

// ─── Tipos ────────────────────────────────────────────────────────
interface UserReport {
  encartes_total: number;
  encartes_mes: number;
  produtos: number;
  campanhas: number;
  instancia_wa: string | null;
  wa_conectado: boolean;
}

interface EditForm {
  nome: string;
  status: UserStatus;
  plan_id: PlanId | '';
  mensalidade_valor: number;
  segment_id: string;
  new_password: string;
}

// ─── Constantes ───────────────────────────────────────────────────
const PLAN_BADGES: Record<PlanId, { label: string; bg: string; text: string }> = {
  start: { label: 'Start', bg: 'bg-slate-100', text: 'text-slate-600' },
  pro:   { label: 'Pro',   bg: 'bg-blue-100',  text: 'text-blue-700'  },
  max:   { label: 'Max',   bg: 'bg-purple-100',text: 'text-purple-700'},
};

const STATUS_OPTIONS: { value: UserStatus; label: string; color: string; bg: string }[] = [
  { value: 'ATIVO',     label: 'Ativo',     color: 'text-green-700',  bg: 'bg-green-100 border-green-300'  },
  { value: 'PAUSADO',   label: 'Pausado',   color: 'text-yellow-700', bg: 'bg-yellow-100 border-yellow-300' },
  { value: 'CANCELADO', label: 'Cancelado', color: 'text-red-700',    bg: 'bg-red-100 border-red-300'      },
];

// ─── Componente ───────────────────────────────────────────────────
const AdminUsers: React.FC = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Novo Cliente
  const [showModal, setShowModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newNome, setNewNome] = useState('');
  const [newMensalidade, setNewMensalidade] = useState(0);
  const [newSegmentId, setNewSegmentId] = useState('');
  const [newPlanId, setNewPlanId] = useState<PlanId | ''>('');

  // Modal Detalhe do Cliente (relatório + edição)
  const [detailUser, setDetailUser] = useState<UserProfile | null>(null);
  const [detailTab, setDetailTab] = useState<'report' | 'edit'>('report');
  const [report, setReport] = useState<UserReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const [editForm, setEditForm] = useState<EditForm>({
    nome: '', status: 'ATIVO', plan_id: '', mensalidade_valor: 0, segment_id: '', new_password: '',
  });
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // ── Carregar dados ─────────────────────────────────────────────
  useEffect(() => {
    loadUsers();
    supabaseAdmin.from('segments').select('*').order('name').then(({ data }) => setSegments(data || []));
    supabaseAdmin.from('plans').select('*').order('price').then(({ data }) => {
      setPlans(data && data.length > 0 ? (data as Plan[]) : planService.getDefaultPlans());
    });
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await adminService.listUsers();
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ── Criar cliente ──────────────────────────────────────────────
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data, error } = await supabaseAdmin.auth.admin.createUser({
        email: newEmail, password: newPassword, email_confirm: true,
        user_metadata: { full_name: newNome },
      });
      if (error) throw error;

      if (data.user) {
        const { error: upsertErr } = await supabaseAdmin.from('users').upsert({
          id: data.user.id, email: newEmail, nome: newNome,
          mensalidade_valor: newMensalidade, status: 'ATIVO', role: 'USER',
          segment_id: newSegmentId || null, plan_id: newPlanId || null,
        }, { onConflict: 'id' });
        if (upsertErr) throw new Error(upsertErr.message);
      }

      alert('Cliente criado com sucesso!');
      setShowModal(false);
      resetNewForm();
      loadUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const resetNewForm = () => {
    setNewEmail(''); setNewPassword(''); setNewNome('');
    setNewMensalidade(0); setNewSegmentId(''); setNewPlanId('');
  };

  // ── Abrir modal de detalhe ─────────────────────────────────────
  const openDetail = (user: UserProfile, tab: 'report' | 'edit') => {
    setDetailUser(user);
    setDetailTab(tab);
    setReport(null);
    setReportError('');
    setSaveSuccess(false);
    setEditForm({
      nome: user.nome || '',
      status: user.status,
      plan_id: user.plan_id ?? '',
      mensalidade_valor: user.mensalidade_valor,
      segment_id: user.segment_id ?? '',
      new_password: '',
    });
    if (tab === 'report') loadReport(user);
  };

  const closeDetail = () => {
    setDetailUser(null);
    setReport(null);
    setReportError('');
    setSaveSuccess(false);
  };

  // ── Carregar relatório ─────────────────────────────────────────
  const loadReport = async (user: UserProfile) => {
    setReportLoading(true);
    try {
      const now = new Date();
      const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const safeCount = async (q: any): Promise<number> => {
        try { const { count, error } = await q; return error ? 0 : (count ?? 0); } catch { return 0; }
      };
      const [encartesTotal, encartesMes, produtos, campanhas] = await Promise.all([
        safeCount(supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).eq('user_id', user.id)),
        safeCount(supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', firstOfMonth)),
        safeCount(supabaseAdmin.from('user_products').select('*', { count: 'exact', head: true }).eq('user_id', user.id)),
        safeCount(supabaseAdmin.from('whatsapp_campaigns').select('*', { count: 'exact', head: true }).eq('user_id', user.id)),
      ]);
      let instancia_wa: string | null = null;
      let wa_conectado = false;
      try {
        const { data: waData } = await supabaseAdmin.from('whatsapp_instances')
          .select('instance_name, is_connected').eq('user_id', user.id).maybeSingle();
        if (waData) { instancia_wa = waData.instance_name; wa_conectado = waData.is_connected; }
      } catch { /* tabela pode não existir */ }
      setReport({ encartes_total: encartesTotal, encartes_mes: encartesMes, produtos, campanhas, instancia_wa, wa_conectado });
    } catch (err: any) {
      setReportError(err.message || 'Erro ao carregar relatório');
    } finally {
      setReportLoading(false);
    }
  };

  // ── Salvar edições do cliente ──────────────────────────────────
  const handleSaveEdit = async () => {
    if (!detailUser) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const updates: Record<string, any> = {
        nome: editForm.nome.trim(),
        status: editForm.status,
        plan_id: editForm.plan_id || null,
        mensalidade_valor: editForm.mensalidade_valor,
        segment_id: editForm.segment_id || null,
      };

      const { error } = await supabaseAdmin.from('users').update(updates).eq('id', detailUser.id);
      if (error) throw new Error(error.message);

      // Troca senha se preenchida
      if (editForm.new_password.trim().length >= 6) {
        const { error: pwErr } = await supabaseAdmin.auth.admin.updateUserById(detailUser.id, {
          password: editForm.new_password.trim(),
        });
        if (pwErr) throw new Error('Dados salvos, mas erro na senha: ' + pwErr.message);
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);

      // Atualiza o usuário local no state sem precisar recarregar tudo
      setUsers(prev => prev.map(u => u.id === detailUser.id
        ? { ...u, ...updates, plan_id: editForm.plan_id as PlanId | undefined }
        : u
      ));
      setDetailUser(prev => prev ? { ...prev, ...updates, plan_id: editForm.plan_id as PlanId | undefined } : null);
    } catch (err: any) {
      alert('Erro ao salvar: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // ── Excluir cliente ────────────────────────────────────────────
  const handleDeleteUser = async (user: UserProfile) => {
    if (!confirm(`Excluir permanentemente a conta de ${user.nome || user.email}? Esta ação não pode ser desfeita.`)) return;
    try {
      await supabaseAdmin.from('users').delete().eq('id', user.id);
      await supabaseAdmin.auth.admin.deleteUser(user.id);
      setUsers(prev => prev.filter(u => u.id !== user.id));
      if (detailUser?.id === user.id) closeDetail();
    } catch (err: any) {
      alert('Erro ao excluir: ' + err.message);
    }
  };

  // ── Acessar conta do cliente ───────────────────────────────────
  const accessAccount = (user: UserProfile) => {
    localStorage.setItem('autoencarte_admin_view', JSON.stringify({
      userId: user.id, nome: user.nome || user.email, email: user.email,
      status: user.status, role: user.role, mensalidade_valor: user.mensalidade_valor,
      plan_id: user.plan_id, created_at: user.created_at,
    }));
    navigate('/');
  };

  const getStatusColor = (status: UserStatus) => {
    if (status === 'ATIVO') return 'bg-green-100 text-green-700 border-green-200';
    if (status === 'PAUSADO') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    return 'bg-red-100 text-red-700 border-red-200';
  };

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-600" />
    </div>
  );

  return (
    <div className="space-y-6">

      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">Gestão de Clientes</h3>
          <p className="text-xs text-gray-400 mt-0.5">{users.length} cliente{users.length !== 1 ? 's' : ''} cadastrado{users.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all flex items-center gap-2"
        >
          <i className="fa-solid fa-plus" /> Novo Cliente
        </button>
      </div>

      {/* ── Tabela ─────────────────────────────────────────────── */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cliente</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Segmento</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Plano</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Mensalidade</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Cadastro</th>
              <th className="px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {users.map(user => (
              <tr key={user.id} className="hover:bg-gray-50/50 transition-all">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                      {user.nome?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{user.nome || 'Sem nome'}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  {user.segment_id ? (
                    <span className="px-2 py-1 rounded-lg text-[10px] font-black bg-indigo-50 text-indigo-600">
                      {segments.find(s => s.id === user.segment_id)?.name || '—'}
                    </span>
                  ) : <span className="text-xs text-gray-300">—</span>}
                </td>
                <td className="px-6 py-4">
                  {user.plan_id ? (
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-black ${PLAN_BADGES[user.plan_id].bg} ${PLAN_BADGES[user.plan_id].text}`}>
                      {PLAN_BADGES[user.plan_id].label}
                    </span>
                  ) : <span className="text-xs text-gray-300">—</span>}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black border ${getStatusColor(user.status)}`}>
                    {user.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <p className="font-bold text-gray-700">R$ {Number(user.mensalidade_valor).toFixed(2)}</p>
                </td>
                <td className="px-6 py-4">
                  <p className="text-xs text-gray-500">{new Date(user.created_at).toLocaleDateString('pt-BR')}</p>
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1.5">
                    <button
                      onClick={() => openDetail(user, 'edit')}
                      className="px-3 py-1.5 text-xs font-bold bg-gray-50 text-gray-600 hover:bg-gray-100 rounded-lg transition-all"
                      title="Editar conta"
                    >
                      <i className="fa-solid fa-pen-to-square mr-1.5" />Editar
                    </button>
                    <button
                      onClick={() => openDetail(user, 'report')}
                      className="px-3 py-1.5 text-xs font-bold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-all"
                      title="Ver relatório"
                    >
                      <i className="fa-solid fa-chart-bar mr-1.5" />Relatório
                    </button>
                    <button
                      onClick={() => accessAccount(user)}
                      className="px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-all"
                      title="Acessar conta"
                    >
                      <i className="fa-solid fa-arrow-right-to-bracket mr-1.5" />Acessar
                    </button>
                    <button
                      onClick={() => handleDeleteUser(user)}
                      className="p-2 text-gray-300 hover:text-red-500 transition-all"
                      title="Excluir cliente"
                    >
                      <i className="fa-solid fa-trash-can text-xs" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ══════════════════════════════════════════════════════════
          Modal — Novo Cliente
         ══════════════════════════════════════════════════════════ */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center flex-shrink-0">
              <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">Novo Cliente</h3>
              <button onClick={() => { setShowModal(false); resetNewForm(); }} className="text-gray-400 hover:text-gray-600">
                <i className="fa-solid fa-times text-xl" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="p-6 space-y-4 overflow-y-auto">
              {[
                { label: 'Nome Completo', value: newNome, setter: setNewNome, type: 'text', placeholder: 'Ex: Supermercado Silva' },
                { label: 'E-mail', value: newEmail, setter: setNewEmail, type: 'email', placeholder: 'cliente@email.com' },
                { label: 'Senha Inicial', value: newPassword, setter: setNewPassword, type: 'password', placeholder: '••••••••' },
              ].map(f => (
                <div key={f.label}>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">{f.label}</label>
                  <input required type={f.type} value={f.value} onChange={e => f.setter(e.target.value)}
                    placeholder={f.placeholder}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Valor Mensalidade (R$)</label>
                <input required type="number" step="0.01" value={newMensalidade}
                  onChange={e => setNewMensalidade(Number(e.target.value))} placeholder="0.00"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Segmento do Negócio</label>
                <select value={newSegmentId} onChange={e => setNewSegmentId(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold text-gray-700">
                  <option value="">Selecione o segmento...</option>
                  {segments.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Plano de Assinatura</label>
                <div className="grid grid-cols-3 gap-2">
                  {plans.map(p => {
                    const sel = newPlanId === p.id;
                    return (
                      <button key={p.id} type="button" onClick={() => setNewPlanId(sel ? '' : p.id as PlanId)}
                        className={`py-2.5 rounded-xl text-center transition-all border ${sel ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-300'}`}>
                        <p className="text-[10px] font-black uppercase">{p.name}</p>
                        <p className="text-[9px] mt-0.5 opacity-70">R$ {p.price.toFixed(2)}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
              <button type="submit" className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all">
                Criar Cliente
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          Modal — Detalhe do Cliente (Relatório + Editar)
         ══════════════════════════════════════════════════════════ */}
      {detailUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">

            {/* Header */}
            <div className="p-5 border-b border-gray-100 flex items-center gap-4 flex-shrink-0">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 flex items-center justify-center text-indigo-600 font-black text-lg flex-shrink-0">
                {detailUser.nome?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-black text-gray-900 truncate">{detailUser.nome || 'Sem nome'}</h3>
                <p className="text-xs text-gray-400 truncate">{detailUser.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => accessAccount(detailUser)}
                  className="px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-lg transition-all flex items-center gap-1.5"
                >
                  <i className="fa-solid fa-arrow-right-to-bracket" />Acessar
                </button>
                <button onClick={closeDetail} className="p-2 text-gray-400 hover:text-gray-600">
                  <i className="fa-solid fa-times text-lg" />
                </button>
              </div>
            </div>

            {/* Abas */}
            <div className="flex border-b border-gray-100 flex-shrink-0">
              {(['edit', 'report'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => {
                    setDetailTab(tab);
                    if (tab === 'report' && !report && !reportLoading) loadReport(detailUser);
                  }}
                  className={`flex-1 py-3 text-[11px] font-black uppercase tracking-widest transition-all border-b-2 ${
                    detailTab === tab
                      ? 'border-indigo-600 text-indigo-600'
                      : 'border-transparent text-gray-400 hover:text-gray-600'
                  }`}
                >
                  {tab === 'edit' ? <><i className="fa-solid fa-pen-to-square mr-1.5" />Editar Conta</> : <><i className="fa-solid fa-chart-bar mr-1.5" />Relatório</>}
                </button>
              ))}
            </div>

            {/* ── Aba Editar ─────────────────────────────────── */}
            {detailTab === 'edit' && (
              <div className="overflow-y-auto p-6 space-y-5">

                {/* Nome */}
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Nome</label>
                  <input
                    type="text"
                    value={editForm.nome}
                    onChange={e => setEditForm(f => ({ ...f, nome: e.target.value }))}
                    placeholder="Nome do cliente"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-gray-800"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Status da Conta</label>
                  <div className="grid grid-cols-3 gap-2">
                    {STATUS_OPTIONS.map(s => (
                      <button
                        key={s.value}
                        type="button"
                        onClick={() => setEditForm(f => ({ ...f, status: s.value }))}
                        className={`py-2.5 rounded-xl text-center text-[10px] font-black uppercase tracking-wide border transition-all ${
                          editForm.status === s.value ? s.bg + ' ' + s.color : 'bg-gray-50 border-gray-200 text-gray-400 hover:border-gray-300'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Plano */}
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Plano de Assinatura</label>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditForm(f => ({ ...f, plan_id: '' }))}
                      className={`py-2.5 rounded-xl text-center text-[10px] font-black uppercase border transition-all ${
                        editForm.plan_id === '' ? 'bg-gray-200 border-gray-400 text-gray-700' : 'bg-gray-50 border-gray-200 text-gray-400'
                      }`}
                    >
                      Nenhum
                    </button>
                    {plans.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setEditForm(f => ({ ...f, plan_id: p.id as PlanId }))}
                        className={`py-2.5 rounded-xl text-center transition-all border ${
                          editForm.plan_id === p.id
                            ? 'bg-indigo-600 border-indigo-500 text-white'
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:border-indigo-300'
                        }`}
                      >
                        <p className="text-[10px] font-black uppercase">{p.name}</p>
                        <p className="text-[9px] mt-0.5 opacity-70">R$ {p.price.toFixed(2)}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Mensalidade */}
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Valor Mensalidade (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editForm.mensalidade_valor}
                    onChange={e => setEditForm(f => ({ ...f, mensalidade_valor: Number(e.target.value) }))}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 font-bold text-gray-800"
                  />
                </div>

                {/* Segmento */}
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Segmento do Negócio</label>
                  <select
                    value={editForm.segment_id}
                    onChange={e => setEditForm(f => ({ ...f, segment_id: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 text-sm font-bold text-gray-700"
                  >
                    <option value="">Sem segmento</option>
                    {segments.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>

                {/* Nova senha */}
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                    Nova Senha <span className="normal-case font-bold text-gray-300">(deixe em branco para manter)</span>
                  </label>
                  <input
                    type="password"
                    value={editForm.new_password}
                    onChange={e => setEditForm(f => ({ ...f, new_password: e.target.value }))}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Botões */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleDeleteUser(detailUser)}
                    className="py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border border-red-200 text-red-400 hover:bg-red-50 transition-all"
                  >
                    <i className="fa-solid fa-trash-can mr-1.5" />Excluir Conta
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    disabled={saving}
                    className={`py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50 ${
                      saveSuccess
                        ? 'bg-green-600 text-white'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700'
                    }`}
                  >
                    {saving
                      ? <><i className="fa-solid fa-spinner fa-spin mr-1.5" />Salvando...</>
                      : saveSuccess
                        ? <><i className="fa-solid fa-check mr-1.5" />Salvo!</>
                        : <><i className="fa-solid fa-floppy-disk mr-1.5" />Salvar Alterações</>
                    }
                  </button>
                </div>
              </div>
            )}

            {/* ── Aba Relatório ──────────────────────────────── */}
            {detailTab === 'report' && (
              <div className="overflow-y-auto p-6">
                {reportLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-400" />
                    <p className="text-sm text-gray-400">Carregando dados...</p>
                  </div>
                ) : reportError ? (
                  <div className="text-center py-8">
                    <p className="text-red-500 text-sm">{reportError}</p>
                  </div>
                ) : report ? (
                  <div className="space-y-4">
                    {/* Status + Plano + Mensalidade */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-gray-50 rounded-2xl p-4">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Status</p>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${getStatusColor(detailUser.status)}`}>
                          {detailUser.status}
                        </span>
                      </div>
                      <div className="bg-gray-50 rounded-2xl p-4">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Plano</p>
                        {detailUser.plan_id ? (
                          <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${PLAN_BADGES[detailUser.plan_id].bg} ${PLAN_BADGES[detailUser.plan_id].text}`}>
                            {PLAN_BADGES[detailUser.plan_id].label}
                          </span>
                        ) : <span className="text-xs text-gray-300">—</span>}
                      </div>
                      <div className="bg-gray-50 rounded-2xl p-4">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Mensalidade</p>
                        <p className="font-black text-gray-900 text-sm">R$ {Number(detailUser.mensalidade_valor).toFixed(2)}</p>
                      </div>
                    </div>

                    {/* Encartes */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-indigo-50 rounded-2xl p-4">
                        <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Encartes Total</p>
                        <p className="text-3xl font-black text-indigo-700">{report.encartes_total}</p>
                      </div>
                      <div className="bg-indigo-50 rounded-2xl p-4">
                        <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-1">Encartes Este Mês</p>
                        <p className="text-3xl font-black text-indigo-700">{report.encartes_mes}</p>
                      </div>
                    </div>

                    {/* Produtos + Campanhas */}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gray-50 rounded-2xl p-4">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Produtos</p>
                        <p className="text-3xl font-black text-gray-700">{report.produtos}</p>
                      </div>
                      <div className="bg-gray-50 rounded-2xl p-4">
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Campanhas WA</p>
                        <p className="text-3xl font-black text-gray-700">{report.campanhas}</p>
                      </div>
                    </div>

                    {/* WhatsApp */}
                    <div className={`rounded-2xl p-4 flex items-center justify-between ${
                      report.instancia_wa ? (report.wa_conectado ? 'bg-green-50' : 'bg-yellow-50') : 'bg-gray-50'
                    }`}>
                      <div>
                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">WhatsApp</p>
                        <p className="text-sm font-bold text-gray-700">{report.instancia_wa || 'Sem instância'}</p>
                      </div>
                      {report.instancia_wa && (
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black border ${
                          report.wa_conectado
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : 'bg-yellow-100 text-yellow-700 border-yellow-200'
                        }`}>
                          {report.wa_conectado ? 'Conectado' : 'Desconectado'}
                        </span>
                      )}
                    </div>

                    <p className="text-center text-xs text-gray-400">
                      Cliente desde {new Date(detailUser.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                ) : null}
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
