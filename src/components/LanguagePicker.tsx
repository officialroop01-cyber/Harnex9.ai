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
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-[1px]">
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] overflow-hidden max-h-[85dvh] flex flex-col pb-[env(safe-area-inset-bottom)]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 border-b border-[#E2E8F0] dark:border-[#253238] shrink-0">
          <div className="flex items-center gap-2.5">
            <Languages className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
            <h2 className="font-display text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Chat &amp; Speak Language
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language picker"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#64748B] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search + Featured */}
        <div className="px-5 pt-4 pb-3 space-y-3 border-b border-[#E2E8F0] dark:border-[#253238] shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Punjabi, Hindi, or any world language..."
              autoFocus
              className="w-full min-h-[44px] pl-10 pr-4 rounded-2xl text-sm bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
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
                  className={`min-h-[44px] px-3 py-2 rounded-2xl text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E6F7F5] border-[#0F766E]/40 text-[#0F514C] dark:bg-[#133A38] dark:border-[#2DD4BF]/40 dark:text-[#CCFBF1]'
                      : 'bg-[#F8FAFC] dark:bg-[#0B1114] border-[#E2E8F0] dark:border-[#253238] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2429] text-[#0F172A] dark:text-[#F1F5F9]'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{lang.name}</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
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
              className="w-full flex items-center justify-between px-3.5 min-h-[44px] rounded-2xl text-sm bg-[#E6F7F5] dark:bg-[#133A38] text-[#0F514C] dark:text-[#CCFBF1] transition-colors cursor-pointer"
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
                className={`w-full flex items-center justify-between gap-3 px-3.5 min-h-[44px] rounded-2xl text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E6F7F5] text-[#0F514C] dark:bg-[#133A38] dark:text-[#CCFBF1]'
                    : 'text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2429]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-medium truncate">{lang.name}</span>
                  <span className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                    {lang.nativeName}
                  </span>
                </div>
                {active && <Check className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}

          {filtered.length === 0 && !trimmedQuery && (
            <p className="text-xs text-center text-[#64748B] dark:text-[#94A3B8] py-6">
              Type any language name above to use it.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
