import { supabase } from '../lib/supabase';
import { BackgroundTemplate, UserLogo, Encarte, EncarteConfig, Asset, Frame, PredefinedText } from '../types';

export const generatorService = {
  // Assets (Brasões, Stickers, Watermarks)
  async listAssets(type?: Asset['type']): Promise<Asset[]> {
    try {
      let query = supabase.from('assets').select('*').eq('is_active', true);
      if (type) {
        query = query.eq('type', type);
      }
      const { data, error } = await query.order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch (err) {
      console.warn('Assets table not found or error, using fallback:', err);
      // Fallback data for demo/recovery
      const fallbackAssets: Asset[] = [
        { id: 'f1', name: 'Super Oferta', url: 'https://picsum.photos/seed/superoferta/200/200', type: 'brasao', is_active: true, created_at: '' },
        { id: 'f2', name: 'Mega Desconto', url: 'https://picsum.photos/seed/megadesconto/200/200', type: 'brasao', is_active: true, created_at: '' },
        { id: 'f3', name: 'Mulher Feliz', url: 'https://picsum.photos/seed/happywoman/200/200', type: 'sticker', is_active: true, created_at: '' },
        { id: 'f4', name: 'Homem Feliz', url: 'https://picsum.photos/seed/happyman/200/200', type: 'sticker', is_active: true, created_at: '' },
        { id: 'f5', name: 'Cachorro Feliz', url: 'https://picsum.photos/seed/happydog/200/200', type: 'sticker', is_active: true, created_at: '' },
        { id: 'f6', name: 'Frutas', url: 'https://picsum.photos/seed/fruits/200/200', type: 'sticker', is_active: true, created_at: '' },
        { id: 'f7', name: 'Textura Ondas', url: 'https://picsum.photos/seed/waves/1080/1920', type: 'watermark', is_active: true, created_at: '' },
        { id: 'f8', name: 'Textura Pontos', url: 'https://picsum.photos/seed/dots/1080/1920', type: 'watermark', is_active: true, created_at: '' }
      ];
      return type ? fallbackAssets.filter(a => a.type === type) : fallbackAssets;
    }
  },

  // Background Templates
  async listBackgroundTemplates(): Promise<BackgroundTemplate[]> {
    const { data, error } = await supabase
      .from('background_templates')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async uploadBackground(file: File, userId: string): Promise<BackgroundTemplate> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/bg_${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('user-logos')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      throw new Error(`Erro no upload: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('user-logos')
      .getPublicUrl(fileName);

    // Tenta inserir com user_id
    const { data, error } = await supabase
      .from('background_templates')
      .insert({
        user_id: userId,
        name: `Upload ${new Date().toLocaleDateString('pt-BR')}`,
        image_url: publicUrl,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      // RLS provavelmente não permite INSERT para usuários comuns.
      // Execute no Supabase SQL Editor:
      //   CREATE POLICY "users_insert_own_backgrounds"
      //   ON background_templates FOR INSERT
      //   WITH CHECK (auth.uid() = user_id);
      throw new Error(
        `Erro ao salvar fundo no banco: ${error.message} (código: ${error.code}). ` +
        `Verifique se a política RLS da tabela background_templates permite INSERT.`
      );
    }
    return data;
  },

  // User Logos
  async listUserLogos(userId: string): Promise<UserLogo[]> {
    const { data, error } = await supabase
      .from('user_logos')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async uploadLogo(file: File, userId: string): Promise<UserLogo> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    // Upload to bucket 'user-logos'
    const { error: uploadError } = await supabase.storage
      .from('user-logos')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      throw new Error(`Erro no upload: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('user-logos')
      .getPublicUrl(fileName);

    const { data, error } = await supabase
      .from('user_logos')
      .insert({
        user_id: userId,
        image_url: publicUrl,
        url: publicUrl // Envia para ambas as colunas para garantir compatibilidade
      })
      .select()
      .single();

    if (error) {
      console.error('Database insert error:', error);
      throw new Error(`Erro ao salvar no banco: ${error.message}`);
    }
    return data;
  },

  // Encartes (Saved Models/History)
  async listEncartes(userId: string): Promise<Encarte[]> {
    const { data, error } = await supabase
      .from('encartes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async saveEncarte(userId: string, config: EncarteConfig): Promise<Encarte> {
    const total_produtos = config.highlightProducts.length + config.secondaryProducts.length;
    
    const { data, error } = await supabase
      .from('encartes')
      .insert({
        user_id: userId,
        template_id: config.backgroundTemplateId,
        total_produtos,
        metadata_json: config
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteEncarte(id: string): Promise<void> {
    const { error } = await supabase
      .from('encartes')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  // Frames (Molduras de Preço)
  async listFrames(): Promise<Frame[]> {
    try {
      const { data, error } = await supabase
        .from('frames')
        .select('*')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    } catch {
      return [];
    }
  },

  async uploadFrame(file: File, userId: string, name: string, category: Frame['category'] = 'custom'): Promise<Frame> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/frame_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('user-logos')
      .upload(fileName, file, { cacheControl: '3600', upsert: true });

    if (uploadError) throw new Error(`Erro no storage: ${uploadError.message}`);

    const { data: { publicUrl } } = supabase.storage.from('user-logos').getPublicUrl(fileName);

    // Tenta inserir com is_global; se a coluna não existir, tenta sem ela
    try {
      const { data, error } = await supabase
        .from('frames')
        .insert({ user_id: userId, name, image_url: publicUrl, category, is_global: false, is_active: true })
        .select()
        .single();
      if (error) throw error;
      return data;
    } catch {
      const { data, error } = await supabase
        .from('frames')
        .insert({ user_id: userId, name, image_url: publicUrl, category, is_active: true })
        .select()
        .single();
      if (error) throw new Error(`Erro no banco: ${error.message}`);
      return data;
    }
  },

  // Assets — upload e exclusão pelo usuário
  async uploadAsset(file: File, userId: string | null, type: 'brasao' | 'sticker', name: string): Promise<Asset> {
    const fileExt = file.name.split('.').pop();
    // Para storage sempre precisamos de um path válido; usa userId real ou 'global'
    const storageUserId = userId || 'global';
    const fileName = `${storageUserId}/${type}_${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('user-logos')
      .upload(fileName, file, { cacheControl: '3600', upsert: true });

    if (uploadError) throw new Error(`Erro no storage: ${uploadError.message}`);

    const { data: { publicUrl } } = supabase.storage.from('user-logos').getPublicUrl(fileName);

    // Tenta inserir com user_id (pode ser null para assets globais de admin)
    const { data, error } = await supabase
      .from('assets')
      .insert({ name, url: publicUrl, type, user_id: userId, is_active: true })
      .select()
      .single();

    if (error) throw new Error(`Erro no banco: ${error.message}`);
    return data;
  },

  async deleteAsset(id: string): Promise<void> {
    const { error } = await supabase.from('assets').delete().eq('id', id);
    if (error) throw error;
  },

  // Predefined Texts (Textos Pré-definidos)
  async listPredefinedTexts(): Promise<PredefinedText[]> {
    try {
      const { data, error } = await supabase
        .from('predefined_texts')
        .select('*')
        .eq('is_active', true)
        .order('category');
      if (error) throw error;
      return data || [];
    } catch {
      // fallback para textos embutidos se a tabela ainda não existir
      return [
        { id: 'pt1', text: 'SUPER OFERTA!', category: 'promo', is_global: true, is_active: true },
        { id: 'pt2', text: 'IMPERDÍVEL!', category: 'promo', is_global: true, is_active: true },
        { id: 'pt3', text: 'PROMOÇÃO DO DIA', category: 'promo', is_global: true, is_active: true },
        { id: 'pt4', text: 'MEGA DESCONTO', category: 'promo', is_global: true, is_active: true },
        { id: 'pt5', text: 'OFERTA ESPECIAL', category: 'promo', is_global: true, is_active: true },
        { id: 'pt6', text: 'LIQUIDAÇÃO TOTAL', category: 'promo', is_global: true, is_active: true },
        { id: 'pt7', text: 'OFERTAS DA SEMANA', category: 'header', is_global: true, is_active: true },
        { id: 'pt8', text: 'VÁLIDO ENQUANTO DURAR O ESTOQUE', category: 'footer', is_global: true, is_active: true },
      ];
    }
  },
};
