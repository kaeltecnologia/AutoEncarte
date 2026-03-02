import React from 'react';
import { usePlan } from '../context/PlanContext';

interface UpgradeModalProps {
  feature: string;          // Nome amigável do recurso bloqueado
  requiredPlan: string;     // 'Pro' | 'Max'
  description?: string;     // Descrição adicional opcional
  onClose: () => void;
}

const PLAN_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Pro:  { bg: 'rgba(59,130,246,0.15)', text: '#93C5FD', border: 'rgba(59,130,246,0.4)' },
  Max:  { bg: 'rgba(168,85,247,0.15)', text: '#C4B5FD', border: 'rgba(168,85,247,0.4)' },
};

const UpgradeModal: React.FC<UpgradeModalProps> = ({ feature, requiredPlan, description, onClose }) => {
  const { plan } = usePlan();
  const colors = PLAN_COLORS[requiredPlan] ?? PLAN_COLORS['Pro'];
  const currentPlanName = plan?.name ?? 'Start';

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl overflow-hidden"
        style={{ background: '#0D1117', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 24px 64px rgba(0,0,0,0.8)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Topo decorativo */}
        <div
          className="h-1 w-full"
          style={{ background: `linear-gradient(90deg, ${colors.border}, transparent)` }}
        />

        <div className="p-6 space-y-5">
          {/* Ícone e título */}
          <div className="flex items-start gap-4">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: colors.bg, border: `1px solid ${colors.border}` }}
            >
              <i className="fa-solid fa-lock text-lg" style={{ color: colors.text }} />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: colors.text }}>
                Recurso bloqueado
              </p>
              <h2 className="text-base font-black text-white leading-tight">{feature}</h2>
            </div>
          </div>

          {/* Info do plano atual */}
          <div
            className="rounded-xl px-4 py-3 flex items-center justify-between"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest mb-0.5" style={{ color: '#475569' }}>
                Seu plano atual
              </p>
              <p className="text-sm font-black text-white">{currentPlanName}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500">→</span>
              <div
                className="px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wide"
                style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}
              >
                {requiredPlan}+
              </div>
            </div>
          </div>

          {/* Descrição */}
          <p className="text-[11px] leading-relaxed" style={{ color: '#64748B' }}>
            {description ??
              `O recurso "${feature}" está disponível a partir do plano ${requiredPlan}.
               Fale com o administrador para fazer upgrade do seu plano.`}
          </p>

          {/* Botões */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={onClose}
              className="py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
              style={{ background: 'rgba(255,255,255,0.06)', color: '#64748B', border: '1px solid rgba(255,255,255,0.08)' }}
            >
              Fechar
            </button>
            <button
              onClick={() => { window.open('mailto:admin@autoencarte.com', '_blank'); onClose(); }}
              className="py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
              style={{ background: `linear-gradient(135deg, ${colors.border}, ${colors.bg})`, color: colors.text, border: `1px solid ${colors.border}` }}
            >
              Fazer Upgrade
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpgradeModal;

// ─── Hook auxiliar para bloquear ação com modal ───────────────────
export const usePlanGate = () => {
  const [blocked, setBlocked] = React.useState<{
    feature: string;
    requiredPlan: string;
    description?: string;
  } | null>(null);

  const gate = (feature: string, requiredPlan: string, description?: string) => {
    setBlocked({ feature, requiredPlan, description });
  };

  const UpgradeGate = blocked ? (
    <UpgradeModal
      feature={blocked.feature}
      requiredPlan={blocked.requiredPlan}
      description={blocked.description}
      onClose={() => setBlocked(null)}
    />
  ) : null;

  return { gate, UpgradeGate };
};
