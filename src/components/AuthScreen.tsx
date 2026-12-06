import React, { useState } from 'react';
import { ArrowRight, Loader2, Moon, Sun } from 'lucide-react';
import { NovyxMark } from './NovyxLogo';

interface AuthScreenProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onSignIn: () => Promise<void>;
  error: string | null;
}

export function AuthScreen({
  isDark,
  onToggleTheme,
  onSignIn,
  error,
}: AuthScreenProps) {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F8FAFC] dark:bg-[#0B1114] text-[#0F172A] dark:text-[#F1F5F9]">
      <header className="flex items-center justify-between gap-4 px-5 sm:px-8 h-16 border-b border-[#E2E8F0] dark:border-[#253238] bg-white/90 dark:bg-[#131B1F]/90 backdrop-blur-xs">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <NovyxMark className="w-6 h-6" />
          <span className="font-display text-lg font-semibold tracking-tight">NOVYX AI</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-[#F1F5F9] dark:bg-[#1A2429] text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0] dark:hover:bg-[#253238] transition-colors cursor-pointer"
        >
          {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-[480px] space-y-7">
          <div className="space-y-3">
            <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              NOVYX AI · Family &amp; Personal Intelligence
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance gemini-gradient-text leading-tight">
              Think Beyond. Learn Beyond. Become More.
            </h1>
            <p className="text-[15px] leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              A calm, family-ready AI home—talk live with Mama, Mami, Papa, Mumma, Nana, Nani, Dada, Dadi, Big Brother, and Big Sister in Punjabi, Hindi, or English.
            </p>
          </div>

          <div className="rounded-3xl bg-white dark:bg-[#131B1F] border border-[#E2E8F0] dark:border-[#253238] p-6 sm:p-7 space-y-5">
            {error && (
              <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleLogin()}
              disabled={loading}
              className="w-full min-h-[48px] px-5 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#2DD4BF] dark:hover:bg-[#5EEAD4] text-white dark:text-[#042F2E] text-sm font-semibold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <span>Continue with Google</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253238] space-y-2.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <div className="flex items-center justify-between gap-4">
                <span>10 Family Voice Companions</span>
                <span className="text-[#0F172A] dark:text-[#F1F5F9] font-medium text-right">
                  Parents · Elders · Mama/Mami · Siblings
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Languages &amp; Vision</span>
                <span className="text-[#0F172A] dark:text-[#F1F5F9] font-medium text-right">
                  Punjabi · Hindi · English · Camera
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span>Membership Tiers</span>
                <span className="text-[#0F172A] dark:text-[#F1F5F9] font-medium text-right tabular-nums">
                  Discovery · Essential · Advanced · Elite
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
