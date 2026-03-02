import React, { useRef } from 'react';
import { Upload, Check } from 'lucide-react';
import { useGenerator } from '../../context/GeneratorContext';
import { generatorService } from '../../services/generatorService';

const TemplateSelector: React.FC = () => {
  const { templates, config, updateConfig, userId, reloadTemplates, loading } = useGenerator();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setUploading(true);
    try {
      const newTemplate = await generatorService.uploadBackground(file, userId);
      await reloadTemplates();
      updateConfig({ backgroundTemplateId: newTemplate.image_url });
    } catch (err) {
      console.error(err);
      alert('Erro ao fazer upload do fundo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-3">
      {loading.templates ? (
        <div className="text-center py-4 text-gray-400 text-xs font-bold uppercase tracking-widest">
          Carregando templates...
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {/* Sem fundo */}
          <button
            onClick={() => updateConfig({ backgroundTemplateId: '' })}
            className={`aspect-[9/16] rounded-xl overflow-hidden border-2 transition-all flex items-center justify-center bg-gray-100 ${
              !config.backgroundTemplateId
                ? 'border-indigo-500 shadow-lg'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex flex-col items-center gap-1">
              {!config.backgroundTemplateId && <Check size={14} className="text-indigo-600" />}
              <span className="text-[9px] font-black text-gray-400 uppercase">Sem fundo</span>
            </div>
          </button>

          {templates.map(template => (
            <button
              key={template.id}
              onClick={() => updateConfig({ backgroundTemplateId: template.image_url })}
              className={`relative aspect-[9/16] rounded-xl overflow-hidden border-2 transition-all ${
                config.backgroundTemplateId === template.image_url
                  ? 'border-indigo-500 shadow-lg scale-[1.02]'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              title={template.name}
            >
              <img
                src={template.image_url}
                alt={template.name}
                className="absolute inset-0 w-full h-full object-cover"
              />
              {config.backgroundTemplateId === template.image_url && (
                <div className="absolute top-1 right-1 w-5 h-5 bg-indigo-500 rounded-full flex items-center justify-center shadow">
                  <Check size={10} className="text-white" />
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
      <button
        onClick={() => fileRef.current?.click()}
        disabled={uploading || !userId}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:border-indigo-300 hover:text-indigo-500 transition-all text-xs font-bold disabled:opacity-50"
      >
        <Upload size={14} />
        {uploading ? 'Enviando...' : 'Enviar fundo personalizado'}
      </button>
    </div>
  );
};

export default TemplateSelector;
