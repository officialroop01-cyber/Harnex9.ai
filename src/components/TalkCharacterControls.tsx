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
  sectionFilter?: 'all' | 'family' | 'voice' | 'language';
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
  sectionFilter = 'all',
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

  const showFamily = sectionFilter === 'all' || sectionFilter === 'family';
  const showVoice = sectionFilter === 'all' || sectionFilter === 'voice';
  const showLanguage = sectionFilter === 'all' || sectionFilter === 'language';

  return (
    <div className="space-y-6">
      {/* Talk Sections (Serious / Study / Business, Daily, Funny) */}
      {showFamily && (
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                Talk Sections
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose how HARNEX 9 AI talks and thinks across Chat &amp; Live Voice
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
                      ? 'bg-cyan-500/12 border-cyan-400/55 text-[#0F172A] dark:text-white neon-active-card'
                      : 'pure-black-surface border-slate-200 dark:border-white/10 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-400/40'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <span>{sec.emoji}</span>
                    <span>
                      {sec.number}. {sec.label}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                    {sec.tagline}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Companion / 4 Family Characters Picker */}
      {showFamily && (
        <section
          className={`${sectionFilter === 'all' ? 'pt-5 border-t border-slate-200 dark:border-white/[0.08]' : ''} space-y-3`}
        >
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
              Family-Friendly Companions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Talk with Papa Ji, Mumma Ji, Big Brother, Big Sister, or Unified HARNEX 9 AI
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Default HARNEX 9 AI Card */}
            <button
              type="button"
              onClick={() => onSelectCharacter('none')}
              className={`sm:col-span-2 flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-all cursor-pointer min-h-[60px] ${
                familyCharacter === 'none'
                  ? 'bg-cyan-500/12 border-cyan-400/55 text-[#0F172A] dark:text-white neon-active-card'
                  : 'pure-black-surface border-slate-200 dark:border-white/10 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-400/40'
              }`}
            >
              <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 flex items-center justify-center text-lg shrink-0">
                🤖
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold">HARNEX 9 AI · Unified Mind</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  95% wise, serious &amp; caring · 5% natural human wit
                </div>
              </div>
              <span className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 shrink-0">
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
                      ? 'bg-cyan-500/12 border-cyan-400/55 text-[#0F172A] dark:text-white neon-active-card'
                      : 'pure-black-surface border-slate-200 dark:border-white/10 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-400/40'
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 flex items-center justify-center text-lg shrink-0">
                    {char.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">
                      {char.number}. {char.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {char.tagline}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Avatar Body & Speaking Voice Picker */}
      {showVoice && (
        <section
          className={`${sectionFilter === 'all' ? 'pt-5 border-t border-slate-200 dark:border-white/[0.08]' : ''} space-y-4`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                Talking Avatar &amp; Speaking Voice
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose your animated companion style and natural live speaking voice
              </p>
            </div>
            {onStartLiveTalk && sectionFilter === 'voice' && (
              <button
                type="button"
                onClick={onStartLiveTalk}
                className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl gloss-button text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <AudioLines className="w-3.5 h-3.5" />
                <span>Launch Talk Live</span>
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div
              role="group"
              aria-label="Avatar persona"
              className="inline-flex p-1 rounded-xl pure-black-surface border border-slate-200 dark:border-white/10 self-start"
            >
              <button
                type="button"
                onClick={() => handlePersonaToggle('girl')}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activePersona === 'girl'
                    ? 'gloss-button text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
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
                    : 'text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                }`}
              >
                🧑 Boy Avatar &amp; Voice
              </button>
            </div>

            <select
              value={voiceName}
              onChange={(e) => onSelectVoice(e.target.value as LiveVoiceName)}
              aria-label="Choose voice"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl text-xs sm:text-sm font-medium pure-black-surface border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] focus:outline-none focus:border-cyan-400/70 cursor-pointer"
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

          {onToggleAutoSpeak && autoSpeak !== undefined && (
            <div className="pt-3 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <Volume2 className="w-4 h-4 text-blue-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Auto-Speak Text Replies
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Read chat replies aloud automatically in your selected language
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleAutoSpeak}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                  autoSpeak
                    ? 'gloss-button text-white'
                    : 'pure-black-surface border border-slate-200 dark:border-white/12 text-slate-500 dark:text-slate-400'
                }`}
              >
                {autoSpeak ? 'On' : 'Off'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* Speaking Language */}
      {showLanguage && (
        <section
          className={`${sectionFilter === 'all' ? 'pt-5 border-t border-slate-200 dark:border-white/[0.08]' : ''} space-y-4`}
        >
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                Speaking &amp; Reply Language
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Punjabi, Hindi, English, Hinglish, or any world language
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenLanguagePicker}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-xl text-xs font-semibold pure-black-surface border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-400/50 transition-all cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Languages className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              <span>{langDisplay.name}</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
