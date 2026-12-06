import React, { useState } from 'react';
import {
  ArrowRight,
  Globe,
  Loader2,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { getLanguageDisplay } from '../lib/languages';
import { AmbientParticles } from './AmbientParticles';
import { HarnexOrb } from './HarnexOrb';
import { NovyxMark } from './NovyxLogo';

interface AuthScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  preferredLanguage: string;
  onOpenLanguagePicker: () => void;
  onSubmitProfile: (params: {
    displayName: string;
    email: string;
    profileBio: string;
  }) => Promise<void>;
  error: string | null;
}

const ROLE_PRESETS = ['Family Member', 'Student', 'Business & Founder', 'Creator & Engineer'];

export function AuthScreen({
  isDark,
  onToggleTheme,
  preferredLanguage,
  onOpenLanguagePicker,
  onSubmitProfile,
  error,
}: AuthScreenProps) {
  const [profileName, setProfileName] = useState('');
  const [email, setEmail] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const trimmedName = profileName.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const isNameValid = trimmedName.length >= 2;
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail);
  const canEnter = isNameValid && isEmailValid;
  const langMeta = getLanguageDisplay(preferredLanguage);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!isNameValid) {
      setLocalError('Please enter your Profile Name (at least 2 characters) to unlock HARNEX 9 AI.');
      return;
    }
    if (!isEmailValid) {
      setLocalError('Please enter a valid Email address.');
      return;
    }

    setLoading(true);
    try {
      await onSubmitProfile({
        displayName: trimmedName,
        email: trimmedEmail,
        profileBio: profileBio.trim(),
      });
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to open your profile.');
    } finally {
      setLoading(false);
    }
  };

  const activeError = localError || error;

  return (
    <div
      data-neon-mood="daily"
      className="relative min-h-[100dvh] flex flex-col bg-[#F4F6FB] dark:bg-[#050505] text-[#0F172A] dark:text-[#F4F7FB] adaptive-ambient-bg overflow-x-hidden"
    >
      <AmbientParticles />

      <header className="relative z-10 flex items-center justify-between gap-4 px-5 sm:px-8 h-16 border-b border-slate-200/80 dark:border-white/[0.08] glass-surface shrink-0">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <NovyxMark className="w-7 h-7" />
          <span className="font-display text-lg font-semibold tracking-tight">HARNEX 9 AI</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to pure black dark mode'}
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl glass-surface border border-slate-200 dark:border-white/10 text-slate-600 dark:text-cyan-400 hover:border-cyan-500/45 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-[520px] space-y-6 hx-msg-enter">
          <div className="text-center space-y-3">
            <HarnexOrb size="sm" isActive={loading} />
            <div className="text-xs font-medium tracking-[0.18em] uppercase text-blue-600 dark:text-cyan-400">
              HARNEX 9 AI · Direct Profile Access
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance gemini-gradient-text leading-tight">
              Think Beyond. Learn Beyond. Become More.
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              Enter your Profile Name and Email—no password needed—to unlock HARNEX 9 AI, Live Voice Talk, and family companions.
            </p>
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-3xl glass-panel border border-slate-200 dark:border-white/10 p-6 sm:p-7 space-y-5"
          >
            {/* Live Profile Identity Preview */}
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl pure-black-surface border border-slate-200 dark:border-white/10">
              <div className="w-11 h-11 rounded-full gloss-button text-white flex items-center justify-center text-base font-semibold shrink-0">
                {(trimmedName || trimmedEmail || 'H').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB] truncate">
                  {trimmedName || 'Your Profile Name'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {trimmedEmail || 'your.email@example.com'}
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-cyan-400 shrink-0 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{canEnter ? 'Ready' : 'Required'}</span>
              </span>
            </div>

            {activeError && (
              <div className="rounded-2xl border border-rose-300/70 dark:border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                {activeError}
              </div>
            )}

            {/* Required Profile Name */}
            <div className="space-y-1.5">
              <label
                htmlFor="profile-name-input"
                className="flex items-center justify-between text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                  <span>Profile Name *</span>
                </span>
                <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  Minimum 2 characters
                </span>
              </label>
              <input
                id="profile-name-input"
                type="text"
                required
                minLength={2}
                maxLength={120}
                autoFocus
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Enter your profile name (e.g., Harroop Singh)"
                className="w-full min-h-[48px] px-4 rounded-2xl text-sm pure-black-surface border border-slate-200 dark:border-white/10 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 focus:shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)] transition-all"
              />
            </div>

            {/* Required Email Address */}
            <div className="space-y-1.5">
              <label
                htmlFor="profile-email-input"
                className="flex items-center justify-between text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                  <span>Email Address *</span>
                </span>
                <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  No password required
                </span>
              </label>
              <input
                id="profile-email-input"
                type="email"
                required
                maxLength={320}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[48px] px-4 rounded-2xl text-sm pure-black-surface border border-slate-200 dark:border-white/10 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 focus:shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)] transition-all"
              />
            </div>

            {/* Optional Role / Bio */}
            <div className="space-y-2">
              <label
                htmlFor="profile-bio-input"
                className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                About You / Role (Optional)
              </label>
              <input
                id="profile-bio-input"
                type="text"
                maxLength={200}
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                placeholder="e.g., Business Founder, Student, or Family Member"
                className="w-full min-h-[44px] px-4 rounded-2xl text-sm pure-black-surface border border-slate-200 dark:border-white/10 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70 transition-all"
              />
              <div className="flex flex-wrap gap-1.5">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setProfileBio(preset)}
                    className={`min-h-[32px] px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
                      profileBio === preset
                        ? 'bg-cyan-500/12 text-blue-700 dark:text-cyan-300 border-cyan-500/50 neon-active-card'
                        : 'pure-black-surface border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-cyan-400/35 hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Preferred Language */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" />
                <span>Language:</span>
                <span className="font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                  {langMeta.name}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenLanguagePicker}
                className="min-h-[36px] px-3.5 rounded-xl text-xs font-semibold pure-black-surface border border-slate-200 dark:border-white/10 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-400/45 transition-colors cursor-pointer whitespace-nowrap"
              >
                Change
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || !canEnter}
              className="w-full min-h-[48px] px-5 rounded-2xl gloss-button text-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Opening Your Profile...</span>
                </>
              ) : (
                <>
                  <span>Enter HARNEX 9 AI</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-3.5 border-t border-slate-200 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Papa · Mumma · Big Brother · Big Sister</span>
              <span>Edit anytime in Settings</span>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
