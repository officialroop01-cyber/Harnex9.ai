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
      {/* Companion / 10 Family Characters Picker */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Choose Your Companion (10 Digital Family Characters + NOVYX AI)
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              Talk with Mama, Mami, Papa, Mumma, Nana, Nani, Dada, Dadi, Big Brother, or Big Sister in Voice &amp; Chat
            </p>
          </div>
          {onStartLiveTalk && (
            <button
              type="button"
              onClick={onStartLiveTalk}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] dark:text-[#042F2E] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <AudioLines className="w-3.5 h-3.5" />
              <span>Talk Live Now</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Default NOVYX AI Card */}
          <button
            type="button"
            onClick={() => onSelectCharacter('none')}
            className={`sm:col-span-2 flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-colors cursor-pointer min-h-[60px] ${
              familyCharacter === 'none'
                ? 'bg-[#E6F7F5] border-[#0F766E] text-[#0F514C] dark:bg-[#133A38] dark:border-[#2DD4BF] dark:text-[#CCFBF1]'
                : 'bg-[#F8FAFC] dark:bg-[#0B1114] border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2429]'
            }`}
          >
            <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238] flex items-center justify-center text-lg shrink-0">
              🤖
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold">NOVYX AI · Unified Intelligence</div>
              <div className="text-xs opacity-80 truncate">
                95% wise, serious &amp; caring · 5% natural human wit
              </div>
            </div>
            <span className="text-[11px] font-semibold shrink-0">
              {familyCharacter === 'none' ? 'Selected' : 'Select'}
            </span>
          </button>

          {/* All 10 Digital Family Characters */}
          {FAMILY_CHARACTERS.map((char) => {
            const active = familyCharacter === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => onSelectCharacter(char.id)}
                className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left transition-colors cursor-pointer min-h-[64px] ${
                  active
                    ? 'bg-[#E6F7F5] border-[#0F766E] text-[#0F514C] dark:bg-[#133A38] dark:border-[#2DD4BF] dark:text-[#CCFBF1]'
                    : 'bg-[#F8FAFC] dark:bg-[#0B1114] border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2429]'
                }`}
              >
                <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238] flex items-center justify-center text-lg shrink-0">
                  {char.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">
                    {char.number}. {char.label}
                  </div>
                  <div className="text-[11px] opacity-80 truncate">{char.tagline}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Robot Face & Voice Picker */}
      <section className="pt-5 border-t border-[#E2E8F0] dark:border-[#253238] space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Robotic Face &amp; Speaking Voice
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            Boy voices automatically show the Boy Robot Face; Girl voices show the Girl Robot Face
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div
            role="group"
            aria-label="Robot face persona"
            className="inline-flex p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] self-start"
          >
            <button
              type="button"
              onClick={() => handlePersonaToggle('girl')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activePersona === 'girl'
                  ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                  : 'text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              👩 Girl Face &amp; Voice
            </button>
            <button
              type="button"
              onClick={() => handlePersonaToggle('boy')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activePersona === 'boy'
                  ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                  : 'text-[#475569] dark:text-[#CBD5E1]'
              }`}
            >
              🧑 Boy Face &amp; Voice
            </button>
          </div>

          <select
            value={voiceName}
            onChange={(e) => onSelectVoice(e.target.value as LiveVoiceName)}
            aria-label="Choose voice"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] cursor-pointer"
          >
            <optgroup label="Girl Voices (Girl Robot Face)">
              {VOICE_CATALOG.filter((v) => v.persona === 'girl').map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.tone}
                </option>
              ))}
            </optgroup>
            <optgroup label="Boy Voices (Boy Robot Face)">
              {VOICE_CATALOG.filter((v) => v.persona === 'boy').map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} — {v.tone}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </section>

      {/* 3 Talk Sections */}
      <section className="pt-5 border-t border-[#E2E8F0] dark:border-[#253238] space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Talk Section Mood
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
            Switch anytime between Serious/Study, Normal Daily Talk, or Funny Mode
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {TALK_SECTIONS.map((sec) => {
            const active = talkStyle === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onChangeTalkStyle(sec.id)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer min-h-[56px] ${
                  active
                    ? 'bg-[#E6F7F5] border-[#0F766E] text-[#0F514C] dark:bg-[#133A38] dark:border-[#2DD4BF] dark:text-[#CCFBF1]'
                    : 'bg-[#F8FAFC] dark:bg-[#0B1114] border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2429]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span>{sec.emoji}</span>
                  <span>
                    {sec.number}. {sec.shortLabel}
                  </span>
                </div>
                <div className="text-[11px] opacity-80 mt-0.5 leading-snug">{sec.tagline}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Speaking Language + Auto-Speak */}
      <section className="pt-5 border-t border-[#E2E8F0] dark:border-[#253238] space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Speaking &amp; Reply Language
            </div>
            <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              Punjabi, Hindi, English, Hinglish, or any world language
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLanguagePicker}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-xs font-semibold bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#E2E8F0] dark:hover:bg-[#253238] transition-colors cursor-pointer shrink-0"
          >
            <Languages className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
            <span>{langDisplay.name}</span>
          </button>
        </div>

        {onToggleAutoSpeak && autoSpeak !== undefined && (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-2.5">
              <Volume2 className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Auto-Speak Text Replies
                </div>
                <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                  Read chat replies aloud automatically in your selected language
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleAutoSpeak}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                autoSpeak
                  ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                  : 'bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] text-[#475569] dark:text-[#CBD5E1]'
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
