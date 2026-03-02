import React, { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import { Aviso } from '../types';

const AdminNotices: React.FC = () => {
  const [notices, setNotices] = useState<Aviso[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [titulo, setTitulo] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [tipoExibicao, setTipoExibicao] = useState<'ALWAYS' | 'ONCE_A_DAY' | 'ONCE'>('ONCE');
  const [diasDuracao, setDiasDuracao] = useState(7);

  useEffect(() => {
    loadNotices();
  }, []);

  const loadNotices = async () => {
    setLoading(true);
    try {
      const data = await adminService.listNotices();
      setNotices(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminService.createNotice({
        titulo,
        mensagem,
        tipo_exibicao: tipoExibicao,
        dias_duracao: diasDuracao,
        ativo: true
      });
      alert('Aviso criado com sucesso!');
      setShowModal(false);
      loadNotices();
      resetForm();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const resetForm = () => {
    setTitulo('');
    setMensagem('');
    setTipoExibicao('ONCE');
    setDiasDuracao(7);
  };

  const toggleNotice = async (notice: Aviso) => {
    try {
      await adminService.toggleNotice(notice.id, !notice.ativo);
      loadNotices();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><i className="fa-solid fa-spinner fa-spin text-3xl text-indigo-600"></i></div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">Avisos Administrativos</h3>
        <button 
          onClick={() => setShowModal(true)}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all flex items-center gap-2"
        >
          <i className="fa-solid fa-plus"></i>
          Novo Aviso
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {notices.map((notice) => (
          <div key={notice.id} className={`bg-white p-6 rounded-3xl shadow-sm border ${notice.ativo ? 'border-gray-100' : 'border-gray-200 opacity-60'} transition-all`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h4 className="font-black text-gray-900 uppercase tracking-tight">{notice.titulo}</h4>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {notice.tipo_exibicao} • {notice.dias_duracao} dias
                </p>
              </div>
              <button 
                onClick={() => toggleNotice(notice)}
                className={`w-10 h-6 rounded-full relative transition-all ${notice.ativo ? 'bg-green-500' : 'bg-gray-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${notice.ativo ? 'right-1' : 'left-1'}`}></div>
              </button>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed mb-4">{notice.mensagem}</p>
            <div className="flex justify-between items-center pt-4 border-t border-gray-50">
              <span className="text-[10px] text-gray-400 font-bold uppercase">
                Criado em: {new Date(notice.created_at).toLocaleDateString('pt-BR')}
              </span>
              <button className="text-red-400 hover:text-red-600 transition-all">
                <i className="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>
        ))}
        {notices.length === 0 && (
          <div className="col-span-full py-20 text-center text-gray-400">
            <i className="fa-solid fa-bullhorn text-4xl mb-4 opacity-20"></i>
            <p className="font-bold uppercase text-xs tracking-widest">Nenhum aviso configurado</p>
          </div>
        )}
      </div>

      {/* Create Notice Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-black text-gray-900 uppercase tracking-tight">Novo Aviso Global</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <i className="fa-solid fa-times text-xl"></i>
              </button>
            </div>
            <form onSubmit={handleCreateNotice} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Título do Aviso</label>
                <input 
                  required
                  type="text" 
                  value={titulo}
                  onChange={e => setTitulo(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Ex: Manutenção Programada"
                />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Mensagem</label>
                <textarea 
                  required
                  rows={4}
                  value={mensagem}
                  onChange={e => setMensagem(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                  placeholder="Descreva o aviso para os usuários..."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Exibição</label>
                  <select 
                    value={tipoExibicao}
                    onChange={e => setTipoExibicao(e.target.value as any)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="ALWAYS">Sempre</option>
                    <option value="ONCE_A_DAY">Uma vez por dia</option>
                    <option value="ONCE">Uma única vez</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Duração (Dias)</label>
                  <input 
                    required
                    type="number" 
                    value={diasDuracao}
                    onChange={e => setDiasDuracao(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
              <button 
                type="submit"
                className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg hover:bg-indigo-700 transition-all mt-4"
              >
                Publicar Aviso
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminNotices;
