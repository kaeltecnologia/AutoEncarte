-- SQL para configurar o banco de dados do AutoEncarte no Supabase
-- Seguindo rigorosamente a estrutura solicitada no Turno 38

-- 1. Tabela de Segmentos
CREATE TABLE IF NOT EXISTS segments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Tabela de Produtos Globais
CREATE TABLE IF NOT EXISTS global_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    segment_id UUID REFERENCES segments(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    image_url TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Tabela de Produtos do Usuário
CREATE TABLE IF NOT EXISTS user_products (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    image_url TEXT NOT NULL,
    origin TEXT CHECK (origin IN ('user', 'global')) DEFAULT 'user',
    global_product_id UUID NULL,
    is_favorite BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Tabela de Logos do Usuário
CREATE TABLE IF NOT EXISTS user_logos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Tabela de Background Templates (Modelos de Fundo)
CREATE TABLE IF NOT EXISTS background_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Atualizar políticas para background_templates
DROP POLICY IF EXISTS "Read background templates" ON background_templates;
CREATE POLICY "Read background templates" ON background_templates FOR SELECT TO authenticated USING (user_id IS NULL OR auth.uid() = user_id);
CREATE POLICY "Insert background templates" ON background_templates FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 6. Tabela: users (Perfil estendido do auth.users)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nome TEXT,
    email TEXT,
    role TEXT CHECK (role IN ('USER', 'SUPERADMIN')) DEFAULT 'USER',
    status TEXT CHECK (status IN ('ATIVO', 'PAUSADO', 'CANCELADO')) DEFAULT 'ATIVO',
    mensalidade_valor DECIMAL(10,2) DEFAULT 0.00,
    logo_url TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Tabela: encartes (Registros de encartes gerados)
CREATE TABLE IF NOT EXISTS encartes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    template_id UUID, -- Referência ao background_template ou modelo
    total_produtos INTEGER DEFAULT 0,
    metadata_json JSONB NOT NULL, -- Armazena toda a configuração do encarte
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Tabela: avisos (Sistema de notificações administrativas)
CREATE TABLE IF NOT EXISTS avisos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    titulo TEXT NOT NULL,
    mensagem TEXT NOT NULL,
    tipo_exibicao TEXT CHECK (tipo_exibicao IN ('ALWAYS', 'ONCE_A_DAY', 'ONCE')) DEFAULT 'ONCE',
    dias_duracao INTEGER DEFAULT 7,
    ativo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Tabela: avisos_visualizacoes (Controle de quem viu o quê)
CREATE TABLE IF NOT EXISTS avisos_visualizacoes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    aviso_id UUID REFERENCES avisos(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    visualizado_em TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Habilitar RLS (Row Level Security)
ALTER TABLE segments ENABLE ROW LEVEL SECURITY;
ALTER TABLE global_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_logos ENABLE ROW LEVEL SECURITY;
ALTER TABLE background_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE encartes ENABLE ROW LEVEL SECURITY;
ALTER TABLE avisos ENABLE ROW LEVEL SECURITY;
ALTER TABLE avisos_visualizacoes ENABLE ROW LEVEL SECURITY;

-- 11. Políticas de Segurança (RLS)

-- Segments & Global Products: Leitura para todos autenticados
CREATE POLICY "Read segments" ON segments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Read global products" ON global_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Read background templates" ON background_templates FOR SELECT TO authenticated USING (true);
CREATE POLICY "Read avisos" ON avisos FOR SELECT TO authenticated USING (ativo = true);

-- User specific data: Acesso apenas ao dono
CREATE POLICY "Manage own products" ON user_products FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Manage own logos" ON user_logos FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Manage own encartes" ON encartes FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Manage own views" ON avisos_visualizacoes FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Read own profile" ON users FOR SELECT TO authenticated USING (auth.uid() = id);

-- Superadmin: Acesso total
CREATE POLICY "Superadmin manage all" ON users FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'SUPERADMIN')
);
CREATE POLICY "Superadmin manage avisos" ON avisos FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'SUPERADMIN')
);

-- 12. Trigger para criação automática de perfil
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, nome, email, role, status)
  VALUES (new.id, new.raw_user_meta_data->>'full_name', new.email,
    CASE WHEN new.email = 'admin@autoencarte.com' THEN 'SUPERADMIN' ELSE 'USER' END,
    'ATIVO');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 13. Índices para Performance
CREATE INDEX IF NOT EXISTS idx_user_products_user_id ON user_products(user_id);
CREATE INDEX IF NOT EXISTS idx_encartes_user_id ON encartes(user_id);
CREATE INDEX IF NOT EXISTS idx_encartes_created_at ON encartes(created_at);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_avisos_ativo ON avisos(ativo);

-- 14. Dados Iniciais
INSERT INTO background_templates (name, image_url) VALUES 
('Ofertas de Verão', 'https://picsum.photos/seed/summer/1080/1920'),
('Black Friday', 'https://picsum.photos/seed/blackfriday/1080/1920'),
('Hortifruti Fresco', 'https://picsum.photos/seed/fresh/1080/1920'),
('Carnes e Churrasco', 'https://picsum.photos/seed/meat/1080/1920'),
('Limpeza Pesada', 'https://picsum.photos/seed/cleaning/1080/1920'),
('Padaria e Café', 'https://picsum.photos/seed/bakery/1080/1920'),
('Minimalista Branco', 'https://picsum.photos/seed/white/1080/1920'),
('Elegante Escuro', 'https://picsum.photos/seed/dark/1080/1920'),
('Azul Corporativo', 'https://picsum.photos/seed/blue/1080/1920'),
('Eco Sustentável', 'https://picsum.photos/seed/eco/1080/1920'),
('Hortifruti Premium', 'https://picsum.photos/seed/horti/1080/1920'),
('Super Ofertas Vermelho', 'https://picsum.photos/seed/offers/1080/1920')
-- 15. Configuração de Storage (IMPORTANTE: Execute no SQL Editor do Supabase)
-- Essas linhas criam o bucket e as permissões necessárias para o upload de logos.

/*
-- 1. Criar o bucket de logos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('user-logos', 'user-logos', true) 
ON CONFLICT (id) DO NOTHING;

-- 2. Garantir que a tabela user_logos tem a coluna correta (caso tenha sido criada incompleta)
DO $$ 
BEGIN 
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='user_logos' AND column_name='image_url') THEN
        ALTER TABLE user_logos ADD COLUMN image_url TEXT NOT NULL;
    END IF;
END $$;

-- 3. Remover políticas antigas para evitar erro de "already exists"
DROP POLICY IF EXISTS "Logo Public Read" ON storage.objects;
DROP POLICY IF EXISTS "Logo Authenticated Upload" ON storage.objects;
DROP POLICY IF EXISTS "Logo Owner Delete" ON storage.objects;

-- 4. Criar novas políticas
CREATE POLICY "Logo Public Read" ON storage.objects FOR SELECT USING (bucket_id = 'user-logos');
CREATE POLICY "Logo Authenticated Upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'user-logos');
CREATE POLICY "Logo Owner Delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'user-logos');
*/

-- 15b. Tabela de Molduras de Preço
CREATE TABLE IF NOT EXISTS frames (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    image_url TEXT NOT NULL,
    category TEXT CHECK (category IN ('promo', 'desconto', 'oferta', 'custom')) DEFAULT 'promo',
    is_global BOOLEAN DEFAULT TRUE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE frames ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read frames" ON frames FOR SELECT TO authenticated USING (is_global = true OR auth.uid() = user_id);
CREATE POLICY "Manage own frames" ON frames FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Superadmin manage frames" ON frames FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'SUPERADMIN')
);

-- 15c. Tabela de Textos Pré-definidos
CREATE TABLE IF NOT EXISTS predefined_texts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    text TEXT NOT NULL,
    category TEXT CHECK (category IN ('header', 'promo', 'footer', 'custom')) DEFAULT 'promo',
    is_global BOOLEAN DEFAULT TRUE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT TRUE
);

ALTER TABLE predefined_texts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read predefined texts" ON predefined_texts FOR SELECT TO authenticated USING (is_global = true OR auth.uid() = user_id);
CREATE POLICY "Manage own predefined texts" ON predefined_texts FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Superadmin manage predefined texts" ON predefined_texts FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'SUPERADMIN')
);

-- Dados Iniciais para Textos Pré-definidos
INSERT INTO predefined_texts (text, category, is_global) VALUES
('SUPER OFERTA!', 'promo', true),
('IMPERDÍVEL!', 'promo', true),
('PROMOÇÃO DO DIA', 'promo', true),
('MEGA DESCONTO', 'promo', true),
('OFERTA ESPECIAL', 'promo', true),
('LIQUIDAÇÃO TOTAL', 'promo', true),
('COMPRE JÁ!', 'promo', true),
('LEVE MAIS, PAGUE MENOS', 'promo', true),
('OFERTAS DA SEMANA', 'header', true),
('PROMOÇÕES EXCLUSIVAS', 'header', true),
('VÁLIDO ENQUANTO DURAR O ESTOQUE', 'footer', true),
('*IMAGENS MERAMENTE ILUSTRATIVAS', 'footer', true);

-- 16. Tabela de Ativos (Brasões, Figurinhas, Marcas d'água, Ícones de Preço)
CREATE TABLE IF NOT EXISTS assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    type TEXT CHECK (type IN ('brasao', 'sticker', 'watermark', 'price_icon')) NOT NULL,
    category TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Habilitar RLS para assets
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;

-- Políticas para assets
CREATE POLICY "Read assets" ON assets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Superadmin manage assets" ON assets FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'SUPERADMIN')
);

-- Dados Iniciais para Assets
INSERT INTO assets (name, url, type, category) VALUES 
('Super Oferta', 'https://picsum.photos/seed/superoferta/200/200', 'brasao', 'Promoção'),
('Mega Desconto', 'https://picsum.photos/seed/megadesconto/200/200', 'brasao', 'Promoção'),
('Mulher Feliz', 'https://picsum.photos/seed/happywoman/200/200', 'sticker', 'Pessoas'),
('Homem Feliz', 'https://picsum.photos/seed/happyman/200/200', 'sticker', 'Pessoas'),
('Cachorro Feliz', 'https://picsum.photos/seed/happydog/200/200', 'sticker', 'Animais'),
('Frutas', 'https://picsum.photos/seed/fruits/200/200', 'sticker', 'Alimentos'),
('Textura Ondas', 'https://picsum.photos/seed/waves/1080/1920', 'watermark', 'Texturas'),
('Textura Pontos', 'https://picsum.photos/seed/dots/1080/1920', 'watermark', 'Texturas');
