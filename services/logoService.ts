import { supabase } from '../lib/supabase';

export const logoService = {
  async listUserLogos(userId: string) {
    const { data, error } = await supabase
      .from('user_logos')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return { data };
  },

  async uploadLogo(userId: string, file: File) {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Math.random()}.${fileExt}`;
    const filePath = `logos/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('public')
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('public')
      .getPublicUrl(filePath);

    const { data, error } = await supabase
      .from('user_logos')
      .insert({
        user_id: userId,
        image_url: publicUrl,
        name: file.name
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};
