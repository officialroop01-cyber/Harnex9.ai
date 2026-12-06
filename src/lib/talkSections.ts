import type { TalkStyle } from '../types/novyx';

export interface TalkSectionMeta {
  id: TalkStyle;
  number: '1' | '2' | '3';
  emoji: string;
  label: string;
  shortLabel: string;
  tagline: string;
}

export const TALK_SECTIONS: TalkSectionMeta[] = [
  {
    id: 'serious_study',
    number: '1',
    emoji: '💼',
    label: 'Business & Study',
    shortLabel: 'Study · Biz',
    tagline: 'Serious business, deep study & coding clarity',
  },
  {
    id: 'daily',
    number: '2',
    emoji: '💬',
    label: 'Daily Talk',
    shortLabel: 'Daily',
    tagline: 'Warm everyday human talk (95% serious · 5% fun)',
  },
  {
    id: 'funny',
    number: '3',
    emoji: '😄',
    label: 'Funny',
    shortLabel: 'Funny',
    tagline: 'Witty humor & playful human banter',
  },
];

export function getTalkSectionMeta(style: TalkStyle): TalkSectionMeta {
  return TALK_SECTIONS.find((s) => s.id === style) ?? TALK_SECTIONS[1];
}
