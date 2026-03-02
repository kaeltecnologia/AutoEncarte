import React, { createContext, useContext, useEffect, useState } from 'react';
import { Plan, PlanId } from '../types';
import { planService } from '../services/planService';
import { profileService } from '../services/profileService';

interface PlanContextValue {
  plan: Plan | null;
  planId: PlanId | null;
  loading: boolean;
  /** Verifica se o plano atual permite o recurso */
  can: (feature: keyof Omit<Plan, 'id' | 'name' | 'price' | 'description'>) => boolean;
  /** Retorna o limite numérico do plano (-1 = ilimitado) */
  limit: (feature: 'encarte_limit' | 'wa_lists') => number;
}

const PlanContext = createContext<PlanContextValue>({
  plan: null,
  planId: null,
  loading: true,
  can: () => false,
  limit: () => 0,
});

export const PlanProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planId, setPlanId] = useState<PlanId | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const profile = await profileService.getMyProfile();
        if (profile?.plan_id) {
          setPlanId(profile.plan_id);
          const p = await planService.getPlan(profile.plan_id);
          setPlan(p);
        }
      } catch {
        // sem plano configurado
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const can = (feature: keyof Omit<Plan, 'id' | 'name' | 'price' | 'description'>): boolean => {
    if (!plan) return false;
    const val = plan[feature];
    if (typeof val === 'boolean') return val;
    if (typeof val === 'number') return val !== 0;
    return false;
  };

  const limit = (feature: 'encarte_limit' | 'wa_lists'): number => {
    if (!plan) return 0;
    return plan[feature];
  };

  return (
    <PlanContext.Provider value={{ plan, planId, loading, can, limit }}>
      {children}
    </PlanContext.Provider>
  );
};

export const usePlan = () => useContext(PlanContext);
