import React from 'react';
import { AudioLines, Languages, Volume2 } from 'lucide-react';
import type { FamilyCharacterId, LiveVoiceName, TalkStyle } from '../types/novyx';
import { getLanguageDisplay } from '../lib/languages';
import { TALK_SECTIONS } from '../lib/talkSections';
import {
  FAMILY_CHARACTERS,
  getDefaultVoiceForPersona,
  getFamilyCharacterMeta,
  getVoiceMeta,
  VOICE_CATALOG,
  type VoicePersona,
} from '../lib/voices';

interface TalkCharacterControlsProps {
  familyCharacter: FamilyCharacterId;
  onSelectCharacter: (id: FamilyCharacterId) => void;
  voiceName: LiveVoiceName;
  onSelectVoice: (voice: LiveVoiceName) => void;
  talkStyle: TalkStyle;
  onChangeTalkStyle: (style: TalkStyle) => void;
  language: string;
  onOpenLanguagePicker: () => void;
  autoSpeak?: boolean;
  onToggleAutoSpeak?: () => void;
  onStartLiveTalk?: () => void;
}

export function TalkCharacterControls({
  familyCharacter,
  onSelectCharacter,
  voiceName,
  onSelectVoice,
  talkStyle,
  onChangeTalkStyle,
  language,
  onOpenLanguagePicker,
  autoSpeak,
  onToggleAutoSpeak,
  onStartLiveTalk,
}: TalkCharacterControlsProps) {
  const activeChar = getFamilyCharacterMeta(familyCharacter);
  const voiceMeta = getVoiceMeta(voiceName);
  const activePersona: VoicePersona = activeChar ? activeChar.persona : voiceMeta.persona;
  const langDisplay = getLanguageDisplay(language);

  const handlePersonaToggle = (persona: VoicePersona) => {
    if (activePersona === persona) return;
    if (activeChar && activeChar.persona !== persona) {
      onSelectCharacter('none');
    }
    onSelectVoice(getDefaultVoiceForPersona(persona));
  };

  return (
    <div className="space-y-6">
      {/* Talk Sections (Serious / Study / Business, Daily, Funny) */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
              Talk Sections
            </h3>
            <p className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
              Choose how Harnex9 AI talks and thinks across Chat &amp; Live Voice
            </p>
          </div>
          {onStartLiveTalk && (
            <button
              type="button"
              onClick={onStartLiveTalk}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl gloss-button text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <AudioLines className="w-3.5 h-3.5" />
              <span>Talk Live Now</span>
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {TALK_SECTIONS.map((sec) => {
            const active = talkStyle === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onChangeTalkStyle(sec.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer min-h-[60px] ${
                  active
                    ? 'bg-[#B5924C]/12 border-[#B5924C]/55 text-[#121417] dark:bg-[#D4B679]/14 dark:border-[#D4B679]/50 dark:text-[#F3F2EE] neon-active-card'
                    : 'glass-surface border-stone-300/80 dark:border-white/10 text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/45 dark:hover:border-[#D4B679]/40'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span>{sec.emoji}</span>
                  <span>
                    {sec.number}. {sec.label}
                  </span>
                </div>
                <div className="text-[11px] text-[#575D69] dark:text-[#9CA3AF] mt-1 leading-snug">
                  {sec.tagline}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Companion / 4 Family Characters Picker */}
      <section className="pt-5 border-t border-stone-300/70 dark:border-white/10 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
            Companion &amp; Family Characters
          </h3>
          <p className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
            Talk with Papa Ji, Mumma Ji, Big Brother, Big Sister, or Unified Harnex9 AI
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Default Harnex9 AI Card */}
          <button
            type="button"
            onClick={() => onSelectCharacter('none')}
            className={`sm:col-span-2 flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-all cursor-pointer min-h-[60px] ${
              familyCharacter === 'none'
                ? 'bg-[#B5924C]/12 border-[#B5924C]/55 text-[#121417] dark:bg-[#D4B679]/14 dark:border-[#D4B679]/50 dark:text-[#F3F2EE] neon-active-card'
                : 'glass-surface border-stone-300/80 dark:border-white/10 text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/45 dark:hover:border-[#D4B679]/40'
            }`}
          >
            <span className="w-10 h-10 rounded-xl bg-white/85 dark:bg-white/[0.06] border border-stone-300/75 dark:border-white/10 flex items-center justify-center text-lg shrink-0">
              🤖
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold">Harnex9 AI · Unified Mind</div>
              <div className="text-xs text-[#575D69] dark:text-[#9CA3AF] truncate">
                95% wise, serious &amp; caring · 5% natural human wit
              </div>
            </div>
            <span className="text-[11px] font-semibold text-[#8C6D32] dark:text-[#D4B679] shrink-0">
              {familyCharacter === 'none' ? 'Selected' : 'Select'}
            </span>
          </button>

          {/* 4 Digital Family Characters */}
          {FAMILY_CHARACTERS.map((char) => {
            const active = familyCharacter === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onSelectCharacter(char.id)}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-all cursor-pointer min-h-[64px] ${
                  active
                    ? 'bg-[#B5924C]/12 border-[#B5924C]/55 text-[#121417] dark:bg-[#D4B679]/14 dark:border-[#D4B679]/50 dark:text-[#F3F2EE] neon-active-card'
                    : 'glass-surface border-stone-300/80 dark:border-white/10 text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/45 dark:hover:border-[#D4B679]/40'
                }`}
              >
                <span className="w-10 h-10 rounded-xl bg-white/85 dark:bg-white/[0.06] border border-stone-300/75 dark:border-white/10 flex items-center justify-center text-lg shrink-0">
                  {char.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {char.number}. {char.label}
                  </div>
                  <div className="text-[11px] text-[#575D69] dark:text-[#9CA3AF] truncate">
                    {char.tagline}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Avatar Body & Speaking Voice Picker */}
      <section className="pt-5 border-t border-stone-300/70 dark:border-white/10 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
            Talking Avatar &amp; Speaking Voice
          </h3>
          <p className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
            Choose your animated companion body style and natural live speaking voice
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div
            role="group"
            aria-label="Avatar persona"
            className="inline-flex p-1 rounded-xl glass-surface border border-stone-300/80 dark:border-white/10 self-start"
          >
            <button
              type="button"
              onClick={() => handlePersonaToggle('girl')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activePersona === 'girl'
                  ? 'gloss-button text-white'
                  : 'text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
              }`}
            >
              👩 Girl Avatar &amp; Voice
            </button>
            <button
              type="button"
              onClick={() => handlePersonaToggle('boy')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activePersona === 'boy'
                  ? 'gloss-button text-white'
                  : 'text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
              }`}
            >
              🧑 Boy Avatar &amp; Voice
            </button>
          </div>

          <select
            value={voiceName}
            onChange={(e) => onSelectVoice(e.target.value as LiveVoiceName)}
            aria-label="Choose voice"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679] cursor-pointer"
          >
            <optgroup label="Girl Voices">
              {VOICE_CATALOG.filter((v) => v.persona === 'girl').map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.tone}
                </option>
              ))}
            </optgroup>
            <optgroup label="Boy Voices">
              {VOICE_CATALOG.filter((v) => v.persona === 'boy').map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.tone}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </section>

      {/* Speaking Language + Auto-Speak */}
      <section className="pt-5 border-t border-stone-300/70 dark:border-white/10 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
              Speaking &amp; Reply Language
            </div>
            <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
              Punjabi, Hindi, English, Hinglish, or any world language
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLanguagePicker}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-xs font-semibold glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Languages className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679]" />
            <span>{langDisplay.name}</span>
          </button>
        </div>

        {onToggleAutoSpeak && autoSpeak !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Volume2 className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679] mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                  Auto-Speak Text Replies
                </div>
                <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                  Read chat replies aloud automatically in your selected language
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleAutoSpeak}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                autoSpeak
                  ? 'gloss-button text-white'
                  : 'glass-surface border border-stone-300/80 dark:border-white/12 text-[#575D69] dark:text-[#9CA3AF]'
              }`}
            >
              {autoSpeak ? 'On' : 'Off'}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
