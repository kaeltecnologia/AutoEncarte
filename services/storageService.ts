import { supabase } from '../lib/supabase';

export const storageService = {
  async uploadProductImage(file: File, userId: string): Promise<string> {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const path = `users/${userId}/${fileName}`;

    const { data, error } = await supabase.storage
      .from('product-images')
      .upload(path, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (error) {
      console.error('Error uploading image:', error);
      throw error;
    }

    const { data: publicUrlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(path);

    return publicUrlData.publicUrl;
  },

  async uploadFlyer(base64: string, userId: string): Promise<string> {
    const res = await fetch(base64);
    const blob = await res.blob();
    const fileName = `flyers/${userId}/flyer_${Date.now()}.png`;

    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(fileName, blob, {
        contentType: 'image/png',
        upsert: true
      });

    if (uploadError) {
      console.error('Error uploading flyer:', uploadError);
      throw uploadError;
    }

    const { data } = supabase.storage
      .from('product-images')
      .getPublicUrl(fileName);

    return data.publicUrl;
  }
};
