import React, { useEffect, useState } from 'react';
import {
  Crown,
  Download,
  FolderKanban,
  Globe,
  LogOut,
  Mail,
  Palette,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserCheck,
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
import { TalkCharacterControls } from './TalkCharacterControls';
import { PlansSection } from './PlansSection';

export type SettingsTab = 'talk' | 'tools' | 'plans' | 'account';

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

const TAB_LABELS: Array<{
  id: SettingsTab;
  label: string;
  icon: typeof Sparkles;
}> = [
  { id: 'talk', label: 'Talk & Avatar', icon: Sparkles },
  { id: 'tools', label: 'Tools & Theme', icon: SlidersHorizontal },
  { id: 'plans', label: 'Plans & Model', icon: Crown },
  { id: 'account', label: 'Profile & Account', icon: UserCheck },
];

export function SettingsModal({
  isOpen,
  initialTab = 'talk',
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
  onSaveProfile,
  onUpdateSettings,
  onCreateMemory,
  onToggleMemory,
  onDeleteMemory,
  onSignOut,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [displayName, setDisplayName] = useState(userAccount?.displayName || '');
  const [email, setEmail] = useState(userAccount?.email || userEmail || '');
  const [profileBio, setProfileBio] = useState(userAccount?.profileBio || '');
  const [profileStatus, setProfileStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [newMemory, setNewMemory] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('preference');
  const [usage, setUsage] = useState<UsageStats | null>(null);
  const [ownerDirectory, setOwnerDirectory] = useState<OwnerProfileDirectoryResponse | null>(null);

  const isOwnerEmail =
    (userAccount?.email || userEmail || '').trim().toLowerCase() === 'officialroop01@gmail.com';

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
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
    if (!isOpen || tab !== 'account') return;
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

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim()) return;
    await onCreateMemory(newMemory.trim(), newCategory);
    setNewMemory('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/65 backdrop-blur-md">
      <div className="w-full sm:max-w-4xl rounded-t-3xl sm:rounded-3xl border border-stone-300/80 dark:border-white/12 glass-panel overflow-hidden max-h-[92dvh] flex flex-col pb-[env(safe-area-inset-bottom)]">
        {/* Header + Unified Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 sm:px-6 py-3.5 border-b border-stone-300/70 dark:border-white/10 glass-surface shrink-0">
          <div className="flex items-center gap-3 sm:gap-5 flex-wrap min-w-0">
            <h2 className="text-base font-semibold text-[#121417] dark:text-[#F3F2EE] whitespace-nowrap">
              Settings
            </h2>
            <nav
              aria-label="Settings sections"
              className="flex items-center gap-1 p-1 rounded-xl glass-surface border border-stone-300/80 dark:border-white/10 overflow-x-auto max-w-full"
            >
              {TAB_LABELS.map((item) => {
                const Icon = item.icon;
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'gloss-button text-white'
                        : 'text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#575D69] dark:text-[#9CA3AF] hover:bg-stone-200/60 dark:hover:bg-white/10 hover:text-[#121417] dark:hover:text-[#F3F2EE] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'talk' && (
            <div className="rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface p-5">
              <TalkCharacterControls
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
          )}

          {tab === 'tools' && (
            <div className="space-y-6">
              {/* Chat Tools & Appearance Card */}
              <div className="rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface p-5 space-y-5">
                {/* Appearance Theme Selector right in Tools */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Palette className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                        Appearance Theme
                      </div>
                      <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                        Sober Alabaster Light, Matte Obsidian Dark, or System default
                      </div>
                    </div>
                  </div>
                  <div className="inline-flex self-start p-1 rounded-xl glass-surface border border-stone-300/80 dark:border-white/10">
                    {(['light', 'dark', 'system'] as ThemePreference[]).map((pref) => (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => void onUpdateSettings({ themePreference: pref })}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                          userAccount.themePreference === pref
                            ? 'gloss-button text-white'
                            : 'text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
                        }`}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-300/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                      Thinking Speed &amp; Depth
                    </div>
                    <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                      Fast everyday replies, smart Auto-routing, or Deep reasoning
                    </div>
                  </div>
                  <div className="inline-flex self-start p-1 rounded-xl glass-surface border border-stone-300/80 dark:border-white/10">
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
                            : 'text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
                        }`}
                      >
                        {m === 'reasoning' ? 'Deep' : m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-300/70 dark:border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <Globe className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                        Live Web Search Grounding
                      </div>
                      <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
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
                        : 'glass-surface border border-stone-300/80 dark:border-white/12 text-[#575D69] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {webSearch ? 'Enabled' : 'Off'}
                  </button>
                </div>

                <div className="pt-4 border-t border-stone-300/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <FolderKanban className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                        Family &amp; Project Folders
                      </div>
                      <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                        Filter chats or add custom instructions for a workspace
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={activeWorkspaceId}
                      onChange={(e) => onSelectWorkspace(e.target.value)}
                      aria-label="Active workspace folder"
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679] cursor-pointer"
                    >
                      <option value="all">All Folders</option>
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
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold bg-[#B5924C]/12 text-[#7A5D28] dark:bg-[#D4B679]/14 dark:text-[#D4B679] border border-[#B5924C]/35 dark:border-[#D4B679]/30 hover:bg-[#B5924C]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Manage Folders
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-300/70 dark:border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <Download className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                        Export Current Chat
                      </div>
                      <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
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
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-semibold glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/50 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>
                </div>
              </div>

              {/* Saved Memories Card */}
              <div className="rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface p-5 space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-300/70 dark:border-white/10">
                  <div>
                    <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                      Personal &amp; Family Memory
                    </div>
                    <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                      Let Harnex9 AI remember helpful details you choose to save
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
                        : 'glass-surface border border-stone-300/80 dark:border-white/12 text-[#575D69] dark:text-[#9CA3AF]'
                    }`}
                  >
                    {userAccount.memoryEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <form
                  onSubmit={handleAddMemory}
                  className="space-y-3 pb-4 border-b border-stone-300/70 dark:border-white/10"
                >
                  <div className="text-xs font-semibold text-[#575D69] dark:text-[#9CA3AF]">
                    Saved Family &amp; Personal Memories ({memories.length})
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-semibold glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE]"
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
                      placeholder="e.g., Speak warmly in simple Punjabi & explain step-by-step"
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl text-sm glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] placeholder:text-[#787F8C] dark:placeholder:text-[#717886] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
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
                  <p className="text-xs sm:text-sm text-[#575D69] dark:text-[#9CA3AF] py-2">
                    No saved memories yet. Add helpful family preferences above or save details during conversation.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {memories.map((mem) => (
                      <div
                        key={mem.id}
                        className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-stone-300/75 dark:border-white/10 glass-surface"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm text-[#121417] dark:text-[#F3F2EE] break-words">
                            {mem.content}
                          </div>
                          <div className="text-[11px] text-[#575D69] dark:text-[#9CA3AF] capitalize">
                            {mem.category} · {mem.enabled ? 'Active' : 'Paused'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void onToggleMemory(mem.id, !mem.enabled)}
                            className="min-h-[36px] px-3 rounded-lg text-xs font-semibold border border-stone-300/80 dark:border-white/12 glass-surface text-[#121417] dark:text-[#F3F2EE] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 cursor-pointer"
                          >
                            {mem.enabled ? 'Pause' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteMemory(mem.id)}
                            aria-label="Delete memory"
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#575D69] dark:text-[#9CA3AF] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'plans' && (
            <PlansSection
              currentPlan={userAccount.planTier || 'free'}
              currentBillingCycle={userAccount.billingCycle || 'monthly'}
              onSelectPlan={async (tier: PlanTier, cycle: BillingCycle) => {
                await onUpdateSettings({ planTier: tier, billingCycle: cycle });
              }}
            />
          )}

          {tab === 'account' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface p-5 space-y-5">
                {/* Profile Header Badge */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-300/70 dark:border-white/10">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full gloss-button text-white flex items-center justify-center text-sm font-semibold shrink-0">
                      {(displayName.trim() || userAccount.displayName || 'H').slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE] truncate">
                        {displayName.trim() || userAccount.displayName || 'Your Profile'}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#575D69] dark:text-[#9CA3AF]">
                        <Mail className="w-3 h-3 text-[#8C6D32] dark:text-[#D4B679] shrink-0" />
                        <span className="truncate">{email.trim() || userEmail || 'Profile Email'}</span>
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#B5924C]/12 text-[#7A5D28] dark:bg-[#D4B679]/14 dark:text-[#D4B679] border border-[#B5924C]/35 dark:border-[#D4B679]/30 text-[11px] font-semibold shrink-0">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Profile Active · Full Access</span>
                  </span>
                </div>

                {profileError && (
                  <div className="rounded-xl border border-rose-300/70 dark:border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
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
                      className="flex items-center justify-between text-xs font-semibold text-[#575D69] dark:text-[#9CA3AF]"
                    >
                      <span>Profile Name *</span>
                      <span className="text-[11px] font-normal">Required for Harnex9 AI</span>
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
                      className="w-full min-h-[44px] px-3.5 rounded-xl text-sm glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-profile-email"
                      className="flex items-center justify-between text-xs font-semibold text-[#575D69] dark:text-[#9CA3AF]"
                    >
                      <span>Email Address *</span>
                      <span className="text-[11px] font-normal">No password needed</span>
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
                      className="w-full min-h-[44px] px-3.5 rounded-xl text-sm glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="settings-profile-bio"
                      className="block text-xs font-semibold text-[#575D69] dark:text-[#9CA3AF]"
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
                      className="w-full min-h-[44px] px-3.5 rounded-xl text-sm glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                      Passwordless profile · Updates take effect immediately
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

                <div className="pt-4 border-t border-stone-300/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                      Appearance Theme
                    </div>
                    <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                      Sober Alabaster Light Glass, Matte Obsidian Dark Glass, or match device
                    </div>
                  </div>
                  <div className="inline-flex self-start p-1 rounded-xl glass-surface border border-stone-300/80 dark:border-white/10">
                    {(['light', 'dark', 'system'] as ThemePreference[]).map((pref) => (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => void onUpdateSettings({ themePreference: pref })}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                          userAccount.themePreference === pref
                            ? 'gloss-button text-white'
                            : 'text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
                        }`}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-stone-300/70 dark:border-white/10 flex items-center justify-between gap-4">
                  <div className="text-xs text-[#575D69] dark:text-[#9CA3AF] truncate">
                    Signed in with your profile ({userAccount.email || userEmail || 'Active'})
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-xs font-semibold border border-rose-300/80 dark:border-rose-500/35 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#8C6D32] dark:text-[#D4B679]">
                    Current Membership
                  </div>
                  <div className="text-lg font-semibold text-[#121417] dark:text-[#F3F2EE]">
                    {activePlan.name} · {userAccount.billingCycle === 'annual' ? 'Annual' : 'Monthly'}
                  </div>
                  <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                    {activePlan.dimensionNumber}. {activePlan.dimensionTitle} · {activePlan.creditAllowance.dailyStandardChats} chats · {activePlan.creditAllowance.voiceMinutesDaily} voice
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('plans')}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-semibold bg-[#B5924C]/12 text-[#7A5D28] dark:bg-[#D4B679]/14 dark:text-[#D4B679] border border-[#B5924C]/35 dark:border-[#D4B679]/30 hover:bg-[#B5924C]/20 cursor-pointer whitespace-nowrap self-start sm:self-center"
                >
                  Change Plan
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface space-y-1">
                  <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                    Total Account Requests
                  </div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-[#121417] dark:text-[#F3F2EE]">
                    {userAccount.totalRequests.toLocaleString()}
                  </div>
                </div>
                <div className="p-5 rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface space-y-1">
                  <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                    Total Tokens Processed
                  </div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-[#121417] dark:text-[#F3F2EE]">
                    {userAccount.totalTokens.toLocaleString()}
                  </div>
                </div>
              </div>

              {usage && (
                <div className="p-5 rounded-2xl border border-stone-300/80 dark:border-white/12 glass-surface space-y-3">
                  <div className="text-xs font-semibold text-[#121417] dark:text-[#F3F2EE]">
                    Rate Limits ({usage.dayKey} UTC)
                  </div>
                  <div className="space-y-2 text-xs text-[#575D69] dark:text-[#9CA3AF]">
                    <div className="flex items-center justify-between">
                      <span>Requests in last minute</span>
                      <span className="font-mono tabular-nums text-[#121417] dark:text-[#F3F2EE]">
                        {usage.minuteUsed} / {usage.minuteLimit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Daily requests</span>
                      <span className="font-mono tabular-nums text-[#121417] dark:text-[#F3F2EE]">
                        {usage.dailyRequests} / {usage.dailyLimit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Session tokens today</span>
                      <span className="font-mono tabular-nums text-[#121417] dark:text-[#F3F2EE]">
                        {usage.dailyTokens.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {isOwnerEmail && ownerDirectory && (
                <div className="p-5 rounded-2xl border border-[#B5924C]/40 dark:border-[#D4B679]/35 glass-surface space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wider text-[#8C6D32] dark:text-[#D4B679]">
                        Owner Profile Directory
                      </div>
                      <div className="text-sm font-semibold text-[#121417] dark:text-[#F3F2EE]">
                        All Harnex9 AI Member Sign-Ins ({ownerDirectory.profiles.length})
                      </div>
                      <div className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                        Target inbox: {ownerDirectory.ownerEmail} ·{' '}
                        {ownerDirectory.mailConfigured
                          ? 'Automatic email forwarding active'
                          : 'Add SMTP or Resend credentials in Settings → Secrets for automatic inbox delivery'}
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
                    <p className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
                      No profile logins recorded yet.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {ownerDirectory.profiles.map((prof) => (
                        <div
                          key={prof.uid}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/75 dark:bg-white/[0.04] border border-stone-300/75 dark:border-white/10 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#121417] dark:text-[#F3F2EE] truncate">
                              {prof.displayName}
                              {prof.profileBio ? (
                                <span className="font-normal text-[#575D69] dark:text-[#9CA3AF]">
                                  {' '}
                                  · {prof.profileBio}
                                </span>
                              ) : null}
                            </div>
                            <div className="text-[#575D69] dark:text-[#9CA3AF] truncate">
                              {prof.email}
                            </div>
                          </div>
                          <div className="text-[11px] text-[#575D69] dark:text-[#9CA3AF] shrink-0">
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
        </div>
      </div>
    </div>
  );
}
