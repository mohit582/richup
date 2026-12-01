import type { CountryCode } from '../game/types';

export function CountryFlag({
  country,
  className = 'w-6 h-4 rounded-sm shadow-sm shrink-0',
}: {
  country: CountryCode;
  className?: string;
}) {
  switch (country) {
    case 'BR':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Brazil flag">
          <rect width="36" height="24" rx="2" fill="#009B3A" />
          <polygon points="18,3 32,12 18,21 4,12" fill="#FEDF00" />
          <circle cx="18" cy="12" r="4.8" fill="#002776" />
          <path d="M13.5 11.2 Q18 9.8 22.5 12.6" stroke="#fff" strokeWidth="1" fill="none" />
        </svg>
      );
    case 'IL':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Israel flag">
          <rect width="36" height="24" rx="2" fill="#FFFFFF" />
          <rect y="3" width="36" height="3.2" fill="#0038B8" />
          <rect y="17.8" width="36" height="3.2" fill="#0038B8" />
          <polygon points="18,7.2 21.8,13.8 14.2,13.8" fill="none" stroke="#0038B8" strokeWidth="1.2" />
          <polygon points="18,16.8 21.8,10.2 14.2,10.2" fill="none" stroke="#0038B8" strokeWidth="1.2" />
        </svg>
      );
    case 'IT':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Italy flag">
          <rect width="12" height="24" fill="#009246" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <rect x="24" width="12" height="24" fill="#CE2B37" />
        </svg>
      );
    case 'DE':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Germany flag">
          <rect width="36" height="8" fill="#111111" />
          <rect y="8" width="36" height="8" fill="#DD0000" />
          <rect y="16" width="36" height="8" fill="#FFCE00" />
        </svg>
      );
    case 'CN':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="China flag">
          <rect width="36" height="24" rx="2" fill="#DE2910" />
          <polygon points="7.5,4.2 8.4,6.9 11.2,6.9 8.9,8.5 9.8,11.2 7.5,9.5 5.2,11.2 6.1,8.5 3.8,6.9 6.6,6.9" fill="#FFDE00" />
          <circle cx="13" cy="4.2" r="0.9" fill="#FFDE00" />
          <circle cx="15" cy="6.6" r="0.9" fill="#FFDE00" />
          <circle cx="15" cy="9.6" r="0.9" fill="#FFDE00" />
          <circle cx="13" cy="11.8" r="0.9" fill="#FFDE00" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="France flag">
          <rect width="12" height="24" fill="#002395" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <rect x="24" width="12" height="24" fill="#ED2939" />
        </svg>
      );
    case 'GB':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="United Kingdom flag">
          <rect width="36" height="24" fill="#012169" />
          <path d="M0,0 L36,24 M36,0 L0,24" stroke="#FFFFFF" strokeWidth="4.5" />
          <path d="M0,0 L36,24 M36,0 L0,24" stroke="#C8102E" strokeWidth="2.4" />
          <path d="M18,0 V24 M0,12 H36" stroke="#FFFFFF" strokeWidth="6.5" />
          <path d="M18,0 V24 M0,12 H36" stroke="#C8102E" strokeWidth="3.8" />
        </svg>
      );
    case 'US':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="United States flag">
          <rect width="36" height="24" fill="#B22234" />
          <rect y="3.4" width="36" height="2.6" fill="#FFFFFF" />
          <rect y="8.6" width="36" height="2.6" fill="#FFFFFF" />
          <rect y="13.8" width="36" height="2.6" fill="#FFFFFF" />
          <rect y="19" width="36" height="2.6" fill="#FFFFFF" />
          <rect width="16" height="13" fill="#3C3B6E" />
          <circle cx="4" cy="3.5" r="0.9" fill="#fff" />
          <circle cx="8" cy="3.5" r="0.9" fill="#fff" />
          <circle cx="12" cy="3.5" r="0.9" fill="#fff" />
          <circle cx="6" cy="6.5" r="0.9" fill="#fff" />
          <circle cx="10" cy="6.5" r="0.9" fill="#fff" />
          <circle cx="4" cy="9.5" r="0.9" fill="#fff" />
          <circle cx="8" cy="9.5" r="0.9" fill="#fff" />
          <circle cx="12" cy="9.5" r="0.9" fill="#fff" />
        </svg>
      );
    case 'MX':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Mexico flag">
          <rect width="12" height="24" fill="#006847" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <rect x="24" width="12" height="24" fill="#CE1126" />
          <circle cx="18" cy="12" r="2.8" fill="#8B5A2B" />
        </svg>
      );
    case 'ES':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Spain flag">
          <rect width="36" height="24" fill="#AA151B" />
          <rect y="6" width="36" height="12" fill="#F1BF00" />
          <circle cx="11" cy="12" r="2.5" fill="#AA151B" />
        </svg>
      );
    case 'JP':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Japan flag">
          <rect width="36" height="24" rx="2" fill="#FFFFFF" />
          <circle cx="18" cy="12" r="6" fill="#BC002D" />
        </svg>
      );
    case 'KR':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="South Korea flag">
          <rect width="36" height="24" rx="2" fill="#FFFFFF" />
          <circle cx="18" cy="12" r="5" fill="#CD2E3A" />
          <path d="M13 12 a5 5 0 0 0 10 0 z" fill="#0047A0" />
          <rect x="6" y="5" width="4" height="1.5" fill="#111" />
          <rect x="26" y="17.5" width="4" height="1.5" fill="#111" />
        </svg>
      );
    case 'AU':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Australia flag">
          <rect width="36" height="24" fill="#00008B" />
          <rect width="16" height="12" fill="#012169" />
          <path d="M8,0 V12 M0,6 H16" stroke="#FFFFFF" strokeWidth="2.5" />
          <path d="M8,0 V12 M0,6 H16" stroke="#E4002B" strokeWidth="1.3" />
          <circle cx="26" cy="7" r="1.4" fill="#FFF" />
          <circle cx="29" cy="12" r="1.2" fill="#FFF" />
          <circle cx="25" cy="17" r="1.4" fill="#FFF" />
          <circle cx="8" cy="17" r="2" fill="#FFF" />
        </svg>
      );
    case 'CA':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Canada flag">
          <rect width="9" height="24" fill="#D80621" />
          <rect x="9" width="18" height="24" fill="#FFFFFF" />
          <rect x="27" width="9" height="24" fill="#D80621" />
          <polygon points="18,6 20,11 23,10 21,14 18,18 15,14 13,10 16,11" fill="#D80621" />
        </svg>
      );
    case 'CH':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Switzerland flag">
          <rect width="36" height="24" rx="2" fill="#DA291C" />
          <rect x="15.5" y="5" width="5" height="14" fill="#FFFFFF" />
          <rect x="11" y="9.5" width="14" height="5" fill="#FFFFFF" />
        </svg>
      );
    case 'IN':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="India flag">
          <rect width="36" height="8" fill="#FF9933" />
          <rect y="8" width="36" height="8" fill="#FFFFFF" />
          <rect y="16" width="36" height="8" fill="#138808" />
          <circle cx="18" cy="12" r="2.8" fill="none" stroke="#000080" strokeWidth="1.2" />
        </svg>
      );
    case 'AE':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="UAE flag">
          <rect x="9" width="27" height="8" fill="#00732F" />
          <rect x="9" y="8" width="27" height="8" fill="#FFFFFF" />
          <rect x="9" y="16" width="27" height="8" fill="#111111" />
          <rect width="9" height="24" fill="#FF0000" />
        </svg>
      );
    case 'EG':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Egypt flag">
          <rect width="36" height="8" fill="#CE1126" />
          <rect y="8" width="36" height="8" fill="#FFFFFF" />
          <rect y="16" width="36" height="8" fill="#111111" />
          <circle cx="18" cy="12" r="2.2" fill="#C09300" />
        </svg>
      );
    case 'JO':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Jordan flag">
          <rect width="36" height="8" fill="#111111" />
          <rect y="8" width="36" height="8" fill="#FFFFFF" />
          <rect y="16" width="36" height="8" fill="#007A3D" />
          <polygon points="0,0 16,12 0,24" fill="#CE1126" />
          <circle cx="5.5" cy="12" r="1.5" fill="#FFFFFF" />
        </svg>
      );
    case 'PE':
      return (
        <svg viewBox="0 0 36 24" className={className} aria-label="Peru flag">
          <rect width="12" height="24" fill="#D91023" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <rect x="24" width="12" height="24" fill="#D91023" />
        </svg>
      );
  }
}

export function TileSpecialIcon({
  type,
  name,
}: {
  type: string;
  name: string;
}) {
  if (type === 'wheel') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 drop-shadow" aria-hidden="true">
        <circle cx="12" cy="12" r="9.5" fill="#1e192d" stroke="#FACC15" strokeWidth="1.6" />
        <path d="M12 12 L12 2.5 A9.5 9.5 0 0 1 21.5 12 Z" fill="#10B981" />
        <path d="M12 12 L21.5 12 A9.5 9.5 0 0 1 12 21.5 Z" fill="#8B5CF6" />
        <path d="M12 12 L12 21.5 A9.5 9.5 0 0 1 2.5 12 Z" fill="#F59E0B" />
        <path d="M12 12 L2.5 12 A9.5 9.5 0 0 1 12 2.5 Z" fill="#38BDF8" />
        <circle cx="12" cy="12" r="2.8" fill="#FFF" />
      </svg>
    );
  }
  if (type === 'airport') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 text-slate-200 drop-shadow" fill="currentColor">
        <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
      </svg>
    );
  }
  if (type === 'utility' && (name.includes('Electric') || name.includes('Solar') || name.includes('Jackpot'))) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 text-amber-400 drop-shadow" fill="currentColor">
        <path d="M13 2L4.5 13.5H11L9.5 22L19.5 10.5H13L13 2Z" />
      </svg>
    );
  }
  if (type === 'utility') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 text-sky-400 drop-shadow" fill="currentColor">
        <path d="M12 2.5C12 2.5 5.5 10 5.5 14.8C5.5 18.5 8.4 21.5 12 21.5C15.6 21.5 18.5 18.5 18.5 14.8C18.5 10 12 2.5 12 2.5Z" />
      </svg>
    );
  }
  if (type === 'treasure') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 drop-shadow" fill="none">
        <rect x="3" y="8" width="18" height="12" rx="2.5" fill="#D97706" stroke="#FDE68A" strokeWidth="1.4" />
        <path d="M3 11.5H21" stroke="#78350F" strokeWidth="2" />
        <rect x="10.2" y="9.5" width="3.6" height="4.5" rx="1" fill="#FDE047" />
        <path d="M5 8C5 5.5 8 4.5 12 4.5C16 4.5 19 5.5 19 8" fill="#B45309" stroke="#FDE68A" strokeWidth="1.3" />
      </svg>
    );
  }
  if (type === 'surprise') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 drop-shadow" fill="none">
        <path
          d="M9.2 8.2C9.2 6.2 10.6 5 12.4 5C14.3 5 15.6 6.2 15.6 7.8C15.6 9.5 14.1 10.3 12.9 11.1C12.2 11.6 12 12.2 12 13.4V14.2"
          stroke="#FB7185"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="12" cy="18.2" r="1.7" fill="#FB7185" />
      </svg>
    );
  }
  if (type === 'tax' && (name.includes('Income') || name.includes('Customs') || name.includes('Bandit') || name.includes('Heat') || name.includes('Casino'))) {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 text-amber-300 drop-shadow" fill="currentColor">
        <circle cx="12" cy="12" r="8.5" fill="#78350F" stroke="#FBBF24" strokeWidth="1.6" />
        <text x="12" y="15.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#FDE68A">
          $
        </text>
      </svg>
    );
  }
  if (type === 'tax') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 drop-shadow" fill="none">
        <polygon points="12,3 17,8 12,13 7,8" fill="#67E8F9" stroke="#CFFAFE" strokeWidth="1.2" />
        <circle cx="12" cy="15.5" r="5" stroke="#FCD34D" strokeWidth="2.2" />
      </svg>
    );
  }
  return null;
}
