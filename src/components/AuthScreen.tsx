import React, { useState } from 'react';
import {
  ArrowRight,
  Globe,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  UserCheck,
} from 'lucide-react';
import { getLanguageDisplay } from '../lib/languages';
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
      setLocalError('Please enter your Profile Name (at least 2 characters) to unlock Harnex9 AI.');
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
      className="min-h-[100dvh] flex flex-col bg-[#F5F4F0] dark:bg-[#0A0B0E] text-[#121417] dark:text-[#F3F2EE] adaptive-ambient-bg"
    >
      <header className="flex items-center justify-between gap-4 px-5 sm:px-8 h-16 border-b border-stone-300/70 dark:border-white/10 glass-surface shrink-0">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <NovyxMark className="w-6 h-6" />
          <span className="font-display text-lg font-semibold tracking-tight">Harnex9 AI</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl glass-surface border border-stone-300/80 dark:border-white/12 text-[#575D69] dark:text-[#D4B679] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-[510px] space-y-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl glass-surface border border-[#B5924C]/40 dark:border-[#D4B679]/35 text-[11px] font-semibold uppercase tracking-wider text-[#8C6D32] dark:text-[#D4B679]">
              <Lock className="w-3.5 h-3.5" />
              <span>Profile Required · Direct Access Without Password</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance gemini-gradient-text leading-tight">
              Think Beyond. Learn Beyond. Become More.
            </h1>
            <p className="text-[14px] sm:text-[15px] leading-relaxed text-[#575D69] dark:text-[#9CA3AF]">
              Enter your Profile Name and Email—no password or verification code needed—to unlock Harnex9 AI, Live Voice Talk, and family companions.
            </p>
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-3xl glass-panel border border-stone-300/80 dark:border-white/12 p-6 sm:p-7 space-y-5"
          >
            {/* Live Profile Identity Preview */}
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl glass-surface border border-stone-300/75 dark:border-white/10">
              <div className="w-11 h-11 rounded-full gloss-button text-white flex items-center justify-center text-base font-semibold shrink-0">
                {(trimmedName || trimmedEmail || 'H').slice(0, 1).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE] truncate">
                  {trimmedName || 'Your Profile Name'}
                </div>
                <div className="text-xs text-[#575D69] dark:text-[#9CA3AF] truncate">
                  {trimmedEmail || 'your.email@example.com'}
                </div>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#B5924C]/12 text-[#7A5D28] dark:bg-[#D4B679]/14 dark:text-[#D4B679] border border-[#B5924C]/35 dark:border-[#D4B679]/30 shrink-0">
                {canEnter ? 'Ready' : 'Required'}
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
                className="flex items-center justify-between text-xs font-semibold text-[#121417] dark:text-[#F3F2EE]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-[#8C6D32] dark:text-[#D4B679]" />
                  <span>Profile Name *</span>
                </span>
                <span className="text-[11px] font-normal text-[#575D69] dark:text-[#9CA3AF]">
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
                className="w-full min-h-[48px] px-4 rounded-2xl text-sm glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] placeholder:text-[#787F8C] dark:placeholder:text-[#717886] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
              />
            </div>

            {/* Required Email Address */}
            <div className="space-y-1.5">
              <label
                htmlFor="profile-email-input"
                className="flex items-center justify-between text-xs font-semibold text-[#121417] dark:text-[#F3F2EE]"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#8C6D32] dark:text-[#D4B679]" />
                  <span>Email Address *</span>
                </span>
                <span className="text-[11px] font-normal text-[#575D69] dark:text-[#9CA3AF]">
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
                className="w-full min-h-[48px] px-4 rounded-2xl text-sm glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] placeholder:text-[#787F8C] dark:placeholder:text-[#717886] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
              />
            </div>

            {/* Optional Role / Bio */}
            <div className="space-y-2">
              <label
                htmlFor="profile-bio-input"
                className="block text-xs font-semibold text-[#575D69] dark:text-[#9CA3AF]"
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
                className="w-full min-h-[44px] px-4 rounded-2xl text-sm glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] placeholder:text-[#787F8C] dark:placeholder:text-[#717886] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
              />
              <div className="flex flex-wrap gap-1.5">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setProfileBio(preset)}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                      profileBio === preset
                        ? 'bg-[#B5924C]/14 text-[#7A5D28] dark:bg-[#D4B679]/16 dark:text-[#D4B679] border-[#B5924C]/45 dark:border-[#D4B679]/40'
                        : 'glass-surface border-stone-300/75 dark:border-white/10 text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Preferred Language */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-[#575D69] dark:text-[#9CA3AF]">
                <Globe className="w-3.5 h-3.5 text-[#8C6D32] dark:text-[#D4B679]" />
                <span>Preferred Language:</span>
                <span className="font-semibold text-[#121417] dark:text-[#F3F2EE]">
                  {langMeta.name}
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenLanguagePicker}
                className="min-h-[34px] px-3 rounded-lg text-xs font-semibold glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 cursor-pointer"
              >
                Change
              </button>
            </div>

            <button
              type="submit"
              disabled={loading || !canEnter}
              className="w-full min-h-[48px] px-5 rounded-2xl gloss-button text-white text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Opening Your Profile...</span>
                </>
              ) : (
                <>
                  <span>Save Profile &amp; Enter Harnex9 AI</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-4 border-t border-stone-300/70 dark:border-white/10 space-y-2 text-xs text-[#575D69] dark:text-[#9CA3AF]">
              <div className="flex items-center justify-between gap-4">
                <span>Family Voice Companions</span>
                <span className="text-[#121417] dark:text-[#F3F2EE] font-medium text-right">
                  Papa · Mumma · Big Brother · Big Sister
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Profile Management</span>
                <span className="text-[#121417] dark:text-[#F3F2EE] font-medium text-right">
                  Edit Name, Email &amp; Bio anytime in Settings
                </span>
              </div>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
