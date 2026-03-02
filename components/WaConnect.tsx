import React, { useEffect, useRef, useState } from 'react';
import { Loader2, QrCode, RefreshCw, Wifi } from 'lucide-react';
import { whatsappService } from '../services/whatsappService';

const C = {
  border: 'rgba(255,255,255,0.07)',
  text: '#E2E8F0',
  muted: '#64748B',
  accent: '#3B82F6',
  green: '#22C55E',
  greenBg: 'rgba(34,197,94,0.12)',
  redBg: 'rgba(239,68,68,0.10)',
  red: '#EF4444',
  input: 'rgba(255,255,255,0.05)',
};

interface WaConnectProps {
  apiUrl: string;
  apiKey: string;
  instanceName: string;
  onConnected: () => void;
  onClose?: () => void;
}

const WaConnect: React.FC<WaConnectProps> = ({ apiUrl, apiKey, instanceName, onConnected, onClose }) => {
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [loadingQr, setLoadingQr] = useState(true);
  const [qrError, setQrError] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchQr = async () => {
    setLoadingQr(true);
    setQrError(null);
    setQrCode(null);

    const { qr, error } = await whatsappService.getQrCode(apiUrl, apiKey, instanceName);
    if (qr) {
      setQrCode(qr);
    } else {
      setQrError(error || 'Não foi possível obter o QR Code.');
    }
    setLoadingQr(false);
  };

  const startPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      const state = await whatsappService.checkConnection(apiUrl, apiKey, instanceName);
      if (state === 'open') {
        clearInterval(pollRef.current!);
        setConnected(true);
        setTimeout(() => onConnected(), 1500);
      }
    }, 5000);
  };

  useEffect(() => {
    fetchQr();
    startPolling();
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  const qrSrc = qrCode
    ? (qrCode.startsWith('data:') ? qrCode : `data:image/png;base64,${qrCode}`)
    : null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.92)' }}>
      <div className="w-full max-w-sm rounded-3xl overflow-hidden" style={{ background: '#0D1020', border: `1px solid ${C.border}` }}>

        {/* Header */}
        <div className="px-6 py-5 flex items-center justify-between" style={{ borderBottom: `1px solid ${C.border}` }}>
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center"
              style={{ background: connected ? C.greenBg : 'rgba(59,130,246,0.1)' }}
            >
              {connected
                ? <Wifi size={18} style={{ color: C.green }} />
                : <QrCode size={18} style={{ color: C.accent }} />
              }
            </div>
            <div>
              <h3 className="text-xs font-black uppercase tracking-widest" style={{ color: C.text }}>
                {connected ? 'WhatsApp Conectado!' : 'Conectar WhatsApp'}
              </h3>
              <p className="text-[9px] mt-0.5 font-bold uppercase tracking-wide" style={{ color: C.muted }}>
                {connected ? 'Vinculado com sucesso' : instanceName}
              </p>
            </div>
          </div>
          {onClose && !connected && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 transition-colors"
              style={{ background: C.input }}
            >
              <span className="text-sm font-bold">✕</span>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col items-center gap-5">
          {connected ? (
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-5xl" style={{ background: C.greenBg }}>
              ✓
            </div>
          ) : loadingQr ? (
            <div className="w-48 h-48 rounded-2xl flex flex-col items-center justify-center gap-3" style={{ background: C.input }}>
              <Loader2 size={32} className="animate-spin" style={{ color: C.muted }} />
              <p className="text-[9px] font-black uppercase tracking-widest text-center" style={{ color: C.muted }}>
                Criando instância...
              </p>
            </div>
          ) : qrSrc ? (
            <div className="p-3 rounded-2xl" style={{ background: '#fff' }}>
              <img src={qrSrc} alt="QR Code WhatsApp" className="w-44 h-44 object-contain" />
            </div>
          ) : (
            <div className="w-full rounded-2xl p-4 space-y-2 text-center" style={{ background: C.redBg, border: `1px solid rgba(239,68,68,0.2)` }}>
              <QrCode size={28} style={{ color: C.red }} className="mx-auto" />
              <p className="text-[10px] font-black uppercase tracking-wide" style={{ color: C.red }}>
                Erro ao carregar QR
              </p>
              {qrError && (
                <p className="text-[9px] leading-relaxed" style={{ color: '#FDA4AF' }}>
                  {qrError}
                </p>
              )}
            </div>
          )}

          {!connected && (
            <>
              {!loadingQr && qrSrc && (
                <div className="flex items-center gap-2">
                  <Loader2 size={12} className="animate-spin" style={{ color: C.muted }} />
                  <p className="text-[10px] font-black uppercase tracking-widest" style={{ color: C.muted }}>
                    Aguardando leitura...
                  </p>
                </div>
              )}

              {qrSrc && (
                <ol className="text-left space-y-2 w-full">
                  {[
                    'Abra o WhatsApp no celular',
                    'Toque em Dispositivos Vinculados',
                    'Toque em Vincular Dispositivo',
                    'Aponte a câmera para o QR Code',
                  ].map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span
                        className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black flex-shrink-0 mt-0.5"
                        style={{ background: C.accent, color: '#fff' }}
                      >
                        {i + 1}
                      </span>
                      <span className="text-[10px] font-bold" style={{ color: C.muted }}>{step}</span>
                    </li>
                  ))}
                </ol>
              )}

              <button
                onClick={fetchQr}
                disabled={loadingQr}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest disabled:opacity-50 transition-all"
                style={{ background: C.input, border: `1px solid ${C.border}`, color: C.muted }}
              >
                <RefreshCw size={11} className={loadingQr ? 'animate-spin' : ''} />
                {loadingQr ? 'Carregando...' : 'Atualizar QR'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default WaConnect;
