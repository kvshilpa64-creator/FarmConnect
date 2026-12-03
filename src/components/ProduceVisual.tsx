import React, { useState } from 'react';
import { Sprout } from 'lucide-react';

interface ProduceVisualProps {
  imageUrl?: string;
  name: string;
  className?: string;
}

const SvgIllustration: React.FC<{ kind: string; name: string }> = ({ kind, name }) => {
  if (kind === 'svg:cabbage') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#EEF4EE]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <ellipse cx="80" cy="64" rx="44" ry="38" fill="#5FA368" />
          <path d="M40 64 C40 38, 72 24, 96 34 C72 46, 62 72, 68 98 C50 94, 40 80, 40 64 Z" fill="#468950" />
          <path d="M120 64 C120 40, 96 26, 76 32 C98 48, 102 74, 92 98 C108 94, 120 80, 120 64 Z" fill="#74B97D" />
          <circle cx="80" cy="62" r="24" fill="#92CE9A" opacity="0.55" />
          <path d="M68 48 Q80 62 92 48" stroke="#E8F5E9" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:cauliflower') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F3F5F0]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <path d="M36 74 Q42 98 80 100 Q118 98 124 74 Q108 82 80 82 Q52 82 36 74 Z" fill="#5A9A62" />
          <circle cx="62" cy="58" r="18" fill="#FAFBF6" stroke="#DFE5D8" strokeWidth="1.5" />
          <circle cx="98" cy="58" r="18" fill="#FAFBF6" stroke="#DFE5D8" strokeWidth="1.5" />
          <circle cx="80" cy="44" r="20" fill="#FFFFFF" stroke="#DFE5D8" strokeWidth="1.5" />
          <circle cx="80" cy="64" r="19" fill="#F8FAF3" stroke="#DFE5D8" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:brinjal') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F4F2F7]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <path d="M84 22 C88 22, 92 32, 90 38" stroke="#3E7C47" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M62 44 C56 64, 58 96, 84 96 C108 96, 112 66, 98 42 C92 34, 68 34, 62 44 Z" fill="#5B2D6E" />
          <path d="M60 44 Q78 34 100 42 Q88 52 80 48 Q70 52 60 44 Z" fill="#4A8B52" />
          <path d="M72 56 C70 68, 72 80, 78 86" stroke="#9D6CB3" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.55" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:cucumber') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#EDF4EC]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <rect x="36" y="48" width="88" height="28" rx="14" transform="rotate(-14 80 62)" fill="#4D9354" />
          <rect x="44" y="54" width="68" height="10" rx="5" transform="rotate(-14 80 62)" fill="#72B778" opacity="0.6" />
          <circle cx="56" cy="64" r="1.8" fill="#2E6334" />
          <circle cx="76" cy="58" r="1.8" fill="#2E6334" />
          <circle cx="98" cy="53" r="1.8" fill="#2E6334" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:coriander') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#EEF5EC]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <path d="M62 96 L78 62 M80 98 L80 58 M98 96 L82 62" stroke="#4D8D4D" strokeWidth="3" strokeLinecap="round" />
          <rect x="69" y="76" width="22" height="5" rx="2.5" fill="#B5895A" />
          <circle cx="58" cy="48" r="13" fill="#3B8746" />
          <circle cx="74" cy="38" r="14" fill="#4CA056" />
          <circle cx="92" cy="40" r="14" fill="#3B8746" />
          <circle cx="104" cy="52" r="12" fill="#5DB267" />
          <circle cx="80" cy="52" r="14" fill="#53A85D" />
          <circle cx="64" cy="56" r="10" fill="#64B96E" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:bhindi') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#EDF4EB]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <g transform="rotate(-18 80 60)">
            <path d="M40 44 Q82 38 122 48 Q82 56 40 50 Z" fill="#468A4B" />
            <rect x="33" y="44" width="9" height="6" rx="2" fill="#77B16D" />
            <path d="M44 62 Q86 56 126 66 Q86 74 44 68 Z" fill="#539A58" />
            <rect x="37" y="62" width="9" height="6" rx="2" fill="#77B16D" />
            <path d="M48 79 Q90 73 128 83 Q90 90 48 85 Z" fill="#3C7C41" />
            <rect x="41" y="79" width="9" height="6" rx="2" fill="#77B16D" />
          </g>
        </svg>
      </div>
    );
  }
  if (kind === 'svg:pomegranate') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F8F0F0]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <path d="M72 26 L75 18 L80 23 L85 18 L88 26 Z" fill="#B52B3B" />
          <circle cx="80" cy="60" r="34" fill="#C43344" />
          <path d="M60 44 C56 54, 58 68, 66 78" stroke="#E57380" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.55" />
          <circle cx="106" cy="76" r="20" fill="#FBEAEA" stroke="#B52B3B" strokeWidth="3" />
          <circle cx="100" cy="72" r="3.2" fill="#9E1B2B" />
          <circle cx="109" cy="70" r="3.2" fill="#B52B3B" />
          <circle cx="104" cy="80" r="3.2" fill="#9E1B2B" />
          <circle cx="113" cy="79" r="3.2" fill="#B52B3B" />
          <circle cx="99" cy="81" r="2.8" fill="#C43344" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:banana') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#FAF6E8]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <rect x="66" y="24" width="16" height="10" rx="3" fill="#6F8037" />
          <path d="M72 32 C46 50, 44 82, 76 96 C62 78, 64 52, 78 34 Z" fill="#E8BE38" />
          <path d="M76 32 C62 56, 66 84, 96 94 C82 78, 80 54, 82 34 Z" fill="#F4CE4B" />
          <path d="M80 32 C78 58, 86 82, 114 88 C100 74, 94 52, 84 32 Z" fill="#F9DB68" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:ragi') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F6F1EC]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <ellipse cx="80" cy="58" rx="42" ry="16" fill="#7D3B2E" />
          <path d="M36 58 Q40 96 80 96 Q120 96 124 58 Z" fill="#B86B43" />
          <ellipse cx="80" cy="58" rx="44" ry="11" fill="none" stroke="#9A5332" strokeWidth="3" />
          <circle cx="64" cy="55" r="2.2" fill="#522219" />
          <circle cx="76" cy="52" r="2.2" fill="#522219" />
          <circle cx="88" cy="54" r="2.2" fill="#522219" />
          <circle cx="96" cy="57" r="2.2" fill="#522219" />
          <circle cx="72" cy="59" r="2.2" fill="#522219" />
          <circle cx="84" cy="60" r="2.2" fill="#522219" />
        </svg>
      </div>
    );
  }
  if (kind === 'svg:maize') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#F6F6EA]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <g transform="rotate(-16 80 60)">
            <ellipse cx="80" cy="56" rx="18" ry="34" fill="#F2C138" />
            <path d="M62 46 Q62 84 80 94 Q68 78 66 52 Z" fill="#4E944F" />
            <path d="M98 46 Q98 84 80 94 Q92 78 94 52 Z" fill="#5EAA5F" />
            <circle cx="74" cy="36" r="2.5" fill="#DC9E18" />
            <circle cx="83" cy="36" r="2.5" fill="#DC9E18" />
            <circle cx="72" cy="46" r="2.5" fill="#DC9E18" />
            <circle cx="80" cy="46" r="2.5" fill="#DC9E18" />
            <circle cx="88" cy="46" r="2.5" fill="#DC9E18" />
            <circle cx="74" cy="56" r="2.5" fill="#DC9E18" />
            <circle cx="83" cy="56" r="2.5" fill="#DC9E18" />
          </g>
        </svg>
      </div>
    );
  }
  if (kind === 'svg:coconut') {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#EEF5ED]">
        <svg viewBox="0 0 160 120" className="h-32 w-40" aria-label={name}>
          <path d="M62 24 Q74 18 82 32" stroke="#538A42" strokeWidth="5" strokeLinecap="round" fill="none" />
          <ellipse cx="70" cy="62" rx="28" ry="30" fill="#5D9E49" />
          <path d="M52 50 C48 62, 52 76, 62 84" stroke="#80BD6C" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.6" />
          <circle cx="102" cy="74" r="20" fill="#6D4B34" />
          <circle cx="102" cy="74" r="15" fill="#FFFFFF" />
          <circle cx="102" cy="74" r="10" fill="#EBF3F0" />
        </svg>
      </div>
    );
  }
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#EEF3EC] px-4 text-center text-[#2D5A38]">
      <Sprout className="h-8 w-8 opacity-70" />
      <span className="text-xs font-medium">{name}</span>
    </div>
  );
};

export const ProduceVisual: React.FC<ProduceVisualProps> = ({ imageUrl, name, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (!imageUrl || imageUrl.startsWith('svg:') || failed) {
    return (
      <div className={`overflow-hidden ${className}`}>
        <SvgIllustration kind={imageUrl || ''} name={name} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-[#F2F6F2] ${className}`}>
      <img
        src={imageUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
};
