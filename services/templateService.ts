import { supabase } from '../lib/supabase';
import { BackgroundTemplate } from '../types';

export const templateService = {
  async list(): Promise<BackgroundTemplate[]> {
    const { data, error } = await supabase
      .from('background_templates')
      .select('*')
      .order('name');
    
    if (error) throw error;
    return data || [];
  },

  async insert(template: Omit<BackgroundTemplate, 'id' | 'created_at'>): Promise<BackgroundTemplate> {
    const { data, error } = await supabase
      .from('background_templates')
      .insert(template)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<BackgroundTemplate>): Promise<BackgroundTemplate> {
    const { data, error } = await supabase
      .from('background_templates')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('background_templates')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  }
};
