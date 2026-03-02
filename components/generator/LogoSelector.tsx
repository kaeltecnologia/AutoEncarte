import React, { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { generatorService } from '../../services/generatorService';
import { UserLogo } from '../../types';

interface LogoSelectorProps {
  selectedUrl: string;
  onSelect: (url: string) => void;
}

const LogoSelector: React.FC<LogoSelectorProps> = ({ selectedUrl, onSelect }) => {
  const [logos, setLogos] = useState<UserLogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchLogos();
  }, []);

  const fetchLogos = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    
    try {
      const data = await generatorService.listUserLogos(user.id);
      setLogos(data);
      if (data.length > 0 && !selectedUrl) {
        onSelect(data[0].image_url);
      }
    } catch (err) {
      console.error("Error fetching logos:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    setUploading(true);
    try {
      const newLogo = await generatorService.uploadLogo(file, user.id);
      setLogos([newLogo, ...logos]);
      onSelect(newLogo.image_url);
    } catch (err: any) {
      alert(err.message || "Erro ao subir logo.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">Sua Identidade Visual</h2>
        <p className="text-gray-500">Selecione ou suba o logo da sua empresa para o encarte.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
        {/* Upload Button */}
        <label className="aspect-square rounded-2xl border-4 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50 transition-all group">
          <input type="file" className="hidden" accept="image/*" onChange={handleUpload} disabled={uploading} />
          {uploading ? (
            <i className="fa-solid fa-spinner fa-spin text-2xl text-indigo-600"></i>
          ) : (
            <>
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <i className="fa-solid fa-cloud-arrow-up text-xl"></i>
              </div>
              <span className="text-xs font-bold text-gray-500 uppercase">Subir Novo</span>
            </>
          )}
        </label>

        {logos.map(logo => {
          const logoUrl = logo.image_url || logo.url || '';
          return (
            <button
              key={logo.id}
              onClick={() => onSelect(logoUrl)}
              className={`group relative aspect-square rounded-2xl overflow-hidden border-4 bg-white p-4 transition-all ${
                selectedUrl === logoUrl 
                  ? 'border-indigo-600 ring-4 ring-indigo-100 shadow-xl' 
                  : 'border-transparent hover:border-indigo-200 shadow-sm'
              }`}
            >
              <img 
                src={logoUrl} 
                alt="Logo"
                className="w-full h-full object-contain transition-transform group-hover:scale-105"
              />
              {selectedUrl === logoUrl && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-md">
                  <i className="fa-solid fa-check text-[10px]"></i>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedUrl && (
        <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100 flex items-center gap-6">
          <div className="w-24 h-24 bg-white rounded-xl p-3 border border-indigo-200 flex items-center justify-center">
            <img src={selectedUrl} alt="Preview" className="max-w-full max-h-full object-contain" />
          </div>
          <div>
            <h4 className="font-bold text-indigo-900 uppercase text-xs tracking-widest mb-1">Logo Selecionado</h4>
            <p className="text-indigo-700 text-sm">Este logo será posicionado automaticamente no topo do seu encarte.</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default LogoSelector;
