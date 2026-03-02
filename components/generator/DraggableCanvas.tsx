import React, { useState } from 'react';
import { Rnd } from 'react-rnd';
import { CanvasElement, EncarteConfig } from '../../types';
import { X, Layers, ArrowUp, ArrowDown, Type } from 'lucide-react';

interface DraggableCanvasProps {
  config: EncarteConfig;
  scale: number;
  onUpdateElement: (id: string, update: Partial<CanvasElement>) => void;
  onRemoveElement: (id: string) => void;
  isEditing: boolean;
  renderTextElement?: (el: CanvasElement) => React.ReactNode;
}

const DraggableCanvas: React.FC<DraggableCanvasProps> = ({
  config,
  scale,
  onUpdateElement,
  onRemoveElement,
  isEditing,
  renderTextElement,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!isEditing) {
    return (
      <div className="absolute inset-0 pointer-events-none z-50">
        {config.canvasElements.map((el) => (
          <div
            key={el.id}
            style={{
              position: 'absolute',
              left: el.x,
              top: el.y,
              width: el.width,
              height: el.height,
              zIndex: el.zIndex,
              transform: `rotate(${el.rotation || 0}deg)`,
            }}
          >
            {el.type === 'text' ? (
              renderTextElement ? renderTextElement(el) : (
                <div style={{
                  color: el.color || '#000',
                  fontSize: `${el.fontSize || 40}px`,
                  fontFamily: el.fontFamily || 'Inter',
                  fontWeight: el.bold ? 'bold' : '900',
                  fontStyle: el.italic ? 'italic' : 'normal',
                  textAlign: 'center',
                  width: '100%',
                  lineHeight: '1.1',
                  wordBreak: 'break-word',
                }}>
                  {el.text}
                </div>
              )
            ) : (
              <img src={el.url} alt="" className="w-full h-full object-contain" />
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50" onClick={() => setSelectedId(null)}>
      {config.canvasElements.map((el) => (
        <Rnd
          key={el.id}
          size={{ width: el.width, height: el.height }}
          position={{ x: el.x, y: el.y }}
          scale={scale}
          onDragStop={(e, d) => {
            onUpdateElement(el.id, { x: d.x, y: d.y });
          }}
          onResizeStop={(e, direction, ref, delta, position) => {
            onUpdateElement(el.id, {
              width: parseInt(ref.style.width),
              height: parseInt(ref.style.height),
              ...position,
            });
          }}
          onMouseDown={() => setSelectedId(el.id)}
          bounds="parent"
          cancel=".no-drag"
          className={`group ${selectedId === el.id ? 'z-[100]' : ''}`}
          style={{ zIndex: el.zIndex }}
        >
          <div 
            className={`relative w-full h-full border-2 transition-all ${
              selectedId === el.id ? 'border-indigo-500 bg-indigo-500/5' : 'border-transparent hover:border-indigo-300'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Controls */}
            {selectedId === el.id && (
              <div className="absolute -top-14 left-0 flex items-center gap-1 bg-white shadow-2xl rounded-2xl p-1.5 border border-gray-200 z-[110] no-drag">
                <button 
                  onClick={() => onRemoveElement(el.id)}
                  className="w-10 h-10 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                  title="Remover"
                >
                  <X size={18} />
                </button>
                <div className="w-px h-6 bg-gray-200 mx-1" />
                <button 
                  onClick={() => onUpdateElement(el.id, { zIndex: (el.zIndex || 0) + 1 })}
                  className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                  title="Trazer para Frente"
                >
                  <ArrowUp size={18} />
                </button>
                <button 
                  onClick={() => onUpdateElement(el.id, { zIndex: Math.max(0, (el.zIndex || 0) - 1) })}
                  className="w-10 h-10 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                  title="Enviar para Trás"
                >
                  <ArrowDown size={18} />
                </button>
                <div className="w-px h-6 bg-gray-200 mx-1" />
                <div className="w-10 h-10 flex items-center justify-center text-indigo-600 bg-indigo-50 rounded-xl">
                  <i className="fa-solid fa-arrows-up-down-left-right text-sm"></i>
                </div>
              </div>
            )}

            {/* Content */}
            <div className="w-full h-full flex items-center justify-center overflow-hidden pointer-events-none">
              {el.type === 'text' ? (
                <textarea
                  value={el.text}
                  onChange={(e) => onUpdateElement(el.id, { text: e.target.value })}
                  style={{
                    color: el.color || '#000',
                    fontSize: `${el.fontSize || 40}px`,
                    fontFamily: el.fontFamily || 'Inter',
                    fontWeight: el.bold ? 'bold' : '900',
                    fontStyle: el.italic ? 'italic' : 'normal',
                    textAlign: 'center',
                    width: '100%',
                    height: '100%',
                    background: 'transparent',
                    border: 'none',
                    outline: 'none',
                    resize: 'none',
                    lineHeight: '1.1',
                    padding: '0',
                  }}
                  className="pointer-events-auto no-drag"
                />
              ) : (
                <img src={el.url} alt="" className="w-full h-full object-contain select-none" />
              )}
            </div>
            
            {/* Resize Handles (Visual indicators) */}
            {selectedId === el.id && (
              <>
                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-indigo-600 rounded-full border-2 border-white" />
                <div className="absolute -top-1 -left-1 w-2 h-2 bg-indigo-400 rounded-full border border-white" />
              </>
            )}
          </div>
        </Rnd>
      ))}
    </div>
  );
};

export default DraggableCanvas;
