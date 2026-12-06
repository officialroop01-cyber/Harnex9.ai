import React, { useMemo, useState } from 'react';
import { Check, Languages, Search, X } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../lib/languages';

interface LanguagePickerProps {
  isOpen: boolean;
  selectedLanguage: string;
  onSelect: (languageId: string) => void;
  onClose: () => void;
}

export function LanguagePicker({
  isOpen,
  selectedLanguage,
  onSelect,
  onClose,
}: LanguagePickerProps) {
  const [query, setQuery] = useState('');

  const featured = useMemo(
    () => SUPPORTED_LANGUAGES.filter((l) => l.featured),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.id.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isOpen) return null;

  const trimmedQuery = query.trim();
  const hasExactMatch = SUPPORTED_LANGUAGES.some(
    (l) =>
      l.id.toLowerCase() === trimmedQuery.toLowerCase() ||
      l.name.toLowerCase() === trimmedQuery.toLowerCase()
  );

  const handleChoose = (langId: string) => {
    onSelect(langId);
    setQuery('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/12 glass-panel overflow-hidden max-h-[85dvh] flex flex-col pb-[env(safe-area-inset-bottom)]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-slate-200 dark:border-white/10 pure-black-surface shrink-0">
          <div className="flex items-center gap-2.5">
            <Languages className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
              Chat &amp; Speak Language
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language picker"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Featured */}
        <div className="px-5 pt-4 pb-3 space-y-3 border-b border-slate-200 dark:border-white/10 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Punjabi, Hindi, or any world language..."
              autoFocus
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl text-sm pure-black-surface border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/70"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {featured.map((lang) => {
              const active = selectedLanguage.toLowerCase() === lang.id.toLowerCase();
              return (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => handleChoose(lang.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-2xl text-left border transition-all cursor-pointer ${
                    active
                      ? 'bg-cyan-500/12 border-cyan-400/55 text-[#0F172A] dark:text-white neon-active-card'
                      : 'pure-black-surface border-slate-200 dark:border-white/10 hover:border-cyan-400/40 text-[#0F172A] dark:text-[#F4F7FB]'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{lang.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {lang.nativeName}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* All Languages List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {trimmedQuery && !hasExactMatch && (
            <button
              type="button"
              onClick={() => handleChoose(trimmedQuery.slice(0, 64))}
              className="w-full flex items-center justify-between px-3.5 min-h-[44px] rounded-2xl text-sm bg-cyan-500/12 border border-cyan-400/40 text-blue-700 dark:text-cyan-300 transition-colors cursor-pointer"
            >
              <span>
                Use custom language: <strong>{trimmedQuery}</strong>
              </span>
              <span className="text-xs font-medium">Select</span>
            </button>
          )}

          {filtered.map((lang) => {
            const active = selectedLanguage.toLowerCase() === lang.id.toLowerCase();
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => handleChoose(lang.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 min-h-[44px] rounded-2xl text-sm transition-all cursor-pointer ${
                  active
                    ? 'bg-cyan-500/12 text-[#0F172A] dark:text-white border border-cyan-400/45'
                    : 'text-[#0F172A] dark:text-[#F4F7FB] hover:bg-slate-100 dark:hover:bg-white/[0.06] border border-transparent'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-medium truncate">{lang.name}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {lang.nativeName}
                  </span>
                </div>
                {active && <Check className="w-4 h-4 shrink-0 text-blue-600 dark:text-cyan-400" />}
              </button>
            );
          })}

          {filtered.length === 0 && !trimmedQuery && (
            <p className="text-xs text-center text-slate-500 dark:text-slate-400 py-6">
              Type any language name above to use it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
