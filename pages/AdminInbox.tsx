import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { InboxMessage, Referral } from '../types';

type Tab = 'demo' | 'suporte' | 'referrals';

const STATUS_COLORS: Record<string, { bg: string; color: string; label: string }> = {
  pendente:  { bg: 'rgba(234,179,8,0.15)',  color: '#FCD34D', label: 'Pendente'  },
  aprovado:  { bg: 'rgba(34,197,94,0.15)',  color: '#4ADE80', label: 'Aprovado'  },
  rejeitado: { bg: 'rgba(239,68,68,0.15)',  color: '#F87171', label: 'Rejeitado' },
};

const AdminInbox: React.FC = () => {
  const [tab, setTab] = useState<Tab>('demo');
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);

  // Approve demo modal
  const [approvingMsg, setApprovingMsg] = useState<InboxMessage | null>(null);
  const [approveLoading, setApproveLoading] = useState(false);
  const [approvedResult, setApprovedResult] = useState<{ nome: string; email: string; tempPassword: string } | null>(null);

  useEffect(() => {
    loadData();
  }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'referrals') {
        const data = await adminService.listReferrals();
        setReferrals(data);
      } else {
        const tipo = tab === 'demo' ? 'demo_request' : 'suporte';
        const data = await adminService.listInboxMessages(tipo);
        setMessages(data);
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (msg: InboxMessage) => {
    setApprovingMsg(msg);
  };

  const confirmApprove = async () => {
    if (!approvingMsg) return;
    setApproveLoading(true);
    try {
      const result = await adminService.approveDemo(approvingMsg);
      setApprovedResult({ nome: approvingMsg.nome, email: approvingMsg.email, tempPassword: result.tempPassword });
      setMessages(prev => prev.map(m => m.id === approvingMsg.id ? { ...m, status: 'aprovado' } : m));
      setApprovingMsg(null);
    } catch (err: any) {
      alert('Erro ao aprovar: ' + err.message);
    } finally {
      setApproveLoading(false);
    }
  };

  const handleReject = async (id: string) => {
    if (!confirm('Rejeitar esta solicitação?')) return;
    try {
      await adminService.updateInboxStatus(id, 'rejeitado');
      setMessages(prev => prev.map(m => m.id === id ? { ...m, status: 'rejeitado' } : m));
    } catch (err: any) {
      alert('Erro: ' + err.message);
    }
  };

  const pending = messages.filter(m => m.status === 'pendente').length;

  const tabClass = (t: Tab) =>
    `px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${
      tab === t
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/40'
        : 'text-gray-400 hover:text-gray-700 hover:bg-gray-100'
    }`;

  return (
    <div className="space-y-6">
      {/* Approve confirm modal */}
      {approvingMsg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        >
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center">
                <i className="fa-solid fa-user-check text-green-600"></i>
              </div>
              <div>
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Confirmar ação</p>
                <h3 className="text-lg font-black text-gray-900">Aprovar acesso demo</h3>
              </div>
            </div>
            <p className="text-sm text-gray-600">
              Criar conta demo (24h) para <strong>{approvingMsg.nome}</strong> ({approvingMsg.email})?
              Uma senha temporária será gerada.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setApprovingMsg(null)}
                className="py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-gray-100 text-gray-500"
              >
                Cancelar
              </button>
              <button
                onClick={confirmApprove}
                disabled={approveLoading}
                className="py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-green-600 text-white disabled:opacity-50"
              >
                {approveLoading ? 'Criando...' : 'Aprovar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Approved result modal */}
      {approvedResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
        >
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full space-y-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fa-solid fa-check text-2xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-black text-gray-900 mb-2">Conta demo criada!</h3>
              <p className="text-sm text-gray-500 mb-4">Compartilhe as credenciais com o solicitante:</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm font-mono">
              <div><span className="text-gray-400 font-bold font-sans text-xs uppercase tracking-wide">E-mail:</span><br /><span className="text-gray-900 font-bold">{approvedResult.email}</span></div>
              <div><span className="text-gray-400 font-bold font-sans text-xs uppercase tracking-wide">Senha temp:</span><br /><span className="text-indigo-700 font-black text-lg">{approvedResult.tempPassword}</span></div>
              <div><span className="text-gray-400 font-bold font-sans text-xs uppercase tracking-wide">Validade:</span><br /><span className="text-orange-600 font-bold">24 horas</span></div>
            </div>
            <button
              onClick={() => setApprovedResult(null)}
              className="w-full py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-indigo-600 text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Caixa de Entrada</h1>
          <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">
            Solicitações demo e suporte dos usuários
          </p>
        </div>
        {pending > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-yellow-50 border border-yellow-200">
            <i className="fa-solid fa-circle-exclamation text-yellow-500"></i>
            <span className="text-sm font-black text-yellow-700">{pending} pendente{pending > 1 ? 's' : ''}</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        <button className={tabClass('demo')} onClick={() => setTab('demo')}>
          <i className="fa-solid fa-flask mr-1.5"></i> Demos
        </button>
        <button className={tabClass('suporte')} onClick={() => setTab('suporte')}>
          <i className="fa-solid fa-headset mr-1.5"></i> Suporte
        </button>
        <button className={tabClass('referrals')} onClick={() => setTab('referrals')}>
          <i className="fa-solid fa-user-plus mr-1.5"></i> Indicações
        </button>
        <button
          onClick={loadData}
          className="ml-auto px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border border-gray-200 text-gray-500 hover:bg-gray-50 transition-all"
        >
          <i className="fa-solid fa-rotate-right mr-1.5"></i> Atualizar
        </button>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <i className="fa-solid fa-spinner fa-spin text-2xl text-indigo-500"></i>
        </div>
      ) : tab === 'referrals' ? (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          {referrals.length === 0 ? (
            <div className="text-center py-16">
              <i className="fa-solid fa-user-plus text-4xl text-gray-200 mb-3"></i>
              <p className="text-gray-400 font-bold text-sm">Nenhuma indicação registrada</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr style={{ background: '#F9FAFB', borderBottom: '1px solid #F3F4F6' }}>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-gray-400">Quem Indicou</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-gray-400">Indicado</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-gray-400">WhatsApp</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-gray-400">Data</th>
                </tr>
              </thead>
              <tbody>
                {referrals.map(r => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-bold text-gray-800">{r.referrer_nome || '—'}</td>
                    <td className="px-6 py-4 text-sm font-bold text-gray-800">{r.indicado_nome}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{r.indicado_phone}</td>
                    <td className="px-6 py-4 text-xs text-gray-400">{new Date(r.created_at).toLocaleString('pt-BR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          {messages.length === 0 ? (
            <div className="text-center py-16">
              <i className="fa-solid fa-inbox text-4xl text-gray-200 mb-3"></i>
              <p className="text-gray-400 font-bold text-sm">Nenhuma mensagem</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {messages.map(msg => {
                const sc = STATUS_COLORS[msg.status] ?? STATUS_COLORS.pendente;
                return (
                  <div key={msg.id} className="px-6 py-5 hover:bg-gray-50 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-black text-gray-900">{msg.nome}</span>
                          <span
                            className="px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest"
                            style={{ background: sc.bg, color: sc.color }}
                          >
                            {sc.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mb-0.5">{msg.email}</p>
                        {msg.telefone && (
                          <p className="text-xs text-gray-400">
                            <i className="fa-brands fa-whatsapp text-green-500 mr-1"></i>
                            {msg.telefone}
                          </p>
                        )}
                        {msg.mensagem && (
                          <p className="text-sm text-gray-600 mt-2 bg-gray-50 rounded-lg px-3 py-2 leading-relaxed">
                            {msg.mensagem}
                          </p>
                        )}
                        <p className="text-[10px] text-gray-300 mt-2">
                          {new Date(msg.created_at).toLocaleString('pt-BR')}
                        </p>
                      </div>
                      {msg.status === 'pendente' && (
                        <div className="flex gap-2 flex-shrink-0">
                          {tab === 'demo' && (
                            <button
                              onClick={() => handleApprove(msg)}
                              className="px-3 py-2 rounded-xl text-xs font-black uppercase tracking-widest text-white transition-all"
                              style={{ background: 'linear-gradient(135deg,#065f46,#059669)' }}
                            >
                              <i className="fa-solid fa-check mr-1"></i> Aprovar
                            </button>
                          )}
                          <button
                            onClick={() => handleReject(msg.id)}
                            className="px-3 py-2 rounded-xl text-xs font-black uppercase tracking-widest text-red-500 border border-red-200 hover:bg-red-50 transition-all"
                          >
                            <i className="fa-solid fa-xmark mr-1"></i> Rejeitar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminInbox;
