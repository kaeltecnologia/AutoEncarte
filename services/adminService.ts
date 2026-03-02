import { supabase, supabaseAdmin } from '../lib/supabase';
import { UserProfile, Aviso, AvisoVisualizacao, UserStatus, UserRole, InboxMessage, InboxStatus, Referral } from '../types';

export const adminService = {
  // Dashboard Stats
  async getDashboardStats() {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const last3Days = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const last15Days = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000).toISOString();
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
      { count: todayCount },
      { count: yesterdayCount },
      { count: last3DaysCount },
      { count: last7DaysCount },
      { count: last15DaysCount },
      { count: last30DaysCount },
      { count: totalCount },
      { data: users }
    ] = await Promise.all([
      supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).gte('created_at', today),
      supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).gte('created_at', yesterday).lt('created_at', today),
      supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).gte('created_at', last3Days),
      supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).gte('created_at', last7Days),
      supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).gte('created_at', last15Days),
      supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }).gte('created_at', last30Days),
      supabaseAdmin.from('encartes').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('users').select('status, mensalidade_valor').neq('role', 'SUPERADMIN')
    ]);

    const stats = {
      flyers: {
        today: todayCount || 0,
        yesterday: yesterdayCount || 0,
        last3Days: last3DaysCount || 0,
        last7Days: last7DaysCount || 0,
        last15Days: last15DaysCount || 0,
        last30Days: last30DaysCount || 0,
        total: totalCount || 0
      },
      users: {
        active: users?.filter(p => p.status === 'ATIVO').length || 0,
        paused: users?.filter(p => p.status === 'PAUSADO').length || 0,
        cancelled: users?.filter(p => p.status === 'CANCELADO').length || 0,
        total: users?.length || 0
      },
      revenue: users?.filter(p => p.status === 'ATIVO').reduce((acc, p) => acc + (Number(p.mensalidade_valor) || 0), 0) || 0
    };

    return stats;
  },

  // User Management — usa supabaseAdmin para bypassar RLS e ver todos os usuários
  async listUsers() {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('*')
      .neq('role', 'SUPERADMIN') // exclui o próprio superadmin da lista de clientes
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as UserProfile[];
  },

  async updateUserStatus(userId: string, status: UserStatus) {
    const { error } = await supabaseAdmin
      .from('users')
      .update({ status })
      .eq('id', userId);

    if (error) throw error;
  },

  async updateUserFee(userId: string, mensalidade_valor: number) {
    const { error } = await supabaseAdmin
      .from('users')
      .update({ mensalidade_valor })
      .eq('id', userId);

    if (error) throw error;
  },

  // Admin Notices
  async listNotices() {
    const { data, error } = await supabase
      .from('avisos')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data as Aviso[];
  },

  async createNotice(notice: Omit<Aviso, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('avisos')
      .insert(notice)
      .select()
      .single();
    
    if (error) throw error;
    return data as Aviso;
  },

  async toggleNotice(id: string, ativo: boolean) {
    const { error } = await supabase
      .from('avisos')
      .update({ ativo })
      .eq('id', id);
    
    if (error) throw error;
  },

  async getActiveNotices(userId: string) {
    const { data: notices, error: noticesError } = await supabase
      .from('avisos')
      .select('*')
      .eq('ativo', true);
    
    if (noticesError) throw noticesError;

    const { data: views, error: viewsError } = await supabase
      .from('avisos_visualizacoes')
      .select('*')
      .eq('user_id', userId);
    
    if (viewsError) throw viewsError;

    const filteredNotices = notices.filter(notice => {
      const userViews = views.filter(v => v.aviso_id === notice.id);
      
      if (notice.tipo_exibicao === 'ONCE' && userViews.length > 0) return false;
      
      if (notice.tipo_exibicao === 'ONCE_A_DAY') {
        const today = new Date().toDateString();
        const hasSeenToday = userViews.some(v => new Date(v.visualizado_em).toDateString() === today);
        if (hasSeenToday) return false;
      }

      const createdAt = new Date(notice.created_at);
      const diffDays = Math.ceil((new Date().getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > notice.dias_duracao) return false;

      return true;
    });

    return filteredNotices as Aviso[];
  },

  async markNoticeAsViewed(avisoId: string, userId: string) {
    const { error } = await supabase
      .from('avisos_visualizacoes')
      .insert({ aviso_id: avisoId, user_id: userId });

    if (error) throw error;
  },

  // ─── Inbox (demo requests + support) ───────────────────────────
  async listInboxMessages(tipo?: 'demo_request' | 'suporte') {
    let query = supabaseAdmin
      .from('inbox_messages')
      .select('*')
      .order('created_at', { ascending: false });
    if (tipo) query = query.eq('tipo', tipo);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data as InboxMessage[];
  },

  async countPendingInbox() {
    const { count, error } = await supabaseAdmin
      .from('inbox_messages')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pendente');
    if (error) return 0;
    return count || 0;
  },

  async updateInboxStatus(id: string, status: InboxStatus) {
    const { error } = await supabaseAdmin
      .from('inbox_messages')
      .update({ status })
      .eq('id', id);
    if (error) throw new Error(error.message);
  },

  async approveDemo(msg: InboxMessage): Promise<{ tempPassword: string }> {
    // Gera senha temporária
    const tempPassword = Math.random().toString(36).slice(-8) + 'A1!';
    // Cria usuário no Supabase Auth
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: msg.email,
      password: tempPassword,
      email_confirm: true,
    });
    if (authError) throw new Error(authError.message);
    const userId = authData.user.id;

    // Calcula expiração (24h)
    const demo_expires_at = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // Insere perfil na tabela users
    const { error: profileError } = await supabaseAdmin.from('users').insert({
      id: userId,
      nome: msg.nome,
      email: msg.email,
      role: 'USER',
      status: 'ATIVO',
      mensalidade_valor: 0,
      plan_id: 'start',
      segment_id: msg.segment_id || null,
      is_demo: true,
      demo_expires_at,
    });
    if (profileError) throw new Error(profileError.message);

    // Atualiza inbox com user_id e status aprovado
    await supabaseAdmin.from('inbox_messages').update({ status: 'aprovado', user_id: userId }).eq('id', msg.id);

    return { tempPassword };
  },

  // ─── Referrals ──────────────────────────────────────────────────
  async listReferrals() {
    const { data, error } = await supabaseAdmin
      .from('referrals')
      .select('*, users!referrals_referrer_id_fkey(nome)')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []).map((r: any) => ({
      ...r,
      referrer_nome: r.users?.nome ?? '',
    })) as Referral[];
  },

  async insertReferral(referrerId: string, indicado_nome: string, indicado_phone: string) {
    const { error } = await supabase
      .from('referrals')
      .insert({ referrer_id: referrerId, indicado_nome, indicado_phone });
    if (error) throw new Error(error.message);
  },
};
