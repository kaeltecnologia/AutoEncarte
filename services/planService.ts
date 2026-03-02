import { supabase } from '../lib/supabase';
import { Plan, PlanId } from '../types';

// Planos padrão embutidos — usados como fallback se a tabela não existir
const DEFAULT_PLANS: Plan[] = [
  {
    id: 'start',
    name: 'Start',
    price: 59.90,
    description: 'Ideal para começar',
    format_square: false,
    format_story: false,
    encarte_limit: 8,
    wa_lists: 1,
    scheduling: false,
    bulk_dispatch: false,
    store: false,
    segmentation: false,
    custom_branding: false,
    multi_unit: false,
    reports: false,
    auto_dispatch: false,
    priority_support: false,
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 99.90,
    description: 'Para negócios em crescimento',
    format_square: true,
    format_story: true,
    encarte_limit: -1,
    wa_lists: 3,
    scheduling: true,
    bulk_dispatch: true,
    store: true,
    segmentation: false,
    custom_branding: true,
    multi_unit: false,
    reports: false,
    auto_dispatch: false,
    priority_support: false,
  },
  {
    id: 'max',
    name: 'Max',
    price: 149.90,
    description: 'Solução completa',
    format_square: true,
    format_story: true,
    encarte_limit: -1,
    wa_lists: -1,
    scheduling: true,
    bulk_dispatch: true,
    store: true,
    segmentation: true,
    custom_branding: true,
    multi_unit: true,
    reports: true,
    auto_dispatch: true,
    priority_support: true,
  },
];

export const planService = {
  async listPlans(): Promise<Plan[]> {
    try {
      const { data, error } = await supabase.from('plans').select('*').order('price');
      if (error || !data?.length) return DEFAULT_PLANS;
      return data as Plan[];
    } catch {
      return DEFAULT_PLANS;
    }
  },

  async getPlan(planId: PlanId): Promise<Plan> {
    try {
      const { data, error } = await supabase.from('plans').select('*').eq('id', planId).single();
      if (error || !data) {
        return DEFAULT_PLANS.find(p => p.id === planId) ?? DEFAULT_PLANS[0];
      }
      return data as Plan;
    } catch {
      return DEFAULT_PLANS.find(p => p.id === planId) ?? DEFAULT_PLANS[0];
    }
  },

  getDefaultPlans(): Plan[] {
    return DEFAULT_PLANS;
  },
};
