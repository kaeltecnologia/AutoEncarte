import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Wifi, WifiOff, QrCode, RotateCcw, LogOut, Loader2, RefreshCw, Smartphone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { whatsappService, WaInstance } from '../services/whatsappService';
import WaConnect from '../components/WaConnect';

// ─── Paleta ───────────────────────────────────────────────────────
const C = {
  bg: '#0D1117',
  card: '#0A0B14',
  border: 'rgba(255,255,255,0.07)',
  text: '#E2E8F0',
  muted: '#64748B',
  accent: '#3B82F6',
  accentBg: 'rgba(59,130,246,0.12)',
  green: '#22C55E',
  greenBg: 'rgba(34,197,94,0.10)',
  amber: '#F59E0B',
  amberBg: 'rgba(245,158,11,0.10)',
  red: '#EF4444',
  redBg: 'rgba(239,68,68,0.10)',
  input: 'rgba(255,255,255,0.05)',
};

type ConnState = 'open' | 'close' | 'connecting';

const statusLabel: Record<ConnState, string> = {
  open: 'Conectado',
  connecting: 'Conectando...',
  close: 'Desconectado',
};
const statusColor: Record<ConnState, string> = {
  open: C.green,
  connecting: C.amber,
  close: C.red,
};
const statusBg: Record<ConnState, string> = {
  open: C.greenBg,
  connecting: C.amberBg,
  close: C.redBg,
};

// ─── Página ───────────────────────────────────────────────────────
const Connections: React.FC = () => {
  const [userId, setUserId] = useState<string | null>(null);
  const [apiConfig, setApiConfig] = useState<{ apiUrl: string; apiKey: string } | null>(null);
  const [instance, setInstance] = useState<WaInstance | null>(null);
  const [connState, setConnState] = useState<ConnState>('close');

  const [loadingInit, setLoadingInit] = useState(true);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const [showConnect, setShowConnect] = useState(false);
  const [restartMsg, setRestartMsg] = useState('');

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Init ────────────────────────────────────────────────────────
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);

      const config = await whatsappService.getSystemConfig();
      if (!config) { setLoadingInit(false); return; }
      setApiConfig(config);

      const inst = await whatsappService
        .getOrCreateInstance(user.id, config.apiUrl, config.apiKey)
        .catch(() => null);

      if (inst) {
        setInstance(inst);
        await refreshStatus(config, inst);
      }
      setLoadingInit(false);
    });

    return () => stopPoll();
  }, []);

  const stopPoll = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  // Auto-refresh status a cada 30s
  const startAutoPoll = useCallback((cfg: typeof apiConfig, inst: WaInstance) => {
    stopPoll();
    pollRef.current = setInterval(() => refreshStatus(cfg, inst), 30_000);
  }, []);

  const refreshStatus = async (cfg: typeof apiConfig, inst: WaInstance) => {
    if (!cfg || !inst) return;
    setCheckingStatus(true);
    const state = await whatsappService.checkConnection(cfg.apiUrl, cfg.apiKey, inst.instance_name);
    setConnState(state);
    const isOpen = state === 'open';
    if (isOpen !== inst.is_connected) {
      await whatsappService.updateInstance(inst.user_id, { is_connected: isOpen }).catch(() => {});
      setInstance(prev => prev ? { ...prev, is_connected: isOpen } : prev);
    }
    setCheckingStatus(false);
    startAutoPoll(cfg, inst);
  };

  // ── Ações ────────────────────────────────────────────────────────
  const handleConnected = async () => {
    if (!userId || !instance) return;
    await whatsappService.updateInstance(userId, { is_connected: true }).catch(() => {});
    setInstance(prev => prev ? { ...prev, is_connected: true } : prev);
    setConnState('open');
    setShowConnect(false);
    if (apiConfig && instance) startAutoPoll(apiConfig, { ...instance, is_connected: true });
  };

  const handleRestart = async () => {
    if (!apiConfig || !instance) return;
    setRestarting(true);
    setRestartMsg('');
    try {
      await whatsappService.restartInstance(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name);
      setRestartMsg('Instância reiniciada. Verificando conexão...');
      // Aguarda 4s para o servidor reinicializar, depois verifica
      await new Promise(r => setTimeout(r, 4000));
      await refreshStatus(apiConfig, instance);
      setRestartMsg('');
    } catch (err: any) {
      setRestartMsg(`Erro: ${err.message}`);
    } finally {
      setRestarting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!apiConfig || !instance) return;
    if (!confirm('Desconectar o WhatsApp desta instância? Você precisará escanear o QR Code novamente.')) return;
    setDisconnecting(true);
    try {
      await whatsappService.logoutInstance(apiConfig.apiUrl, apiConfig.apiKey, instance.instance_name);
      await whatsappService.updateInstance(instance.user_id, { is_connected: false, phone: undefined }).catch(() => {});
      setInstance(prev => prev ? { ...prev, is_connected: false, phone: undefined } : prev);
      setConnState('close');
    } catch (err: any) {
      alert(`Erro: ${err.message}`);
    } finally {
      setDisconnecting(false);
    }
  };

  // ── Render ───────────────────────────────────────────────────────
  if (loadingInit) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={28} className="animate-spin" style={{ color: C.muted }} />
      </div>
    );
  }

  if (!apiConfig) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto" style={{ background: C.amberBg }}>
          <WifiOff size={28} style={{ color: C.amber }} />
        </div>
        <h2 className="text-lg font-black uppercase tracking-widest" style={{ color: C.text }}>API não configurada</h2>
        <p className="text-sm" style={{ color: C.muted }}>
          O administrador ainda não configurou a Evolution API. Aguarde ou entre em contato.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-16">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-black uppercase tracking-tight" style={{ color: C.text }}>Conexões</h1>
        <p className="text-[10px] font-bold uppercase tracking-widest mt-1" style={{ color: C.muted }}>
          Gerencie sua instância WhatsApp
        </p>
      </div>

      {/* Status Card principal */}
      <div className="rounded-2xl overflow-hidden" style={{ background: C.card, border: `1px solid ${C.border}` }}>

        {/* Topo colorido conforme status */}
        <div
          className="h-1.5"
          style={{
            background: connState === 'open'
              ? 'linear-gradient(90deg,#15803d,#22c55e)'
              : connState === 'connecting'
              ? 'linear-gradient(90deg,#b45309,#f59e0b)'
              : 'linear-gradient(90deg,#991b1b,#ef4444)',
          }}
        />

        <div className="p-6 space-y-6">
          {/* Info row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Ícone de status */}
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{ background: statusBg[connState] }}
              >
                {connState === 'open'
                  ? <Wifi size={26} style={{ color: statusColor[connState] }} />
                  : connState === 'connecting'
                  ? <Loader2 size={26} className="animate-spin" style={{ color: statusColor[connState] }} />
                  : <WifiOff size={26} style={{ color: statusColor[connState] }} />
                }
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{
                      background: statusColor[connState],
                      boxShadow: connState === 'open' ? `0 0 6px ${statusColor[connState]}` : 'none',
                    }}
                  />
                  <span className="text-xs font-black uppercase tracking-widest" style={{ color: statusColor[connState] }}>
                    {statusLabel[connState]}
                  </span>
                </div>
                <p className="text-base font-black" style={{ color: C.text }}>
                  {instance ? instance.instance_name : '—'}
                </p>
                {instance?.phone && (
                  <p className="text-[10px] font-bold mt-0.5" style={{ color: C.muted }}>
                    📱 {instance.phone}
                  </p>
                )}
              </div>
            </div>

            {/* Refresh status */}
            <button
              onClick={() => instance && refreshStatus(apiConfig, instance)}
              disabled={checkingStatus}
              className="p-2.5 rounded-xl transition-all disabled:opacity-40"
              style={{ background: C.input, border: `1px solid ${C.border}`, color: C.muted }}
              title="Verificar status"
            >
              <RefreshCw size={14} className={checkingStatus ? 'animate-spin' : ''} />
            </button>
          </div>

          {/* Detalhes */}
          <div className="grid grid-cols-2 gap-3">
            <div className="px-4 py-3 rounded-xl" style={{ background: C.input, border: `1px solid ${C.border}` }}>
              <p className="text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: C.muted }}>Instância</p>
              <p className="text-xs font-black truncate" style={{ color: C.text }}>
                {instance?.instance_name || '—'}
              </p>
            </div>
            <div className="px-4 py-3 rounded-xl" style={{ background: C.input, border: `1px solid ${C.border}` }}>
              <p className="text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: C.muted }}>Status</p>
              <p className="text-xs font-black" style={{ color: statusColor[connState] }}>
                {statusLabel[connState]}
              </p>
            </div>
          </div>

          {/* Mensagem de reinício */}
          {restartMsg && (
            <div className="px-4 py-3 rounded-xl text-[10px] font-bold" style={{
              background: restartMsg.startsWith('Erro') ? C.redBg : C.amberBg,
              color: restartMsg.startsWith('Erro') ? C.red : C.amber,
            }}>
              {restartMsg}
            </div>
          )}

          {/* Botões de ação */}
          <div className="space-y-3">
            {/* Conectar / Reconectar — destaque quando offline */}
            <button
              onClick={() => setShowConnect(true)}
              className="w-full flex items-center justify-center gap-3 py-3.5 rounded-xl font-black uppercase text-[11px] tracking-widest transition-all"
              style={{
                background: connState !== 'open'
                  ? 'linear-gradient(135deg,#15803d,#22c55e)'
                  : C.accentBg,
                color: connState !== 'open' ? '#fff' : C.accent,
                border: connState !== 'open' ? 'none' : `1px solid rgba(59,130,246,0.3)`,
                boxShadow: connState !== 'open' ? '0 4px 20px rgba(34,197,94,0.25)' : 'none',
              }}
            >
              <QrCode size={15} />
              {connState === 'open' ? 'Gerar Novo QR Code' : 'Conectar WhatsApp'}
            </button>

            <div className="grid grid-cols-2 gap-3">
              {/* Reiniciar */}
              <button
                onClick={handleRestart}
                disabled={restarting || !instance}
                className="flex items-center justify-center gap-2 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest disabled:opacity-40 transition-all"
                style={{ background: C.amberBg, border: `1px solid rgba(245,158,11,0.25)`, color: C.amber }}
              >
                {restarting
                  ? <Loader2 size={13} className="animate-spin" />
                  : <RotateCcw size={13} />
                }
                {restarting ? 'Reiniciando...' : 'Reiniciar'}
              </button>

              {/* Desconectar */}
              <button
                onClick={handleDisconnect}
                disabled={disconnecting || connState !== 'open'}
                className="flex items-center justify-center gap-2 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest disabled:opacity-40 transition-all"
                style={{ background: C.redBg, border: `1px solid rgba(239,68,68,0.25)`, color: C.red }}
              >
                {disconnecting
                  ? <Loader2 size={13} className="animate-spin" />
                  : <LogOut size={13} />
                }
                {disconnecting ? 'Saindo...' : 'Desconectar'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Guia de ações */}
      <div className="rounded-2xl p-5 space-y-3" style={{ background: C.card, border: `1px solid ${C.border}` }}>
        <div className="flex items-center gap-2 mb-1">
          <Smartphone size={14} style={{ color: C.muted }} />
          <h3 className="text-[10px] font-black uppercase tracking-widest" style={{ color: C.muted }}>Guia de ações</h3>
        </div>
        {[
          {
            icon: <QrCode size={13} />,
            title: 'Gerar QR Code',
            desc: 'Exibe o QR para vincular ou re-vincular seu WhatsApp. Use quando estiver desconectado.',
            color: C.green,
            bg: C.greenBg,
          },
          {
            icon: <RotateCcw size={13} />,
            title: 'Reiniciar',
            desc: 'Reinicia o processo de conexão interno sem apagar a instância. Não desconecta o WhatsApp.',
            color: C.amber,
            bg: C.amberBg,
          },
          {
            icon: <LogOut size={13} />,
            title: 'Desconectar',
            desc: 'Faz logout do WhatsApp nesta instância. A instância continua existindo; um novo QR Code será necessário.',
            color: C.red,
            bg: C.redBg,
          },
        ].map(item => (
          <div key={item.title} className="flex items-start gap-3">
            <div
              className="w-7 h-7 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
              style={{ background: item.bg, color: item.color }}
            >
              {item.icon}
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: C.text }}>{item.title}</p>
              <p className="text-[10px] mt-0.5 leading-relaxed" style={{ color: C.muted }}>{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* WaConnect Modal */}
      {showConnect && apiConfig && instance && (
        <WaConnect
          apiUrl={apiConfig.apiUrl}
          apiKey={apiConfig.apiKey}
          instanceName={instance.instance_name}
          onConnected={handleConnected}
          onClose={() => setShowConnect(false)}
        />
      )}
    </div>
  );
};

export default Connections;
