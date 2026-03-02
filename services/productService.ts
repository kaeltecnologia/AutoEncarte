import { supabase } from '../lib/supabase';
import { UserProduct, GlobalProduct, Segment } from '../types';

export const productService = {
  async listSegments(): Promise<Segment[]> {
    const { data, error } = await supabase
      .from('segments')
      .select('*')
      .order('name');
    
    if (error) throw error;
    return data || [];
  },

  async listGlobalProducts(segmentId?: string, page = 0): Promise<{ data: GlobalProduct[], count: number }> {
    // Se filtrar por segmento, busca IDs via junction table
    let productIds: string[] | null = null;
    if (segmentId) {
      const { data: jRows } = await supabase
        .from('global_product_segments')
        .select('product_id')
        .eq('segment_id', segmentId);
      productIds = jRows?.map(r => r.product_id) || [];
      if (productIds.length === 0) return { data: [], count: 0 };
    }

    let query = supabase
      .from('global_products')
      .select('*', { count: 'exact' });

    if (productIds !== null) {
      query = query.in('id', productIds);
    }

    const { data, error, count } = await query
      .order('name')
      .range(page * 20, (page + 1) * 20 - 1);

    if (error) throw error;
    return { data: data || [], count: count || 0 };
  },

  async listUserProducts(userId: string, page = 0): Promise<{ data: UserProduct[], count: number }> {
    const { data, error, count } = await supabase
      .from('user_products')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .order('is_favorite', { ascending: false })
      .order('created_at', { ascending: false })
      .range(page * 20, (page + 1) * 20 - 1);

    if (error) throw error;
    return { data: data || [], count: count || 0 };
  },

  async createUserProduct(product: { name: string, image_url: string, user_id: string }): Promise<UserProduct> {
    const { data, error } = await supabase
      .from('user_products')
      .insert({
        ...product,
        origin: 'user',
        is_favorite: false
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating product:', error);
      throw error;
    }
    return data;
  },

  async importGlobalProduct(globalProduct: GlobalProduct, userId: string): Promise<UserProduct> {
    const { data, error } = await supabase
      .from('user_products')
      .insert({
        user_id: userId,
        name: globalProduct.name,
        image_url: globalProduct.image_url,
        origin: 'global',
        global_product_id: globalProduct.id,
        is_favorite: false
      })
      .select()
      .single();

    if (error) {
      console.error('Error importing product:', error);
      throw error;
    }
    return data;
  },

  async updateUserProduct(id: string, updates: Partial<UserProduct>): Promise<UserProduct> {
    const { data, error } = await supabase
      .from('user_products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async deleteUserProduct(id: string): Promise<void> {
    const { error } = await supabase
      .from('user_products')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async toggleFavorite(id: string, currentStatus: boolean): Promise<void> {
    const { error } = await supabase
      .from('user_products')
      .update({ is_favorite: !currentStatus })
      .eq('id', id);

    if (error) throw error;
  }
};
