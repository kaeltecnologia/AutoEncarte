import { supabase, supabaseAdmin } from '../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────
export interface WaContact {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  is_active: boolean;
  last_interaction?: string;
  created_at: string;
}

export interface WaInstance {
  id?: string;
  user_id: string;
  instance_name: string;
  is_connected: boolean;
  phone?: string;
  created_at?: string;
  updated_at?: string;
}

export interface WaCampaign {
  id: string;
  user_id: string;
  name: string;
  encarte_url?: string;
  messages: string[];
  contact_ids: string[];
  status: 'pending' | 'running' | 'paused' | 'completed' | 'failed';
  delay_min: number;
  delay_max: number;
  pause_after: number;
  pause_min: number;
  pause_max: number;
  sent_count: number;
  total_count: number;
  created_at: string;
}

// ─── Service ──────────────────────────────────────────────────────
export const whatsappService = {

  // ── System Config (admin sets once, all users read) ──────────
  async getSystemConfig(): Promise<{ apiUrl: string; apiKey: string } | null> {
    try {
      const { data, error } = await supabase
        .from('system_settings')
        .select('key, value')
        .in('key', ['evolution_api_url', 'evolution_api_key']);
      if (error || !data?.length) return null;
      const map = Object.fromEntries(data.map(r => [r.key, r.value]));
      if (!map.evolution_api_url || !map.evolution_api_key) return null;
      return { apiUrl: map.evolution_api_url, apiKey: map.evolution_api_key };
    } catch {
      return null;
    }
  },

  async setSystemConfig(apiUrl: string, apiKey: string): Promise<void> {
    const rows = [
      { key: 'evolution_api_url', value: apiUrl },
      { key: 'evolution_api_key', value: apiKey },
    ];
    const { error } = await supabaseAdmin
      .from('system_settings')
      .upsert(rows, { onConflict: 'key' });
    if (error) throw new Error(error.message);
  },

  // ── Per-user Instance Management ──────────────────────────────
  async getInstance(userId: string): Promise<WaInstance | null> {
    try {
      const { data } = await supabase
        .from('whatsapp_instances')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      return data;
    } catch {
      return null;
    }
  },

  async getOrCreateInstance(userId: string, apiUrl: string, apiKey: string): Promise<WaInstance> {
    // 1. Check if instance already exists in DB
    const existing = await this.getInstance(userId);
    if (existing) return existing;

    // 2. Generate instance name from userId
    const instanceName = `ae_${userId.replace(/-/g, '').slice(0, 12)}`;

    // 3. Create in Evolution API (idempotent — ignora se já existir)
    const createRes = await fetch(`${apiUrl}/instance/create`, {
      method: 'POST',
      headers: { apikey: apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ instanceName, qrcode: true, integration: 'WHATSAPP-BAILEYS' }),
    }).catch(() => null);

    // Se falhou e não é "já existe", loga mas continua (não bloqueia o fluxo)
    if (createRes && !createRes.ok) {
      const body = await createRes.json().catch(() => ({}));
      const msg = JSON.stringify(body).toLowerCase();
      if (!msg.includes('already') && !msg.includes('exist')) {
        console.warn('[WA] Aviso ao criar instância:', body);
      }
    }

    // 4. Persist to Supabase
    const { data, error } = await supabase
      .from('whatsapp_instances')
      .upsert(
        { user_id: userId, instance_name: instanceName, is_connected: false },
        { onConflict: 'user_id' }
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async updateInstance(userId: string, updates: Partial<Pick<WaInstance, 'is_connected' | 'phone'>>): Promise<void> {
    const { error } = await supabase
      .from('whatsapp_instances')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
  },

  // ── Evolution API Calls ───────────────────────────────────────
  headers(apiKey: string) {
    return { 'apikey': apiKey, 'Content-Type': 'application/json' };
  },

  async checkConnection(apiUrl: string, apiKey: string, instanceName: string): Promise<'open' | 'close' | 'connecting'> {
    try {
      const res = await fetch(`${apiUrl}/instance/connectionState/${instanceName}`, {
        headers: this.headers(apiKey),
      });
      const data = await res.json();
      return data?.instance?.state ?? 'close';
    } catch {
      return 'close';
    }
  },

  async getQrCode(apiUrl: string, apiKey: string, instanceName: string): Promise<{ qr: string | null; error: string | null }> {
    try {
      // Passo 1: Cria ou garante que a instância existe na Evolution API
      const createRes = await fetch(`${apiUrl}/instance/create`, {
        method: 'POST',
        headers: this.headers(apiKey),
        body: JSON.stringify({ instanceName, qrcode: true, integration: 'WHATSAPP-BAILEYS' }),
      });

      if (!createRes.ok) {
        const createBody = await createRes.json().catch(() => ({}));
        const msg = JSON.stringify(createBody);
        // Ignora erro somente se a instância já existir (já foi criada antes)
        if (!msg.toLowerCase().includes('already') && !msg.toLowerCase().includes('exist')) {
          return { qr: null, error: `Falha ao criar instância: ${msg.slice(0, 300)}` };
        }
      }

      // Passo 2: Aguarda a instância inicializar
      await new Promise(r => setTimeout(r, 2000));

      // Passo 3: Busca o QR code
      const res = await fetch(`${apiUrl}/instance/connect/${instanceName}`, {
        headers: this.headers(apiKey),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => `HTTP ${res.status}`);
        return { qr: null, error: `API retornou ${res.status}: ${body}` };
      }

      const data = await res.json();
      // Evolution API v2: { base64: "data:image/png;base64,..." } ou { code: "2@xxx..." }
      const qr = data?.base64 || data?.code || null;
      if (!qr) {
        return { qr: null, error: `Resposta inesperada: ${JSON.stringify(data).slice(0, 200)}` };
      }
      return { qr, error: null };
    } catch (e: any) {
      return { qr: null, error: e.message || 'Erro de rede ao conectar à Evolution API' };
    }
  },

  async restartInstance(apiUrl: string, apiKey: string, instanceName: string): Promise<void> {
    const res = await fetch(`${apiUrl}/instance/restart/${instanceName}`, {
      method: 'PUT',
      headers: this.headers(apiKey),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => `status ${res.status}`);
      throw new Error(`Erro ao reiniciar instância: ${body}`);
    }
  },

  async logoutInstance(apiUrl: string, apiKey: string, instanceName: string): Promise<void> {
    const res = await fetch(`${apiUrl}/instance/logout/${instanceName}`, {
      method: 'DELETE',
      headers: this.headers(apiKey),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => `status ${res.status}`);
      throw new Error(`Erro ao desconectar instância: ${body}`);
    }
  },

  async getChats(apiUrl: string, apiKey: string, instanceName: string): Promise<any[]> {
    const res = await fetch(`${apiUrl}/chat/findChats/${instanceName}`, {
      method: 'POST',
      headers: this.headers(apiKey),
      body: JSON.stringify({}),
    });
    if (!res.ok) throw new Error(`Erro ${res.status} ao buscar conversas`);
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  },

  async getMessages(apiUrl: string, apiKey: string, instanceName: string, remoteJid: string): Promise<any[]> {
    const res = await fetch(`${apiUrl}/chat/findMessages/${instanceName}`, {
      method: 'POST',
      headers: this.headers(apiKey),
      body: JSON.stringify({ where: { key: { remoteJid } }, limit: 60 }),
    });
    if (!res.ok) throw new Error(`Erro ${res.status} ao buscar mensagens`);
    const data = await res.json();
    return data?.messages?.records || [];
  },

  async sendText(apiUrl: string, apiKey: string, instanceName: string, phone: string, text: string): Promise<void> {
    const res = await fetch(`${apiUrl}/message/sendText/${instanceName}`, {
      method: 'POST',
      headers: this.headers(apiKey),
      body: JSON.stringify({ number: phone, text }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => `status ${res.status}`);
      throw new Error(`Falha ao enviar para ${phone}: ${body}`);
    }
  },

  async sendImage(apiUrl: string, apiKey: string, instanceName: string, phone: string, imageUrl: string, caption = ''): Promise<void> {
    const res = await fetch(`${apiUrl}/message/sendMedia/${instanceName}`, {
      method: 'POST',
      headers: this.headers(apiKey),
      body: JSON.stringify({ number: phone, mediatype: 'image', media: imageUrl, caption }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => `status ${res.status}`);
      throw new Error(`Falha ao enviar imagem para ${phone}: ${body}`);
    }
  },

  // ── Contacts ─────────────────────────────────────────────────
  async listContacts(userId: string): Promise<WaContact[]> {
    const { data, error } = await supabase
      .from('whatsapp_contacts')
      .select('*')
      .eq('user_id', userId)
      .order('name');
    if (error) throw new Error(error.message);
    return data || [];
  },

  async addContact(userId: string, name: string, phone: string): Promise<WaContact> {
    const clean = phone.replace(/\D/g, '');
    const { data, error } = await supabase
      .from('whatsapp_contacts')
      .insert({ user_id: userId, name, phone: clean, is_active: true })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async deleteContact(id: string): Promise<void> {
    const { error } = await supabase.from('whatsapp_contacts').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async importContacts(userId: string, rows: { name: string; phone: string }[]): Promise<number> {
    const records = rows.map(r => ({
      user_id: userId,
      name: r.name.trim(),
      phone: r.phone.replace(/\D/g, ''),
      is_active: true,
    })).filter(r => r.phone.length >= 10);

    const { data, error } = await supabase
      .from('whatsapp_contacts')
      .upsert(records, { onConflict: 'user_id,phone', ignoreDuplicates: true })
      .select();
    if (error) throw new Error(error.message);
    return data?.length || 0;
  },

  // ── Campaigns ─────────────────────────────────────────────────
  async listCampaigns(userId: string): Promise<WaCampaign[]> {
    const { data, error } = await supabase
      .from('whatsapp_campaigns')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return data || [];
  },

  async createCampaign(campaign: Omit<WaCampaign, 'id' | 'created_at'>): Promise<WaCampaign> {
    const { data, error } = await supabase
      .from('whatsapp_campaigns')
      .insert(campaign)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  },

  async updateCampaignStatus(id: string, status: WaCampaign['status'], sentCount?: number): Promise<void> {
    const updates: any = { status };
    if (sentCount !== undefined) updates.sent_count = sentCount;
    const { error } = await supabase.from('whatsapp_campaigns').update(updates).eq('id', id);
    if (error) throw new Error(error.message);
  },

  // ── Storage ───────────────────────────────────────────────────
  async uploadEncarteImage(blob: Blob, userId: string): Promise<string> {
    const fileName = `${userId}/campanha_${Date.now()}.png`;
    const { error } = await supabase.storage
      .from('user-logos')
      .upload(fileName, blob, { contentType: 'image/png', upsert: true });
    if (error) throw new Error(error.message);
    const { data: { publicUrl } } = supabase.storage.from('user-logos').getPublicUrl(fileName);
    return publicUrl;
  },
};
