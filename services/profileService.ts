import { supabase } from '../lib/supabase';
import { UserProfile } from '../types';

export const profileService = {
  async getMyProfile(): Promise<UserProfile | null> {
    if (localStorage.getItem('autoencarte_demo_mode') === 'true') {
      return {
        id: 'demo-user-id',
        nome: 'Usuário Demonstração',
        email: 'demo@autoencarte.com',
        role: 'USER',
        status: 'ATIVO',
        mensalidade_valor: 0,
        created_at: new Date().toISOString()
      };
    }

    // Modo admin view: retorna o perfil do cliente visualizado
    const adminViewRaw = localStorage.getItem('autoencarte_admin_view');
    if (adminViewRaw) {
      try { return JSON.parse(adminViewRaw) as UserProfile; } catch { /* ignora */ }
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error("Error fetching profile:", error);
      return null;
    }
    return data as UserProfile;
  },

  async updateProfile(updates: Partial<UserProfile>): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', user.id);
    
    if (error) throw error;
  }
};
