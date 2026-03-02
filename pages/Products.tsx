
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { productService } from '../services/productService';
import { storageService } from '../services/storageService';
import { Segment, GlobalProduct, UserProduct } from '../types';

type TabType = 'user' | 'global';

const Products: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('user');
  const [userProducts, setUserProducts] = useState<UserProduct[]>([]);
  const [globalProducts, setGlobalProducts] = useState<GlobalProduct[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<string>('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<UserProduct | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [formName, setFormName] = useState('');

  const [userPage, setUserPage] = useState(0);
  const [globalPage, setGlobalPage] = useState(0);
  const [userTotal, setUserTotal] = useState(0);
  const [globalTotal, setGlobalTotal] = useState(0);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      setUser(user);
      // Auto-seleciona o segmento do usuário na aba global
      if (user) {
        const { data: profile } = await supabase
          .from('users')
          .select('segment_id')
          .eq('id', user.id)
          .maybeSingle();
        if (profile?.segment_id) setSelectedSegment(profile.segment_id);
      }
    });
    fetchSegments();
  }, []);

  const fetchSegments = async () => {
    try {
      const data = await productService.listSegments();
      setSegments(data);
    } catch (err) {
      console.error("Erro ao carregar segmentos:", err);
    }
  };

  const fetchUserProducts = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const { data, count } = await productService.listUserProducts(user.id, userPage);
      setUserProducts(data);
      setUserTotal(count || 0);
    } catch (err) {
      console.error("Erro ao carregar produtos do usuário:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchGlobalProducts = async () => {
    setIsLoading(true);
    try {
      const { data, count } = await productService.listGlobalProducts(selectedSegment || undefined, globalPage);
      setGlobalProducts(data);
      setGlobalTotal(count || 0);
    } catch (err) {
      console.error("Erro ao carregar produtos globais:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'user') {
      fetchUserProducts();
    } else {
      fetchGlobalProducts();
    }
  }, [user, activeTab, userPage, globalPage, selectedSegment]);

  const handleEdit = (product: UserProduct) => {
    setEditingProduct(product);
    setFormName(product.name);
    setPreviewUrl(product.image_url);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;
    try {
      await productService.deleteUserProduct(id);
      fetchUserProducts();
    } catch (err) {
      alert('Erro ao excluir produto.');
    }
  };

  const toggleFavorite = async (product: UserProduct) => {
    try {
      await productService.toggleFavorite(product.id, !!product.is_favorite);
      fetchUserProducts();
    } catch (err) {
      console.warn("Favoritos indisponível.");
    }
  };

  const handleImport = async (product: GlobalProduct) => {
    if (!user) return;
    try {
      setIsLoading(true);
      await productService.importGlobalProduct(product, user.id);
      alert('Produto adicionado aos seus itens!');
      if (activeTab === 'user') fetchUserProducts();
    } catch (err: any) {
      alert('Erro ao importar: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    if (!formName.trim()) {
      alert("O nome do produto é obrigatório.");
      return;
    }

    setIsLoading(true);

    try {
      let finalImageUrl = editingProduct?.image_url || '';

      if (selectedFile) {
        finalImageUrl = await storageService.uploadProductImage(selectedFile, user.id);
      }

      if (!finalImageUrl) {
        throw new Error("Selecione uma imagem para o produto.");
      }

      if (editingProduct) {
        await productService.updateUserProduct(editingProduct.id, {
          name: formName,
          image_url: finalImageUrl
        });
      } else {
        await productService.createUserProduct({
          name: formName,
          image_url: finalImageUrl,
          user_id: user.id
        });
      }

      closeModal();
      fetchUserProducts();
    } catch (err: any) {
      console.error('Erro ao salvar produto:', err);
      alert('Erro ao salvar: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setFormName('');
    setSelectedFile(null);
    setPreviewUrl('');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Catálogo de Produtos</h1>
          <p className="text-gray-600">Gerencie seus itens ou utilize nossa base profissional.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-bold shadow-lg hover:bg-indigo-700 transition-all flex items-center gap-2"
        >
          <i className="fa-solid fa-plus"></i>
          Novo Produto
        </button>
      </header>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('user')}
          className={`px-6 py-3 font-bold text-sm transition-all border-b-2 ${
            activeTab === 'user' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Meus Produtos ({userTotal})
        </button>
        <button
          onClick={() => setActiveTab('global')}
          className={`px-6 py-3 font-bold text-sm transition-all border-b-2 ${
            activeTab === 'global' 
              ? 'border-indigo-600 text-indigo-600' 
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Base AutoEncarte ({globalTotal})
        </button>
      </div>

      {/* Filters for Global */}
      {activeTab === 'global' && (
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => { setSelectedSegment(''); setGlobalPage(0); }}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
              selectedSegment === '' 
                ? 'bg-indigo-600 text-white' 
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            Todos
          </button>
          {segments.map(segment => (
            <button
              key={segment.id}
              onClick={() => { setSelectedSegment(segment.id); setGlobalPage(0); }}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                selectedSegment === segment.id 
                  ? 'bg-indigo-600 text-white' 
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {segment.name}
            </button>
          ))}
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {activeTab === 'user' ? (
          userProducts.map(product => (
            <div key={product.id} className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative transition-all hover:shadow-md">
              <div className="absolute top-2 left-2 z-10 flex flex-col gap-2">
                <button 
                  onClick={() => toggleFavorite(product)}
                  className="w-8 h-8 bg-white/90 rounded-full shadow-sm flex items-center justify-center transition-transform hover:scale-110"
                >
                  <i className={`fa-solid fa-heart ${product.is_favorite ? 'text-red-500' : 'text-gray-200'}`}></i>
                </button>
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase ${
                  product.origin === 'global' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                }`}>
                  {product.origin === 'global' ? 'Importado' : 'Meu Produto'}
                </span>
              </div>
              
              <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-2">
                <button 
                  onClick={() => handleEdit(product)}
                  className="w-8 h-8 bg-white text-indigo-600 rounded-full shadow-lg flex items-center justify-center hover:bg-indigo-50"
                >
                  <i className="fa-solid fa-pencil text-xs"></i>
                </button>
                <button 
                  onClick={() => handleDelete(product.id)}
                  className="w-8 h-8 bg-white text-red-600 rounded-full shadow-lg flex items-center justify-center hover:bg-red-50"
                >
                  <i className="fa-solid fa-trash-can text-xs"></i>
                </button>
              </div>

              <div className="aspect-square bg-white p-4 flex items-center justify-center">
                <img src={product.image_url} alt={product.name} className="max-h-full max-w-full object-contain" />
              </div>
              <div className="p-4 bg-gray-50 border-t">
                <h3 className="font-bold text-gray-800 text-sm truncate uppercase">{product.name}</h3>
                <div className="flex justify-between items-center mt-1">
                  <p className="text-[10px] text-gray-400 uppercase">ID: {product.id.slice(0,8)}</p>
                </div>
              </div>
            </div>
          ))
        ) : (
          globalProducts.map(product => (
            <div key={product.id} className="group bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden relative transition-all hover:shadow-md">
              <div className="absolute top-2 left-2 z-10">
                <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-[8px] font-bold uppercase">
                  Base AutoEncarte
                </span>
              </div>
              
              <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => handleImport(product)}
                  className="bg-white text-indigo-600 px-3 py-1.5 rounded-lg shadow-lg text-[10px] font-bold hover:bg-indigo-50 flex items-center gap-1"
                >
                  <i className="fa-solid fa-download"></i>
                  Importar
                </button>
              </div>

              <div className="aspect-square bg-white p-4 flex items-center justify-center">
                <img src={product.image_url} alt={product.name} className="max-h-full max-w-full object-contain" />
              </div>
              <div className="p-4 bg-gray-50 border-t">
                <h3 className="font-bold text-gray-800 text-sm truncate uppercase">{product.name}</h3>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="flex justify-center gap-4 py-8">
        <button
          disabled={(activeTab === 'user' ? userPage === 0 : globalPage === 0) || isLoading}
          onClick={() => activeTab === 'user' ? setUserPage(p => p - 1) : setGlobalPage(p => p - 1)}
          className="px-4 py-2 border rounded-lg text-sm font-bold disabled:opacity-30 hover:bg-gray-50"
        >
          Anterior
        </button>
        <button
          disabled={(activeTab === 'user' ? (userPage + 1) * 20 >= userTotal : (globalPage + 1) * 20 >= globalTotal) || isLoading}
          onClick={() => activeTab === 'user' ? setUserPage(p => p + 1) : setGlobalPage(p => p + 1)}
          className="px-4 py-2 border rounded-lg text-sm font-bold disabled:opacity-30 hover:bg-gray-50"
        >
          Próxima
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">{editingProduct ? 'Editar Produto' : 'Novo Produto'}</h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600">
                <i className="fa-solid fa-times"></i>
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Nome do Produto</label>
                <input 
                  required
                  type="text" 
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  className="w-full px-4 py-2.5 border rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                  placeholder="Ex: Leite Integral 1L"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Imagem {editingProduct && '(Opcional se manter a mesma)'}</label>
                <input 
                  type="file" 
                  accept="image/*"
                  onChange={handleFileChange}
                  className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>
              {previewUrl && (
                <div className="w-full aspect-square border rounded-xl overflow-hidden bg-gray-50 p-4 flex items-center justify-center">
                  <img src={previewUrl} alt="Preview" className="max-h-full max-w-full object-contain" />
                </div>
              )}
              <button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg disabled:opacity-50"
              >
                {isLoading ? 'Salvando...' : (editingProduct ? 'Atualizar Produto' : 'Cadastrar Produto')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;
