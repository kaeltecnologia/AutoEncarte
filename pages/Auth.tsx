
import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { profileService } from '../services/profileService';
import { Segment } from '../types';

const Auth: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isLogin = location.pathname === '/login';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Demo request modal
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [demoNome, setDemoNome] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoTelefone, setDemoTelefone] = useState('');
  const [demoSegmento, setDemoSegmento] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoSent, setDemoSent] = useState(false);

  useEffect(() => {
    if (showDemoModal && segments.length === 0) {
      supabase.from('segments').select('*').order('name').then(({ data }) => {
        if (data) setSegments(data);
      });
    }
  }, [showDemoModal]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            throw new Error('E-mail ou senha incorretos.');
          }
          throw error;
        }
      } else {
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } }
        });
        if (error) throw error;

        if (data.session) {
          navigate('/');
          return;
        } else {
          const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
          if (signInError) {
            setError('Conta criada! Agora você pode fazer login.');
            navigate('/login');
            return;
          }
        }
      }
      localStorage.removeItem('autoencarte_demo_mode');
      localStorage.removeItem('autoencarte_admin_view');
      const profile = await profileService.getMyProfile();
      navigate(profile?.role === 'SUPERADMIN' ? '/admin' : '/');
    } catch (err: any) {
      setError(err.message || 'Erro na autenticação');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoNome.trim() || !demoEmail.trim()) return;
    setDemoLoading(true);
    try {
      const payload: any = {
        tipo: 'demo_request',
        nome: demoNome.trim(),
        email: demoEmail.trim(),
        status: 'pendente',
      };
      if (demoTelefone.trim()) payload.telefone = demoTelefone.trim();
      if (demoSegmento) payload.segment_id = demoSegmento;

      const { error } = await supabase.from('inbox_messages').insert(payload);
      if (error) throw new Error(error.message);
      setDemoSent(true);
    } catch (err: any) {
      alert('Erro ao enviar solicitação: ' + err.message);
    } finally {
      setDemoLoading(false);
    }
  };

  const closeDemoModal = () => {
    setShowDemoModal(false);
    setDemoSent(false);
    setDemoNome('');
    setDemoEmail('');
    setDemoTelefone('');
    setDemoSegmento('');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Demo Request Modal */}
      {showDemoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
          onClick={closeDemoModal}
        >
          <div
            className="w-full max-w-md rounded-2xl overflow-hidden"
            style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 24px 64px rgba(0,0,0,0.8)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#3B82F6,transparent)' }} />
            <div className="p-6">
              {demoSent ? (
                <div className="text-center py-8 space-y-4">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center mx-auto"
                    style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.4)' }}
                  >
                    <i className="fa-solid fa-check text-2xl text-green-400"></i>
                  </div>
                  <h2 className="text-lg font-black text-white">Solicitação Enviada!</h2>
                  <p className="text-sm text-slate-400 leading-relaxed">
                    Recebemos sua solicitação de acesso demo. Nossa equipe vai analisar e entrar em contato em breve.
                  </p>
                  <button
                    onClick={closeDemoModal}
                    className="px-6 py-2.5 rounded-xl text-sm font-black text-white"
                    style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)' }}
                  >
                    Fechar
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-6">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.4)' }}
                    >
                      <i className="fa-solid fa-flask text-blue-400"></i>
                    </div>
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-blue-400">Demonstração</p>
                      <h2 className="text-base font-black text-white">Solicitar Acesso Demo</h2>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                    Preencha o pré-cadastro abaixo. Nossa equipe entrará em contato para liberar o acesso de demonstração.
                  </p>
                  <form onSubmit={handleDemoRequest} className="space-y-3">
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-1">Nome *</label>
                      <input
                        required
                        type="text"
                        value={demoNome}
                        onChange={e => setDemoNome(e.target.value)}
                        placeholder="Seu nome completo"
                        className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none transition-colors"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'rgba(59,130,246,0.6)')}
                        onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-1">E-mail *</label>
                      <input
                        required
                        type="email"
                        value={demoEmail}
                        onChange={e => setDemoEmail(e.target.value)}
                        placeholder="seu@email.com"
                        className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none transition-colors"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'rgba(59,130,246,0.6)')}
                        onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-1">WhatsApp</label>
                      <input
                        type="tel"
                        value={demoTelefone}
                        onChange={e => setDemoTelefone(e.target.value)}
                        placeholder="(11) 99999-9999"
                        className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none transition-colors"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'rgba(59,130,246,0.6)')}
                        onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-1">Segmento do negócio</label>
                      <select
                        value={demoSegmento}
                        onChange={e => setDemoSegmento(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none transition-colors"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                      >
                        <option value="" style={{ background: '#0D1117' }}>Selecione um segmento</option>
                        {segments.map(s => (
                          <option key={s.id} value={s.id} style={{ background: '#0D1117' }}>{s.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <button
                        type="button"
                        onClick={closeDemoModal}
                        className="py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                        style={{ background: 'rgba(255,255,255,0.06)', color: '#64748B', border: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={demoLoading}
                        className="py-3 rounded-xl text-xs font-black uppercase tracking-widest text-white transition-all disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)' }}
                      >
                        {demoLoading ? 'Enviando...' : 'Solicitar'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Left Panel */}
      <div className="hidden md:flex md:w-1/2 bg-indigo-700 items-center justify-center p-12 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600 rounded-full -mr-32 -mt-32 opacity-50 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-800 rounded-full -ml-32 -mb-32 opacity-50 blur-3xl"></div>
        <div className="max-w-md relative z-10 text-center">
          <i className="fa-solid fa-shopping-cart text-6xl text-yellow-400 mb-8"></i>
          <h1 className="text-5xl font-black mb-6 leading-tight">Crie encartes em segundos.</h1>
          <p className="text-indigo-100 text-xl leading-relaxed">
            A ferramenta definitiva para supermercados que buscam agilidade e profissionalismo na divulgação de ofertas.
          </p>
        </div>
      </div>

      {/* Right Panel — Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-sm">
          <div className="md:hidden text-center mb-8">
            <h1 className="text-3xl font-extrabold text-indigo-700">AutoEncarte</h1>
          </div>

          <h2 className="text-3xl font-bold mb-2">{isLogin ? 'Bem-vindo de volta' : 'Crie sua conta'}</h2>
          <p className="text-gray-500 mb-8">{isLogin ? 'Entre para gerenciar seus encartes.' : 'Comece a gerar encartes profissionais hoje.'}</p>

          <form onSubmit={handleAuth} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 flex items-center gap-2">
                <i className="fa-solid fa-triangle-exclamation"></i>
                {error}
              </div>
            )}
            {!isLogin && (
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Nome Completo</label>
                <input
                  required
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  placeholder="Seu Nome"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">E-mail</label>
              <input
                required
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="seu@email.com"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Senha</label>
              <input
                required
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold shadow-lg hover:bg-indigo-700 active:transform active:scale-95 transition-all disabled:opacity-50"
            >
              {loading ? 'Aguarde...' : (isLogin ? 'Entrar' : 'Cadastrar agora')}
            </button>

            {isLogin && (
              <>
                <div className="relative flex items-center py-2">
                  <div className="flex-grow border-t border-gray-200"></div>
                  <span className="flex-shrink mx-4 text-gray-400 text-xs uppercase font-bold tracking-wider">Ou</span>
                  <div className="flex-grow border-t border-gray-200"></div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDemoModal(true)}
                  className="w-full bg-white text-gray-700 border border-gray-200 py-3 rounded-xl font-bold hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-flask text-indigo-500"></i>
                  Acesso de Demonstração
                </button>
              </>
            )}
          </form>

          <p className="mt-8 text-center text-gray-500">
            {isLogin ? 'Não tem uma conta?' : 'Já tem uma conta?'}{' '}
            <Link to={isLogin ? '/signup' : '/login'} className="text-indigo-600 font-bold hover:underline">
              {isLogin ? 'Cadastre-se' : 'Faça login'}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Auth;
