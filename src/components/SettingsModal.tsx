import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  Bell,
  Crown,
  Download,
  FolderKanban,
  Globe,
  Info,
  Languages,
  Lock,
  LogOut,
  Mail,
  Palette,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import type {
  BillingCycle,
  ChatMode,
  FamilyCharacterId,
  LiveVoiceName,
  MemoryCategory,
  MemoryRecord,
  OwnerProfileDirectoryResponse,
  PlanTier,
  TalkStyle,
  ThemePreference,
  UsageStats,
  UserAccountRecord,
  WorkspaceRecord,
} from '../types/novyx';
import { fetchOwnerProfilesApi } from '../lib/api';
import { getPlanMeta } from '../lib/plans';
import { getLanguageDisplay } from '../lib/languages';
import { TALK_SECTIONS } from '../lib/talkSections';
import { TalkCharacterControls } from './TalkCharacterControls';
import { PlansSection } from './PlansSection';
import { NovyxMark } from './NovyxLogo';

export type SettingsTab =
  | 'general'
  | 'appearance'
  | 'themes'
  | 'personalization'
  | 'voice'
  | 'language'
  | 'privacy'
  | 'notifications'
  | 'accessibility'
  | 'family'
  | 'advanced'
  | 'about'
  | 'talk'
  | 'tools'
  | 'plans'
  | 'account';

type CanonicalSettingsTab =
  | 'general'
  | 'appearance'
  | 'themes'
  | 'personalization'
  | 'voice'
  | 'language'
  | 'privacy'
  | 'notifications'
  | 'accessibility'
  | 'family'
  | 'advanced'
  | 'about';

function normalizeSettingsTab(tab: SettingsTab): CanonicalSettingsTab {
  switch (tab) {
    case 'talk':
      return 'family';
    case 'tools':
      return 'general';
    case 'plans':
      return 'advanced';
    case 'account':
      return 'personalization';
    default:
      return tab;
  }
}

interface SettingsModalProps {
  isOpen: boolean;
  initialTab?: SettingsTab;
  onClose: () => void;
  userAccount: UserAccountRecord | null;
  userEmail: string;
  memories: MemoryRecord[];
  idTokenGetter: () => Promise<string | null>;
  familyCharacter: FamilyCharacterId;
  onChangeFamilyCharacter: (id: FamilyCharacterId) => void;
  liveVoice: LiveVoiceName;
  onChangeLiveVoice: (voice: LiveVoiceName) => void;
  talkStyle: TalkStyle;
  onChangeTalkStyle: (style: TalkStyle) => void;
  onOpenLanguagePicker: () => void;
  onOpenLiveTalk: () => void;
  mode: ChatMode;
  onChangeMode: (mode: ChatMode) => void;
  webSearch: boolean;
  onToggleWebSearch: () => void;
  workspaces: WorkspaceRecord[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onOpenWorkspaceModal: () => void;
  hasActiveConversation: boolean;
  onExportConversation: () => void;
  ambientParticlesEnabled?: boolean;
  onToggleAmbientParticles?: () => void;
  onSaveProfile: (params: { displayName: string; email: string; profileBio: string }) => Promise<void>;
  onUpdateSettings: (
    updates: Partial<
      Pick<
        UserAccountRecord,
        | 'displayName'
        | 'profileBio'
        | 'profileCompleted'
        | 'themePreference'
        | 'defaultMode'
        | 'memoryEnabled'
        | 'webSearchDefault'
        | 'preferredLanguage'
        | 'autoSpeak'
        | 'talkStyle'
        | 'familyCharacter'
        | 'liveVoice'
        | 'planTier'
        | 'billingCycle'
      >
    >
  ) => Promise<void>;
  onCreateMemory: (content: string, category: MemoryCategory) => Promise<void>;
  onToggleMemory: (id: string, enabled: boolean) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const CATEGORIES: Array<{
  id: CanonicalSettingsTab;
  label: string;
  icon: typeof SlidersHorizontal;
}> = [
  { id: 'general', label: 'General', icon: SlidersHorizontal },
  { id: 'appearance', label: 'Appearance', icon: Sparkles },
  { id: 'themes', label: 'Themes', icon: Palette },
  { id: 'personalization', label: 'Personalization', icon: UserCheck },
  { id: 'voice', label: 'Voice Settings', icon: Volume2 },
  { id: 'language', label: 'Language', icon: Languages },
  { id: 'privacy', label: 'Privacy & Security', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'accessibility', label: 'Accessibility', icon: Accessibility },
  { id: 'family', label: 'Family-Friendly Options', icon: Users },
  { id: 'advanced', label: 'Advanced Settings', icon: Crown },
  { id: 'about', label: 'About HARNEX 9 AI', icon: Info },
];

export function SettingsModal({
  isOpen,
  initialTab = 'general',
  onClose,
  userAccount,
  userEmail,
  memories,
  idTokenGetter,
  familyCharacter,
  onChangeFamilyCharacter,
  liveVoice,
  onChangeLiveVoice,
  talkStyle,
  onChangeTalkStyle,
  onOpenLanguagePicker,
  onOpenLiveTalk,
  mode,
  onChangeMode,
  webSearch,
  onToggleWebSearch,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenWorkspaceModal,
  hasActiveConversation,
  onExportConversation,
  ambientParticlesEnabled = true,
  onToggleAmbientParticles,
  onSaveProfile,
  onUpdateSettings,
  onCreateMemory,
  onToggleMemory,
  onDeleteMemory,
  onSignOut,
}: SettingsModalProps) {
  const [tab, setTab] = useState<CanonicalSettingsTab>(() => normalizeSettingsTab(initialTab));
  const [displayName, setDisplayName] = useState(userAccount?.displayName || '');
  const [email, setEmail] = useState(userAccount?.email || userEmail || '');
  const [profileBio, setProfileBio] = useState(userAccount?.profileBio || '');
  const [profileStatus, setProfileStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [newMemory, setNewMemory] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('preference');
  const [usage, setUsage] = useState<UsageStats | null>(null);
  const [ownerDirectory, setOwnerDirectory] = useState<OwnerProfileDirectoryResponse | null>(null);

  // Client-side UI preferences persisted locally
  const [soundCues, setSoundCues] = useState<boolean>(() => {
    try {
      return localStorage.getItem('harnex9-sound-cues') !== 'false';
    } catch {
      return true;
    }
  });
  const [visualAlerts, setVisualAlerts] = useState<boolean>(() => {
    try {
      return localStorage.getItem('harnex9-visual-alerts') !== 'false';
    } catch {
      return true;
    }
  });
  const [reduceMotion, setReduceMotion] = useState<boolean>(() => {
    try {
      return localStorage.getItem('harnex9-reduce-motion') === 'true';
    } catch {
      return false;
    }
  });
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    try {
      return localStorage.getItem('harnex9-high-contrast') === 'true';
    } catch {
      return false;
    }
  });

  const isOwnerEmail =
    (userAccount?.email || userEmail || '').trim().toLowerCase() === 'officialroop01@gmail.com';

  useEffect(() => {
    if (isOpen) {
      setTab(normalizeSettingsTab(initialTab));
      setProfileError(null);
      setProfileStatus('idle');
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    setDisplayName(userAccount?.displayName || '');
    setEmail(userAccount?.email || userEmail || '');
    setProfileBio(userAccount?.profileBio || '');
  }, [userAccount?.displayName, userAccount?.email, userEmail, userAccount?.profileBio]);

  useEffect(() => {
    if (!isOpen || (tab !== 'personalization' && tab !== 'advanced')) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await idTokenGetter();
        if (!token) return;
        const resp = await fetch('/api/usage', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resp.ok && !cancelled) {
          const data = (await resp.json()) as UsageStats;
          setUsage(data);
        }
        if (isOwnerEmail) {
          const dir = await fetchOwnerProfilesApi(token);
          if (!cancelled) {
            setOwnerDirectory(dir);
          }
        } else if (!cancelled) {
          setOwnerDirectory(null);
        }
      } catch {
        // ignore transient fetch errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, tab, idTokenGetter, isOwnerEmail]);

  if (!isOpen || !userAccount) return null;

  const activePlan = getPlanMeta(userAccount.planTier || 'free');
  const langDisplay = getLanguageDisplay(userAccount.preferredLanguage || 'auto');

  const handleToggleReduceMotion = () => {
    const next = !reduceMotion;
    setReduceMotion(next);
    document.documentElement.classList.toggle('reduce-motion', next);
    try {
      localStorage.setItem('harnex9-reduce-motion', String(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleHighContrast = () => {
    const next = !highContrast;
    setHighContrast(next);
    document.documentElement.classList.toggle('high-contrast', next);
    try {
      localStorage.setItem('harnex9-high-contrast', String(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleSoundCues = () => {
    const next = !soundCues;
    setSoundCues(next);
    try {
      localStorage.setItem('harnex9-sound-cues', String(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleVisualAlerts = () => {
    const next = !visualAlerts;
    setVisualAlerts(next);
    try {
      localStorage.setItem('harnex9-visual-alerts', String(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim()) return;
    await onCreateMemory(newMemory.trim(), newCategory);
    setNewMemory('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full sm:max-w-5xl rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#000000] shadow-2xl overflow-hidden h-[90dvh] sm:h-[85dvh] max-h-[780px] flex flex-col pb-[env(safe-area-inset-bottom)]">
        {/* Top Modal Bar */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-[#050505] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <NovyxMark className="w-6 h-6 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB] truncate">
                HARNEX 9 AI Settings
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Configure appearance, voice, family options, and workspace controls
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-white/10 hover:text-[#0F172A] dark:hover:text-[#F4F7FB] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Category Strip */}
        <div className="md:hidden px-3 py-2.5 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#050505] overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5 min-w-max">
            {CATEGORIES.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'gloss-button text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F4F7FB] hover:bg-slate-200/60 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-Pane Body */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* Desktop Left Rail */}
          <aside className="hidden md:flex flex-col w-60 shrink-0 border-r border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#050505] p-3 overflow-y-auto space-y-1">
            {CATEGORIES.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center gap-2.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/12 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300 border border-cyan-500/35 shadow-[0_0_16px_-6px_rgba(34,211,238,0.45)]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F4F7FB] hover:bg-slate-200/50 dark:hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-cyan-600 dark:text-cyan-400' : ''
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-white dark:bg-[#000000]">
            {/* 1. GENERAL */}
            {tab === 'general' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    General
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Core response speed, web search grounding, and conversation tools
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Thinking Speed &amp; Depth
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Fast everyday replies, smart Auto-routing, or Deep reasoning
                      </div>
                    </div>
                    <div className="inline-flex self-start p-1 rounded-xl bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/10">
                      {(['fast', 'auto', 'reasoning'] as ChatMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            onChangeMode(m);
                            void onUpdateSettings({ defaultMode: m });
                          }}
                          className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                            mode === m
                              ? 'gloss-button text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F4F7FB]'
                          }`}
                        >
                          {m === 'reasoning' ? 'Deep' : m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-2.5">
                      <Globe className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                          Live Web Search Grounding
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Verify answers with up-to-date web sources and citations
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onToggleWebSearch();
                        void onUpdateSettings({ webSearchDefault: !webSearch });
                      }}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        webSearch
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {webSearch ? 'Enabled' : 'Off'}
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-2.5">
                      <Download className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                          Export Current Chat
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {hasActiveConversation
                            ? 'Download this conversation transcript as Markdown'
                            : 'Open any chat first to export its transcript'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!hasActiveConversation}
                      onClick={() => {
                        onExportConversation();
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-semibold bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-500/50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 2. APPEARANCE */}
            {tab === 'appearance' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Appearance
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pure Black 2035 Dark mode, Light mode, and ambient lighting effects
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                          Color Mode
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Pure Black 2035 Dark, Crisp Light, or System preference
                        </div>
                      </div>
                    </div>
                    <div className="inline-flex self-start p-1 rounded-xl bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/10">
                      {(['light', 'dark', 'system'] as ThemePreference[]).map((pref) => (
                        <button
                          key={pref}
                          type="button"
                          onClick={() => void onUpdateSettings({ themePreference: pref })}
                          className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                            userAccount.themePreference === pref
                              ? 'gloss-button text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-[#F4F7FB]'
                          }`}
                        >
                          {pref === 'dark' ? 'Pure Black' : pref}
                        </button>
                      ))}
                    </div>
                  </div>

                  {onToggleAmbientParticles && (
                    <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                          Ambient Background Particles
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Subtle drifting cyan, neon blue, and purple light particles
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onToggleAmbientParticles}
                        className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                          ambientParticlesEnabled
                            ? 'gloss-button text-white'
                            : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {ambientParticlesEnabled ? 'Enabled' : 'Off'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. THEMES */}
            {tab === 'themes' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Themes &amp; Neon Aura
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Shift the futuristic neon lighting mood and conversational tone across HARNEX 9 AI
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {TALK_SECTIONS.map((sec) => {
                    const isSelected = talkStyle === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => void onChangeTalkStyle(sec.id)}
                        className={`text-left p-4 rounded-2xl border transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-cyan-500/10 border-cyan-500/55 neon-active-card'
                            : 'bg-slate-50/70 dark:bg-[#08090D] border-slate-200 dark:border-white/10 hover:border-cyan-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                          <span>{sec.emoji}</span>
                          <span>{sec.label}</span>
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {sec.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 4. PERSONALIZATION */}
            {tab === 'personalization' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Personalization &amp; Profile
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Your identity, personal bio, saved memories, and member directory
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full gloss-button text-white flex items-center justify-center text-sm font-semibold shrink-0">
                        {(displayName.trim() || userAccount.displayName || 'H')
                          .slice(0, 1)
                          .toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB] truncate">
                          {displayName.trim() || userAccount.displayName || 'Your Profile'}
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <Mail className="w-3 h-3 text-cyan-600 dark:text-cyan-400 shrink-0" />
                          <span className="truncate">
                            {email.trim() || userEmail || 'Profile Email'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/35 text-[11px] font-semibold shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Profile Active</span>
                    </span>
                  </div>

                  {profileError && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                      {profileError}
                    </div>
                  )}

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setProfileError(null);
                      const cleanName = displayName.trim();
                      const cleanEmail = email.trim().toLowerCase();
                      if (cleanName.length < 2) {
                        setProfileError('Profile name must be at least 2 characters.');
                        return;
                      }
                      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
                        setProfileError('Please enter a valid email address.');
                        return;
                      }
                      setProfileStatus('saving');
                      try {
                        await onSaveProfile({
                          displayName: cleanName,
                          email: cleanEmail,
                          profileBio: profileBio.trim(),
                        });
                        setProfileStatus('saved');
                        setTimeout(() => setProfileStatus('idle'), 2000);
                      } catch (err) {
                        setProfileStatus('idle');
                        setProfileError(
                          err instanceof Error ? err.message : 'Unable to save profile.'
                        );
                      }
                    }}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-profile-name"
                        className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"
                      >
                        <span>Profile Name *</span>
                        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          Required for HARNEX 9 AI
                        </span>
                      </label>
                      <input
                        id="settings-profile-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={120}
                        value={displayName}
                        onChange={(e) => {
                          setDisplayName(e.target.value);
                          if (profileStatus === 'saved') setProfileStatus('idle');
                        }}
                        placeholder="Enter your profile name"
                        className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-profile-email"
                        className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300"
                      >
                        <span>Email Address *</span>
                        <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          No password needed
                        </span>
                      </label>
                      <input
                        id="settings-profile-email"
                        type="email"
                        required
                        maxLength={180}
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (profileStatus === 'saved') setProfileStatus('idle');
                        }}
                        placeholder="you@example.com"
                        className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-profile-bio"
                        className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                      >
                        About You / Role
                      </label>
                      <input
                        id="settings-profile-bio"
                        type="text"
                        maxLength={200}
                        value={profileBio}
                        onChange={(e) => {
                          setProfileBio(e.target.value);
                          if (profileStatus === 'saved') setProfileStatus('idle');
                        }}
                        placeholder="e.g., Founder, Student, or Family Member"
                        className="w-full min-h-[44px] px-3.5 rounded-xl text-sm bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Updates take effect immediately across chat &amp; live voice
                      </p>
                      <button
                        type="submit"
                        disabled={
                          profileStatus === 'saving' ||
                          displayName.trim().length < 2 ||
                          !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim().toLowerCase())
                        }
                        className="px-5 min-h-[42px] rounded-xl text-xs font-semibold gloss-button text-white transition-all cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        {profileStatus === 'saving'
                          ? 'Saving...'
                          : profileStatus === 'saved'
                            ? 'Profile Saved'
                            : 'Save Profile'}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Saved Memories Card */}
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-white/10">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Personal &amp; Family Memory
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Let HARNEX 9 AI remember helpful details you choose to save
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateSettings({ memoryEnabled: !userAccount.memoryEnabled })
                      }
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        userAccount.memoryEnabled
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {userAccount.memoryEnabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <form onSubmit={handleAddMemory} className="space-y-3">
                    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Saved Memories ({memories.length})
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB]"
                      >
                        <option value="preference">Preference</option>
                        <option value="project">Project</option>
                        <option value="fact">Fact</option>
                        <option value="style">Style</option>
                      </select>
                      <input
                        type="text"
                        maxLength={1000}
                        value={newMemory}
                        onChange={(e) => setNewMemory(e.target.value)}
                        placeholder="e.g., Speak warmly & explain step-by-step"
                        className="flex-1 min-h-[44px] px-3.5 rounded-xl text-sm bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="submit"
                        disabled={!newMemory.trim()}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-xl text-xs font-semibold gloss-button disabled:opacity-50 text-white cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </form>

                  {memories.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
                      No saved memories yet. Add preferences above or save details during chat.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {memories.map((mem) => (
                        <div
                          key={mem.id}
                          className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#000000]"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="text-sm text-[#0F172A] dark:text-[#F4F7FB] break-words">
                              {mem.content}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                              {mem.category} · {mem.enabled ? 'Active' : 'Paused'}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => void onToggleMemory(mem.id, !mem.enabled)}
                              className="min-h-[36px] px-3 rounded-lg text-xs font-semibold border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-[#08090D] text-[#0F172A] dark:text-[#F4F7FB] hover:border-cyan-500/50 cursor-pointer"
                            >
                              {mem.enabled ? 'Pause' : 'Enable'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void onDeleteMemory(mem.id)}
                              aria-label="Delete memory"
                              className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Owner Profile Directory (officialroop01@gmail.com) */}
                {isOwnerEmail && ownerDirectory && (
                  <div className="p-5 rounded-2xl border border-cyan-500/40 bg-cyan-500/[0.04] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
                          Owner Profile Directory
                        </div>
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                          All HARNEX 9 AI Member Sign-Ins ({ownerDirectory.profiles.length})
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          Target inbox: {ownerDirectory.ownerEmail} ·{' '}
                          {ownerDirectory.mailConfigured
                            ? 'Automatic email forwarding active'
                            : 'Add SMTP or Resend credentials in Secrets for automatic inbox delivery'}
                        </div>
                      </div>
                      {ownerDirectory.profiles.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const csvCell = (val: string) => {
                              const safe = /^[=+\-@]/.test(val) ? `'${val}` : val;
                              return `"${safe.replace(/"/g, '""')}"`;
                            };
                            const rows = [
                              ['Profile Name', 'Email', 'About / Role', 'Language', 'Last Active (UTC)'].join(','),
                              ...ownerDirectory.profiles.map((p) =>
                                [
                                  csvCell(p.displayName),
                                  csvCell(p.email),
                                  csvCell(p.profileBio || ''),
                                  csvCell(p.preferredLanguage || 'auto'),
                                  csvCell(new Date(p.updatedAtMs).toISOString()),
                                ].join(',')
                              ),
                            ].join('\n');
                            const blob = new Blob([rows], { type: 'text/csv;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = `harnex9-ai-profiles-${new Date().toISOString().slice(0, 10)}.csv`;
                            document.body.appendChild(link);
                            link.click();
                            link.remove();
                            URL.revokeObjectURL(url);
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl text-xs font-semibold gloss-button text-white cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export CSV</span>
                        </button>
                      )}
                    </div>

                    {ownerDirectory.profiles.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        No profile logins recorded yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                        {ownerDirectory.profiles.map((prof) => (
                          <div
                            key={prof.uid}
                            className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/10 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#0F172A] dark:text-[#F4F7FB] truncate">
                                {prof.displayName}
                                {prof.profileBio ? (
                                  <span className="font-normal text-slate-500 dark:text-slate-400">
                                    {' '}
                                    · {prof.profileBio}
                                  </span>
                                ) : null}
                              </div>
                              <div className="text-slate-500 dark:text-slate-400 truncate">
                                {prof.email}
                              </div>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                              {new Date(prof.updatedAtMs).toLocaleDateString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 5. VOICE SETTINGS */}
            {tab === 'voice' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Voice Settings
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Customize Talk Live avatar persona, voice synthesis, and auto-speak playback
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5">
                  <TalkCharacterControls
                    sectionFilter="voice"
                    familyCharacter={familyCharacter}
                    onSelectCharacter={onChangeFamilyCharacter}
                    voiceName={liveVoice}
                    onSelectVoice={onChangeLiveVoice}
                    talkStyle={talkStyle}
                    onChangeTalkStyle={onChangeTalkStyle}
                    language={userAccount.preferredLanguage}
                    onOpenLanguagePicker={onOpenLanguagePicker}
                    autoSpeak={userAccount.autoSpeak}
                    onToggleAutoSpeak={() =>
                      void onUpdateSettings({ autoSpeak: !userAccount.autoSpeak })
                    }
                    onStartLiveTalk={() => {
                      onClose();
                      onOpenLiveTalk();
                    }}
                  />
                </div>
              </div>
            )}

            {/* 6. LANGUAGE */}
            {tab === 'language' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Language
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    HARNEX 9 AI fluently understands and replies in over 100 world languages
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-cyan-500/12 border border-cyan-500/35 flex items-center justify-center text-cyan-600 dark:text-cyan-400 shrink-0">
                        <Languages className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                          Active Language: {langDisplay.nativeName}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {langDisplay.name} · Applies to chat replies, voice input, and TTS
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenLanguagePicker}
                      className="min-h-[42px] px-4 rounded-xl text-xs font-semibold gloss-button text-white cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Change Language
                    </button>
                  </div>

                  <TalkCharacterControls
                    sectionFilter="language"
                    familyCharacter={familyCharacter}
                    onSelectCharacter={onChangeFamilyCharacter}
                    voiceName={liveVoice}
                    onSelectVoice={onChangeLiveVoice}
                    talkStyle={talkStyle}
                    onChangeTalkStyle={onChangeTalkStyle}
                    language={userAccount.preferredLanguage}
                    onOpenLanguagePicker={onOpenLanguagePicker}
                  />
                </div>
              </div>
            )}

            {/* 7. PRIVACY & SECURITY */}
            {tab === 'privacy' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Privacy &amp; Security
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Session access, memory privacy, and account sign-out controls
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Long-Term Memory Storage
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Control whether saved profile memories inform assistant replies
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateSettings({ memoryEnabled: !userAccount.memoryEnabled })
                      }
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        userAccount.memoryEnabled
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {userAccount.memoryEnabled ? 'Memory Active' : 'Memory Paused'}
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Active Profile Session
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Signed in as {userAccount.email || userEmail || 'Active Member'} (passwordless token)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 rounded-xl text-xs font-semibold border border-rose-500/40 text-rose-600 dark:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 8. NOTIFICATIONS */}
            {tab === 'notifications' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Notifications
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Audio feedback and visual response preferences
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Voice &amp; Audio Cues
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Enable subtle voice readiness feedback during Live Talk sessions
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleSoundCues}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        soundCues
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {soundCues ? 'Enabled' : 'Muted'}
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Visual Response Alerts
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Show inline agent progress and error notices inside the workspace
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleVisualAlerts}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        visualAlerts
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {visualAlerts ? 'Enabled' : 'Off'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 9. ACCESSIBILITY */}
            {tab === 'accessibility' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Accessibility
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Motion control, visual contrast, and spoken output assistance
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 space-y-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Reduce Motion
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Minimize orbital animations, floating particles, and UI transitions
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleReduceMotion}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        reduceMotion
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {reduceMotion ? 'Reduced' : 'Standard'}
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        High Contrast Borders
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Strengthen card outlines and text contrast for easier reading
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleHighContrast}
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        highContrast
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {highContrast ? 'High Contrast' : 'Default'}
                    </button>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Auto-Speak Replies
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Automatically read HARNEX 9 AI answers aloud after completion
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateSettings({ autoSpeak: !userAccount.autoSpeak })
                      }
                      className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                        userAccount.autoSpeak
                          ? 'gloss-button text-white'
                          : 'bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {userAccount.autoSpeak ? 'Enabled' : 'Off'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 10. FAMILY-FRIENDLY OPTIONS */}
            {tab === 'family' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Family-Friendly Options
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Choose a Talk Section mood or family companion for warm, safe conversations
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5">
                  <TalkCharacterControls
                    sectionFilter="family"
                    familyCharacter={familyCharacter}
                    onSelectCharacter={onChangeFamilyCharacter}
                    voiceName={liveVoice}
                    onSelectVoice={onChangeLiveVoice}
                    talkStyle={talkStyle}
                    onChangeTalkStyle={onChangeTalkStyle}
                    language={userAccount.preferredLanguage}
                    onOpenLanguagePicker={onOpenLanguagePicker}
                    autoSpeak={userAccount.autoSpeak}
                    onToggleAutoSpeak={() =>
                      void onUpdateSettings({ autoSpeak: !userAccount.autoSpeak })
                    }
                    onStartLiveTalk={() => {
                      onClose();
                      onOpenLiveTalk();
                    }}
                  />
                </div>
              </div>
            )}

            {/* 11. ADVANCED SETTINGS */}
            {tab === 'advanced' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    Advanced Settings &amp; Plans
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Project workspaces, account usage metrics, rate limits, and membership tiers
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <FolderKanban className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        Projects &amp; Workspaces
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Switch folders or manage custom project system instructions
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={activeWorkspaceId}
                      onChange={(e) => onSelectWorkspace(e.target.value)}
                      aria-label="Active project folder"
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold bg-white dark:bg-[#000000] border border-slate-200 dark:border-white/12 text-[#0F172A] dark:text-[#F4F7FB] focus:outline-none focus:border-cyan-500 cursor-pointer"
                    >
                      <option value="all">All Projects</option>
                      <option value="general">General</option>
                      {workspaces.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={onOpenWorkspaceModal}
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border border-cyan-500/35 hover:bg-cyan-500/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Manage Projects
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Total Account Requests
                    </div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                      {userAccount.totalRequests.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] space-y-1">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Total Tokens Processed
                    </div>
                    <div className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                      {userAccount.totalTokens.toLocaleString()}
                    </div>
                  </div>
                </div>

                {usage && (
                  <div className="p-5 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] space-y-3">
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                      Rate Limits ({usage.dayKey} UTC)
                    </div>
                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex items-center justify-between">
                        <span>Requests in last minute</span>
                        <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                          {usage.minuteUsed} / {usage.minuteLimit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Daily requests</span>
                        <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                          {usage.dailyRequests} / {usage.dailyLimit}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Session tokens today</span>
                        <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F4F7FB]">
                          {usage.dailyTokens.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <PlansSection
                  currentPlan={userAccount.planTier || 'free'}
                  currentBillingCycle={userAccount.billingCycle || 'monthly'}
                  onSelectPlan={async (tier: PlanTier, cycle: BillingCycle) => {
                    await onUpdateSettings({ planTier: tier, billingCycle: cycle });
                  }}
                />
              </div>
            )}

            {/* 12. ABOUT HARNEX 9 AI */}
            {tab === 'about' && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                    About HARNEX 9 AI
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Intelligence Without Limits · Family-safe futuristic assistant &amp; quick guide
                  </p>
                </div>

                <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/[0.06] via-blue-500/[0.04] to-purple-500/[0.06] p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <NovyxMark className="w-9 h-9 shrink-0" />
                    <div>
                      <div className="text-base font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                        HARNEX 9 AI
                      </div>
                      <div className="text-xs text-cyan-700 dark:text-cyan-300">
                        Active Plan: {activePlan.name} · Created by Harroop Singh Wasan (WSN)
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    HARNEX 9 AI is built for families, creators, students, and builders worldwide—combining
                    real-time voice conversation, visual explanations, web research, and multi-language fluency
                    in a warm, privacy-first interface.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] space-y-1.5">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                      Voice &amp; Live Talk
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      Tap the Voice icon in the composer for speech-to-text, or open Talk Live from the sidebar
                      for real-time animated avatar conversation.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] space-y-1.5">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                      Attachments &amp; Camera
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      Use the + button or paperclip in the input box to share photos, documents, or live camera
                      snapshots for instant visual analysis.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] space-y-1.5">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                      Saved Chats &amp; Projects
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      Bookmark important conversations from the sidebar and organize chats into custom project
                      folders with tailored instructions.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#08090D] space-y-1.5">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F7FB]">
                      Keyboard Shortcuts
                    </div>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      Press <span className="font-mono text-[#0F172A] dark:text-[#F4F7FB]">Enter</span> to send,{' '}
                      <span className="font-mono text-[#0F172A] dark:text-[#F4F7FB]">Shift + Enter</span> for a
                      new line, and paste images directly into the composer.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
