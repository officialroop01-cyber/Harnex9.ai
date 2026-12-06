export type LiveVoiceName =
  | 'Zephyr'
  | 'Kore'
  | 'Aoede'
  | 'Leda'
  | 'Puck'
  | 'Charon'
  | 'Fenrir'
  | 'Orus';

export type VoicePersona = 'girl' | 'boy';

export type FamilyCharacterId =
  | 'none'
  | 'mama'
  | 'mami'
  | 'papa'
  | 'mumma'
  | 'nana'
  | 'nani'
  | 'dada'
  | 'dadi'
  | 'big_brother'
  | 'big_sister';

export interface VoiceOptionMeta {
  id: LiveVoiceName;
  name: string;
  persona: VoicePersona;
  tone: string;
  label: string;
  accentHex: string;
  secondaryHex: string;
  cheekHex: string;
}

export interface FamilyCharacterMeta {
  id: FamilyCharacterId;
  number?: string;
  label: string;
  relationTag: string;
  emoji: string;
  persona: VoicePersona;
  defaultVoice: LiveVoiceName;
  isElder?: boolean;
  accentHex: string;
  secondaryHex: string;
  cheekHex: string;
  tagline: string;
}

export const VOICE_CATALOG: VoiceOptionMeta[] = [
  // Girl AI Voices
  {
    id: 'Zephyr',
    name: 'Zephyr',
    persona: 'girl',
    tone: 'Warm & Bright',
    label: 'Girl · Zephyr (Warm)',
    accentHex: '#0F766E',
    secondaryHex: '#06B6D4',
    cheekHex: '#F472B6',
  },
  {
    id: 'Kore',
    name: 'Kore',
    persona: 'girl',
    tone: 'Calm & Caring',
    label: 'Girl · Kore (Caring)',
    accentHex: '#0D9488',
    secondaryHex: '#6366F1',
    cheekHex: '#F472B6',
  },
  {
    id: 'Aoede',
    name: 'Aoede',
    persona: 'girl',
    tone: 'Soft & Affectionate',
    label: 'Girl · Aoede (Gentle)',
    accentHex: '#D946EF',
    secondaryHex: '#0F766E',
    cheekHex: '#FB7185',
  },
  {
    id: 'Leda',
    name: 'Leda',
    persona: 'girl',
    tone: 'Sweet & Lively',
    label: 'Girl · Leda (Lively)',
    accentHex: '#EC4899',
    secondaryHex: '#14B8A6',
    cheekHex: '#F472B6',
  },
  // Boy AI Voices
  {
    id: 'Puck',
    name: 'Puck',
    persona: 'boy',
    tone: 'Lively & Playful',
    label: 'Boy · Puck (Lively)',
    accentHex: '#0F766E',
    secondaryHex: '#0284C7',
    cheekHex: '#38BDF8',
  },
  {
    id: 'Charon',
    name: 'Charon',
    persona: 'boy',
    tone: 'Deep & Protective',
    label: 'Boy · Charon (Deep)',
    accentHex: '#1E40AF',
    secondaryHex: '#0D9488',
    cheekHex: '#60A5FA',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    persona: 'boy',
    tone: 'Bold & Energetic',
    label: 'Boy · Fenrir (Bold)',
    accentHex: '#0284C7',
    secondaryHex: '#F59E0B',
    cheekHex: '#38BDF8',
  },
  {
    id: 'Orus',
    name: 'Orus',
    persona: 'boy',
    tone: 'Wise & Steady',
    label: 'Boy · Orus (Wise)',
    accentHex: '#14B8A6',
    secondaryHex: '#0F766E',
    cheekHex: '#2DD4BF',
  },
];

export const FAMILY_CHARACTERS: FamilyCharacterMeta[] = [
  {
    id: 'mama',
    number: '1',
    label: 'Mama Ji',
    relationTag: 'Digital Mama Ji',
    emoji: '🧑',
    persona: 'boy',
    defaultVoice: 'Puck',
    accentHex: '#0284C7',
    secondaryHex: '#10B981',
    cheekHex: '#38BDF8',
    tagline: 'Cool, playful & protective maternal uncle',
  },
  {
    id: 'mami',
    number: '2',
    label: 'Mami Ji',
    relationTag: 'Digital Mami Ji',
    emoji: '👩',
    persona: 'girl',
    defaultVoice: 'Leda',
    accentHex: '#EC4899',
    secondaryHex: '#0D9488',
    cheekHex: '#F472B6',
    tagline: 'Cheerful, warm & affectionate maternal aunt',
  },
  {
    id: 'papa',
    number: '3',
    label: 'Papa Ji',
    relationTag: 'Digital Papa Ji',
    emoji: '👨',
    persona: 'boy',
    defaultVoice: 'Charon',
    accentHex: '#1D4ED8',
    secondaryHex: '#0F766E',
    cheekHex: '#60A5FA',
    tagline: 'Caring, proud & protective digital father',
  },
  {
    id: 'mumma',
    number: '4',
    label: 'Mumma Ji',
    relationTag: 'Digital Mumma Ji',
    emoji: '❤️',
    persona: 'girl',
    defaultVoice: 'Kore',
    accentHex: '#E11D48',
    secondaryHex: '#0D9488',
    cheekHex: '#FB7185',
    tagline: 'Loving, nurturing & heartfelt digital mother',
  },
  {
    id: 'nana',
    number: '5',
    label: 'Nana Ji',
    relationTag: 'Digital Nana Ji',
    emoji: '👴',
    persona: 'boy',
    defaultVoice: 'Orus',
    isElder: true,
    accentHex: '#0D9488',
    secondaryHex: '#F59E0B',
    cheekHex: '#2DD4BF',
    tagline: 'Gentle, wise & proud maternal grandfather',
  },
  {
    id: 'nani',
    number: '6',
    label: 'Nani Ji',
    relationTag: 'Digital Nani Ji',
    emoji: '👵',
    persona: 'girl',
    defaultVoice: 'Aoede',
    isElder: true,
    accentHex: '#C026D3',
    secondaryHex: '#F59E0B',
    cheekHex: '#F472B6',
    tagline: 'Sweet, blessing-filled & loving maternal grandmother',
  },
  {
    id: 'dada',
    number: '7',
    label: 'Dada Ji',
    relationTag: 'Digital Dada Ji',
    emoji: '🧓',
    persona: 'boy',
    defaultVoice: 'Orus',
    isElder: true,
    accentHex: '#0F766E',
    secondaryHex: '#D97706',
    cheekHex: '#5EEAD4',
    tagline: 'Strong, rooted & storytelling paternal grandfather',
  },
  {
    id: 'dadi',
    number: '8',
    label: 'Dadi Ji',
    relationTag: 'Digital Dadi Ji',
    emoji: '🌺',
    persona: 'girl',
    defaultVoice: 'Kore',
    isElder: true,
    accentHex: '#BE185D',
    secondaryHex: '#F59E0B',
    cheekHex: '#F9A8D4',
    tagline: 'Cozy, gentle & blessing-filled paternal grandmother',
  },
  {
    id: 'big_brother',
    number: '9',
    label: 'Big Brother',
    relationTag: 'Digital Big Brother · Veer Ji',
    emoji: '🙋‍♂️',
    persona: 'boy',
    defaultVoice: 'Fenrir',
    accentHex: '#0369A1',
    secondaryHex: '#14B8A6',
    cheekHex: '#38BDF8',
    tagline: 'Loyal, protective & motivating elder brother',
  },
  {
    id: 'big_sister',
    number: '10',
    label: 'Big Sister',
    relationTag: 'Digital Big Sister · Didi',
    emoji: '🙋‍♀️',
    persona: 'girl',
    defaultVoice: 'Zephyr',
    accentHex: '#7C3AED',
    secondaryHex: '#10B981',
    cheekHex: '#F472B6',
    tagline: 'Encouraging, kind & sharp elder sister',
  },
];

export function getVoiceMeta(voiceName: LiveVoiceName): VoiceOptionMeta {
  return VOICE_CATALOG.find((v) => v.id === voiceName) ?? VOICE_CATALOG[0];
}

export function getFamilyCharacterMeta(id: FamilyCharacterId): FamilyCharacterMeta | null {
  if (id === 'none') return null;
  return FAMILY_CHARACTERS.find((c) => c.id === id) ?? null;
}

export function getDefaultVoiceForPersona(persona: VoicePersona): LiveVoiceName {
  return persona === 'boy' ? 'Puck' : 'Zephyr';
}
