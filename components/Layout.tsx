
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { profileService } from '../services/profileService';
import { adminService } from '../services/adminService';
import { whatsappService } from '../services/whatsappService';
import { UserProfile } from '../types';
import NoticeBanner from './NoticeBanner';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  // Admin view mode
  const adminViewRaw = localStorage.getItem('autoencarte_admin_view');
  const adminView = adminViewRaw ? JSON.parse(adminViewRaw) as { userId: string; nome: string; email: string } : null;

  // Indicar Amigo popup
  const [showReferral, setShowReferral] = useState(false);
  const [refNome, setRefNome] = useState('');
  const [refPhone, setRefPhone] = useState('');
  const [refLoading, setRefLoading] = useState(false);
  const [refSent, setRefSent] = useState(false);

  // Suporte popup
  const [showSupport, setShowSupport] = useState(false);
  const [supMsg, setSupMsg] = useState('');
  const [supLoading, setSupLoading] = useState(false);
  const [supSent, setSupSent] = useState(false);

  const exitAdminView = () => {
    localStorage.removeItem('autoencarte_admin_view');
    navigate('/admin/users');
  };

  useEffect(() => {
    profileService.getMyProfile().then(setProfile);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('autoencarte_demo_mode');
    localStorage.removeItem('autoencarte_admin_view');
    navigate('/login');
  };

  const handleReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refNome.trim() || !refPhone.trim() || !profile) return;
    setRefLoading(true);
    try {
      // Log referral in DB
      await adminService.insertReferral(profile.id, refNome.trim(), refPhone.trim());

      // Try send WhatsApp message via Evolution API
      try {
        const cfg = await whatsappService.getSystemConfig();
        if (cfg) {
          const instance = await whatsappService.getInstance(profile.id);
          if (instance?.is_connected) {
            const phone = refPhone.replace(/\D/g, '');
            const text = `Olá ${refNome}! 👋\n\n*${profile.nome}* te indicou o *AutoEncarte* — a ferramenta mais completa para criar encartes promocionais profissionais em segundos! 🚀\n\nAcesse e comece a usar hoje mesmo! 🎯`;
            await fetch(`${cfg.apiUrl}/message/sendText/${instance.instance_name}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', apikey: cfg.apiKey },
              body: JSON.stringify({ number: `55${phone}`, text }),
            });
          }
        }
      } catch {
        // silently ignore WA send failure — referral was already logged
      }

      setRefSent(true);
    } catch (err: any) {
      alert('Erro ao registrar indicação: ' + err.message);
    } finally {
      setRefLoading(false);
    }
  };

  const closeReferral = () => {
    setShowReferral(false);
    setRefSent(false);
    setRefNome('');
    setRefPhone('');
  };

  const handleSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supMsg.trim() || !profile) return;
    setSupLoading(true);
    try {
      const { error } = await supabase.from('inbox_messages').insert({
        tipo: 'suporte',
        nome: profile.nome,
        email: profile.email,
        mensagem: supMsg.trim(),
        user_id: profile.id,
        status: 'pendente',
      });
      if (error) throw new Error(error.message);
      setSupSent(true);
    } catch (err: any) {
      alert('Erro ao enviar: ' + err.message);
    } finally {
      setSupLoading(false);
    }
  };

  const closeSupport = () => {
    setShowSupport(false);
    setSupSent(false);
    setSupMsg('');
  };

  const navItems = [
    { path: '/products',       icon: 'fa-box',                 label: 'Produtos'           },
    { path: '/generate',       icon: 'fa-wand-magic-sparkles', label: 'Gerar Encarte'      },
    { path: '/media',          icon: 'fa-photo-film',          label: 'Mídias'             },
    { path: '/history',        icon: 'fa-history',             label: 'Histórico'          },
    { path: '/connections',    icon: 'fa-plug',                label: 'Conexões'           },
    { path: '/conversations',  icon: 'fa-comments',            label: 'Conversas'          },
    { path: '/dispatch',       icon: 'fa-paper-plane',         label: 'Disparador'         },
  ];

  const isActive = (path: string) => location.pathname === path;

  // Demo banner info
  const isDemo = profile?.is_demo && profile.demo_expires_at;
  const demoTimeLeft = isDemo
    ? Math.max(0, Math.ceil((new Date(profile!.demo_expires_at!).getTime() - Date.now()) / (1000 * 60 * 60)))
    : 0;

  return (
    <div className="min-h-screen flex" style={{ background: '#0D1117' }}>
      <NoticeBanner />

      {/* ── Referral Popup ─────────────────────────────────────────── */}
      {showReferral && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
          onClick={closeReferral}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden"
            style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 24px 64px rgba(0,0,0,0.8)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#22C55E,transparent)' }} />
            <div className="p-6">
              {refSent ? (
                <div className="text-center py-6 space-y-4">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center mx-auto"
                    style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.4)' }}
                  >
                    <i className="fa-solid fa-check text-xl text-green-400"></i>
                  </div>
                  <h2 className="text-base font-black text-white">Indicação Enviada!</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Sua indicação foi registrada e a mensagem enviada via WhatsApp para <strong className="text-white">{refNome}</strong>.
                  </p>
                  <button
                    onClick={closeReferral}
                    className="px-6 py-2.5 rounded-xl text-xs font-black text-white uppercase tracking-widest"
                    style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)' }}
                  >
                    Fechar
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.4)' }}
                    >
                      <i className="fa-solid fa-user-plus text-green-400"></i>
                    </div>
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-green-400">Indicação</p>
                      <h2 className="text-base font-black text-white">Indicar um Amigo</h2>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                    Indique um amigo e ele receberá uma mensagem no WhatsApp sobre o AutoEncarte!
                  </p>
                  <form onSubmit={handleReferral} className="space-y-3">
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-1">Nome do amigo *</label>
                      <input
                        required
                        type="text"
                        value={refNome}
                        onChange={e => setRefNome(e.target.value)}
                        placeholder="Nome completo"
                        className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'rgba(34,197,94,0.6)')}
                        onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-1">WhatsApp *</label>
                      <input
                        required
                        type="tel"
                        value={refPhone}
                        onChange={e => setRefPhone(e.target.value)}
                        placeholder="(11) 99999-9999"
                        className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'rgba(34,197,94,0.6)')}
                        onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={closeReferral}
                        className="py-3 rounded-xl text-xs font-black uppercase tracking-widest"
                        style={{ background: 'rgba(255,255,255,0.06)', color: '#64748B', border: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={refLoading}
                        className="py-3 rounded-xl text-xs font-black uppercase tracking-widest text-white disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg,#15803d,#22c55e)' }}
                      >
                        {refLoading ? 'Enviando...' : 'Indicar'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Support Popup ───────────────────────────────────────────── */}
      {showSupport && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
          onClick={closeSupport}
        >
          <div
            className="w-full max-w-sm rounded-2xl overflow-hidden"
            style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 24px 64px rgba(0,0,0,0.8)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="h-1 w-full" style={{ background: 'linear-gradient(90deg,#F59E0B,transparent)' }} />
            <div className="p-6">
              {supSent ? (
                <div className="text-center py-6 space-y-4">
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center mx-auto"
                    style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.4)' }}
                  >
                    <i className="fa-solid fa-check text-xl text-yellow-400"></i>
                  </div>
                  <h2 className="text-base font-black text-white">Mensagem Enviada!</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Sua solicitação de suporte foi enviada. Nossa equipe responderá em breve.
                  </p>
                  <button
                    onClick={closeSupport}
                    className="px-6 py-2.5 rounded-xl text-xs font-black text-white uppercase tracking-widest"
                    style={{ background: 'linear-gradient(135deg,#b45309,#f59e0b)' }}
                  >
                    Fechar
                  </button>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-5">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid rgba(245,158,11,0.4)' }}
                    >
                      <i className="fa-solid fa-headset text-yellow-400"></i>
                    </div>
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-yellow-400">Atendimento</p>
                      <h2 className="text-base font-black text-white">Solicitar Suporte</h2>
                    </div>
                  </div>
                  <form onSubmit={handleSupport} className="space-y-3">
                    <div>
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 block mb-1">Descreva sua dúvida ou problema *</label>
                      <textarea
                        required
                        rows={4}
                        value={supMsg}
                        onChange={e => setSupMsg(e.target.value)}
                        placeholder="Explique o que está acontecendo..."
                        className="w-full px-3 py-2.5 rounded-xl text-sm text-white outline-none resize-none"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                        onFocus={e => (e.currentTarget.style.borderColor = 'rgba(245,158,11,0.6)')}
                        onBlur={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={closeSupport}
                        className="py-3 rounded-xl text-xs font-black uppercase tracking-widest"
                        style={{ background: 'rgba(255,255,255,0.06)', color: '#64748B', border: '1px solid rgba(255,255,255,0.08)' }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={supLoading}
                        className="py-3 rounded-xl text-xs font-black uppercase tracking-widest text-white disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg,#b45309,#f59e0b)' }}
                      >
                        {supLoading ? 'Enviando...' : 'Enviar'}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sidebar desktop */}
      <aside
        className="w-64 flex-shrink-0 flex-col hidden lg:flex"
        style={{
          background: 'linear-gradient(180deg,#070B14 0%,#0D1020 100%)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
        }}
      >
        {/* Logo */}
        <div className="px-6 py-5" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <Link to="/" className="flex items-center gap-2.5">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#1d4ed8,#3b82f6)' }}
            >
              <i className="fa-solid fa-shopping-cart text-white text-sm"></i>
            </div>
            <div>
              <span className="text-sm font-black text-white tracking-tight">AutoEncarte</span>
              <span
                className="block text-[9px] font-bold uppercase tracking-widest"
                style={{ color: '#3B82F6' }}
              >
                Pro
              </span>
            </div>
          </Link>
        </div>

        {/* Demo Banner */}
        {isDemo && (
          <div
            className="mx-3 mt-3 px-3 py-2.5 rounded-xl"
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.25)' }}
          >
            <p className="text-[9px] font-black uppercase tracking-widest text-yellow-500 mb-0.5">Conta Demo</p>
            <p className="text-xs text-yellow-300 font-bold">
              {demoTimeLeft > 0 ? `Expira em ${demoTimeLeft}h` : 'Expira em breve'}
            </p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {/* Indicar Amigo — primeiro item destacado */}
          <button
            onClick={() => setShowReferral(true)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium mb-2"
            style={{
              background: 'rgba(34,197,94,0.1)',
              border: '1px solid rgba(34,197,94,0.2)',
              color: '#4ADE80',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(34,197,94,0.18)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(34,197,94,0.1)')}
          >
            <i className="fa-solid fa-user-plus w-4 text-center text-sm text-green-400"></i>
            <span className="text-xs font-black text-green-300">Indicar Amigo</span>
            <span
              className="ml-auto px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wide"
              style={{ background: 'rgba(34,197,94,0.2)', color: '#4ADE80' }}
            >
              +
            </span>
          </button>

          {/* Dashboard */}
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium relative"
            style={{
              background: isActive('/') ? 'rgba(59,130,246,0.15)' : 'transparent',
              color: isActive('/') ? '#93C5FD' : '#64748B',
              borderRight: isActive('/') ? '2px solid #3B82F6' : '2px solid transparent',
            }}
          >
            <i className="fa-solid fa-chart-pie w-4 text-center text-sm" style={{ color: isActive('/') ? '#60A5FA' : '#475569' }}></i>
            <span style={{ color: isActive('/') ? '#E2E8F0' : '#94A3B8' }}>Dashboard</span>
          </Link>

          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-sm font-medium relative"
                style={{
                  background: active ? 'rgba(59,130,246,0.15)' : 'transparent',
                  color: active ? '#93C5FD' : '#64748B',
                  borderRight: active ? '2px solid #3B82F6' : '2px solid transparent',
                }}
              >
                <i
                  className={`fa-solid ${item.icon} w-4 text-center text-sm`}
                  style={{ color: active ? '#60A5FA' : '#475569' }}
                ></i>
                <span style={{ color: active ? '#E2E8F0' : '#94A3B8' }}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Suporte + Perfil + Logout */}
        <div className="px-3 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          {/* Botão Suporte */}
          <button
            onClick={() => setShowSupport(true)}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm mb-2"
            style={{ color: '#64748B' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#F59E0B')}
            onMouseLeave={e => (e.currentTarget.style.color = '#64748B')}
          >
            <i className="fa-solid fa-headset text-sm"></i>
            <span className="text-xs font-bold">Suporte</span>
          </button>

          {/* Perfil */}
          <div
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl mb-1"
            style={{ background: 'rgba(255,255,255,0.04)' }}
          >
            <div
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0"
              style={{ background: 'linear-gradient(135deg,#1e40af,#3b82f6)', color: '#fff' }}
            >
              {(profile?.nome || 'U')[0].toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate" style={{ color: '#E2E8F0' }}>
                {profile?.nome || 'Usuário'}
              </p>
              <p className="text-[9px] truncate" style={{ color: '#475569' }}>
                {profile?.email || ''}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-sm"
            style={{ color: '#475569' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#EF4444')}
            onMouseLeave={e => (e.currentTarget.style.color = '#475569')}
          >
            <i className="fa-solid fa-arrow-right-from-bracket text-sm"></i>
            <span className="text-xs font-bold">Sair</span>
          </button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <main className="flex-1 overflow-auto p-4 md:p-8 mb-20 lg:mb-0">
        {/* Banner modo admin */}
        {adminView && (
          <div
            className="flex items-center justify-between px-5 py-3 mb-6 rounded-2xl text-sm font-bold"
            style={{ background: 'rgba(234,179,8,0.12)', border: '1px solid rgba(234,179,8,0.3)', color: '#FCD34D' }}
          >
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-eye"></i>
              <span>Visualizando como: <span className="text-white">{adminView.nome}</span></span>
              <span className="text-[10px] text-yellow-500/60 font-normal">({adminView.email})</span>
            </div>
            <button
              onClick={exitAdminView}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wide transition-all hover:bg-yellow-400/20"
              style={{ color: '#FCD34D' }}
            >
              <i className="fa-solid fa-arrow-left text-xs"></i>
              Voltar ao Admin
            </button>
          </div>
        )}
        <div className="max-w-7xl mx-auto">
          {profile?.status === 'PAUSADO' && (
            <div
              className="mb-8 p-4 rounded-2xl flex items-center gap-4"
              style={{ background: 'rgba(234,179,8,0.08)', border: '1px solid rgba(234,179,8,0.2)', color: '#FCD34D' }}
            >
              <i className="fa-solid fa-circle-exclamation text-xl"></i>
              <div>
                <p className="font-bold text-sm">Sua conta está PAUSADA.</p>
                <p className="text-xs opacity-80 mt-0.5">
                  Você pode visualizar seus encartes antigos, mas a geração de novos está bloqueada.
                </p>
              </div>
            </div>
          )}
          {children}
        </div>
      </main>

      {/* Nav mobile (bottom) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 flex justify-around p-2 z-50"
        style={{
          background: '#070B14',
          borderTop: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {/* Indicar Amigo mobile */}
        <button
          onClick={() => setShowReferral(true)}
          className="flex flex-col items-center p-2 text-[9px] font-bold uppercase tracking-widest gap-1"
          style={{ color: '#4ADE80' }}
        >
          <i className="fa-solid fa-user-plus text-base"></i>
          Indicar
        </button>

        <Link
          to="/"
          className="flex flex-col items-center p-2 text-[9px] font-bold uppercase tracking-widest gap-1"
          style={{ color: isActive('/') ? '#60A5FA' : '#475569' }}
        >
          <i className="fa-solid fa-chart-pie text-base"></i>
          Dashboard
        </Link>

        {navItems.slice(0, 4).map((item) => {
          const active = isActive(item.path);
          return (
            <Link
              key={item.path}
              to={item.path}
              className="flex flex-col items-center p-2 text-[9px] font-bold uppercase tracking-widest gap-1"
              style={{ color: active ? '#60A5FA' : '#475569' }}
            >
              <i className={`fa-solid ${item.icon} text-base`}></i>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default Layout;
