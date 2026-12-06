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
  | 'papa'
  | 'mumma'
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
    accentHex: '#D8BA7E',
    secondaryHex: '#E5D3AC',
    cheekHex: '#D49A9A',
  },
  {
    id: 'Kore',
    name: 'Kore',
    persona: 'girl',
    tone: 'Calm & Caring',
    label: 'Girl · Kore (Caring)',
    accentHex: '#DEC28E',
    secondaryHex: '#C7B8A1',
    cheekHex: '#D89E9E',
  },
  {
    id: 'Aoede',
    name: 'Aoede',
    persona: 'girl',
    tone: 'Soft & Affectionate',
    label: 'Girl · Aoede (Gentle)',
    accentHex: '#E2B4AE',
    secondaryHex: '#D8BA7E',
    cheekHex: '#D89A94',
  },
  {
    id: 'Leda',
    name: 'Leda',
    persona: 'girl',
    tone: 'Sweet & Lively',
    label: 'Girl · Leda (Lively)',
    accentHex: '#9EC5B8',
    secondaryHex: '#D8BA7E',
    cheekHex: '#D49A9A',
  },
  // Boy AI Voices
  {
    id: 'Puck',
    name: 'Puck',
    persona: 'boy',
    tone: 'Lively & Playful',
    label: 'Boy · Puck (Lively)',
    accentHex: '#C9D2DF',
    secondaryHex: '#D8BA7E',
    cheekHex: '#9EB3C8',
  },
  {
    id: 'Charon',
    name: 'Charon',
    persona: 'boy',
    tone: 'Deep & Protective',
    label: 'Boy · Charon (Deep)',
    accentHex: '#D4B475',
    secondaryHex: '#A7B4C4',
    cheekHex: '#B6A47E',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    persona: 'boy',
    tone: 'Bold & Energetic',
    label: 'Boy · Fenrir (Bold)',
    accentHex: '#A9BDD1',
    secondaryHex: '#D4B475',
    cheekHex: '#9BB0C4',
  },
  {
    id: 'Orus',
    name: 'Orus',
    persona: 'boy',
    tone: 'Wise & Steady',
    label: 'Boy · Orus (Wise)',
    accentHex: '#B8C4B8',
    secondaryHex: '#D4B475',
    cheekHex: '#A2B2A2',
  },
];

export const FAMILY_CHARACTERS: FamilyCharacterMeta[] = [
  {
    id: 'papa',
    number: '1',
    label: 'Papa Ji',
    relationTag: 'Digital Papa Ji',
    emoji: '👨',
    persona: 'boy',
    defaultVoice: 'Charon',
    accentHex: '#D4B475',
    secondaryHex: '#A7B4C4',
    cheekHex: '#B6A47E',
    tagline: 'Caring, proud & protective digital father',
  },
  {
    id: 'mumma',
    number: '2',
    label: 'Mumma Ji',
    relationTag: 'Digital Mumma Ji',
    emoji: '❤️',
    persona: 'girl',
    defaultVoice: 'Kore',
    accentHex: '#DEC28E',
    secondaryHex: '#D9A7A1',
    cheekHex: '#D89E9E',
    tagline: 'Loving, nurturing & heartfelt digital mother',
  },
  {
    id: 'big_brother',
    number: '3',
    label: 'Big Brother',
    relationTag: 'Digital Big Brother · Veer Ji',
    emoji: '🙋‍♂️',
    persona: 'boy',
    defaultVoice: 'Fenrir',
    accentHex: '#B4C6D8',
    secondaryHex: '#D8BA7E',
    cheekHex: '#9CB2C7',
    tagline: 'Loyal, protective & motivating elder brother',
  },
  {
    id: 'big_sister',
    number: '4',
    label: 'Big Sister',
    relationTag: 'Digital Big Sister · Didi',
    emoji: '🙋‍♀️',
    persona: 'girl',
    defaultVoice: 'Zephyr',
    accentHex: '#D8BA7E',
    secondaryHex: '#E5D3AC',
    cheekHex: '#D49A9A',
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
