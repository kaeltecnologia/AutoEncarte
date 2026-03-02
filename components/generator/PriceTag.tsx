import React from 'react';

interface PriceTagProps {
  price: string;
  variant: "rounded" | "explosion" | "tag" | "rectangular" | "badge" | "retail" | "market";
  backgroundColor: string;
  fontColor: string;
  className?: string;
  unit?: string;
  size?: number; // base font size em px (padrão 40)
}

const PriceTag: React.FC<PriceTagProps> = ({
  price,
  variant,
  backgroundColor,
  fontColor,
  className = '',
  unit,
  size = 40,
}) => {
  const [reais, centavos] = price.includes(',') ? price.split(',') : [price, '00'];

  const renderContent = () => (
    <div className="flex flex-col items-center justify-center leading-none" style={{ color: fontColor }}>
      <div className="flex items-start">
        <span className="text-[0.35em] font-black mr-1 mt-[0.2em]">R$</span>
        <span className="text-[1em] font-black tracking-tighter">{reais}</span>
        <div className="flex flex-col">
          <span className="text-[0.45em] font-black border-b-[0.05em]" style={{ borderColor: fontColor }}>,{centavos}</span>
          <span className="text-[0.2em] font-bold mt-[0.1em] text-center">cada</span>
        </div>
      </div>
    </div>
  );

  const variants = {
    rounded: (
      <div className={`rounded-full flex items-center justify-center p-4 shadow-xl ${className}`} style={{ backgroundColor }}>
        {renderContent()}
      </div>
    ),
    explosion: (
      <div className={`relative flex items-center justify-center p-6 ${className}`}>
        <div className="absolute inset-0 scale-125" style={{ color: backgroundColor }}>
          <svg viewBox="0 0 100 100" fill="currentColor">
            <path d="M50 0 L60 30 L95 25 L75 50 L100 75 L65 75 L50 100 L35 75 L0 75 L25 50 L5 25 L40 30 Z" />
          </svg>
        </div>
        <div className="relative z-10">
          {renderContent()}
        </div>
      </div>
    ),
    tag: (
      <div className={`rounded-l-full rounded-r-lg flex items-center justify-center pl-6 pr-4 py-3 shadow-lg relative ${className}`} style={{ backgroundColor }}>
        <div className="absolute left-2 w-2 h-2 bg-white rounded-full shadow-inner"></div>
        {renderContent()}
      </div>
    ),
    rectangular: (
      <div className={`rounded-lg flex items-center justify-center px-6 py-4 shadow-md border-b-4 border-black/20 ${className}`} style={{ backgroundColor }}>
        {renderContent()}
      </div>
    ),
    badge: (
      <div className={`rounded-t-full rounded-b-xl flex items-center justify-center px-6 py-8 shadow-2xl border-4 border-white ${className}`} style={{ backgroundColor }}>
        {renderContent()}
      </div>
    ),
    retail: (
      <div className={`flex items-center justify-center px-4 py-2 shadow-lg border-[6px] rounded-xl ${className}`} style={{ backgroundColor, borderColor: fontColor }}>
        <div className="flex flex-col items-center justify-center leading-none" style={{ color: fontColor }}>
          <div className="flex items-start">
            <span className="text-[0.35em] font-black mr-1 mt-[0.2em]">R$</span>
            <span className="text-[1.2em] font-black tracking-tighter">{reais}</span>
            <div className="flex flex-col ml-1">
              <span className="text-[0.6em] font-black border-b-[4px]" style={{ borderColor: fontColor }}>,{centavos}</span>
              <span className="text-[0.25em] font-black mt-[0.1em] text-center uppercase">cada</span>
            </div>
          </div>
        </div>
      </div>
    ),
    market: (
      <div className={`flex flex-col items-center leading-none ${className}`} style={{ color: fontColor }}>
        <div className="flex items-start">
          <span className="font-black mr-0.5" style={{ fontSize: '0.35em', marginTop: '0.18em' }}>R$</span>
          <span className="font-black tracking-tighter" style={{ fontSize: '1.1em' }}>{reais}</span>
          <span className="font-black" style={{ fontSize: '0.48em', marginTop: '0.1em' }}>,{centavos}</span>
        </div>
        {unit && (
          <span className="font-bold uppercase" style={{ fontSize: '0.22em', opacity: 0.85, marginTop: '0.3em' }}>{unit}</span>
        )}
      </div>
    ),
  };

  return (
    <div style={{ fontSize: `${size}px` }}>
      {variants[variant]}
    </div>
  );
};

export default PriceTag;
