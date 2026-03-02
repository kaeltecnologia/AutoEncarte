
// Este arquivo foi substituído pela implementação real em lib/supabase.ts
// Mantendo apenas para compatibilidade de rotas se necessário, mas recomendamos usar lib/supabase.ts
export const supabaseMock = {
  auth: {
    getUser: () => JSON.parse(localStorage.getItem('autoencarte_user') || 'null'),
    signOut: () => localStorage.removeItem('autoencarte_user'),
    signIn: async (email: string) => {
      const user = { id: 'mock-uuid', email };
      localStorage.setItem('autoencarte_user', JSON.stringify(user));
      return { data: { user }, error: null };
    },
    signUp: async (email: string) => {
      const user = { id: 'mock-uuid', email };
      localStorage.setItem('autoencarte_user', JSON.stringify(user));
      return { data: { user }, error: null };
    }
  },
  products: {
    list: async (userId: string) => {
      return JSON.parse(localStorage.getItem(`products_${userId}`) || '[]');
    },
    insert: async (product: any) => {
      const userId = product.user_id;
      const products = JSON.parse(localStorage.getItem(`products_${userId}`) || '[]');
      const newProduct = { 
        ...product, 
        id: Math.random().toString(36).substr(2, 9), 
        created_at: new Date().toISOString() 
      };
      localStorage.setItem(`products_${userId}`, JSON.stringify([...products, newProduct]));
      return { data: newProduct, error: null };
    },
    delete: async (id: string) => {
      const user = JSON.parse(localStorage.getItem('autoencarte_user') || 'null');
      if (user) {
        const products = JSON.parse(localStorage.getItem(`products_${user.id}`) || '[]');
        localStorage.setItem(`products_${user.id}`, JSON.stringify(products.filter((p: any) => p.id !== id)));
      }
      return { error: null };
    }
  },
  campaigns: {
    list: async (userId: string) => {
      return JSON.parse(localStorage.getItem(`campaigns_${userId}`) || '[]');
    },
    insert: async (campaign: any) => {
      const userId = campaign.user_id;
      const campaigns = JSON.parse(localStorage.getItem(`campaigns_${userId}`) || '[]');
      const newCampaign = { 
        ...campaign, 
        id: Math.random().toString(36).substr(2, 9), 
        created_at: new Date().toISOString() 
      };
      localStorage.setItem(`campaigns_${userId}`, JSON.stringify([...campaigns, newCampaign]));
      return { data: newCampaign, error: null };
    }
  },
  templates: {
    list: async () => {
      return JSON.parse(localStorage.getItem('templates') || '[]');
    },
    insert: async (template: any) => {
      const templates = JSON.parse(localStorage.getItem('templates') || '[]');
      const newTemplate = { 
        ...template, 
        id: Math.random().toString(36).substr(2, 9), 
        created_at: new Date().toISOString() 
      };
      localStorage.setItem('templates', JSON.stringify([...templates, newTemplate]));
      return { data: newTemplate, error: null };
    }
  }
};
