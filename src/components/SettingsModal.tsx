import React, { useEffect, useState } from 'react';
import {
  Crown,
  Download,
  FolderKanban,
  Globe,
  LogOut,
  Plus,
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
  PlanTier,
  TalkStyle,
  ThemePreference,
  UsageStats,
  UserAccountRecord,
  WorkspaceRecord,
} from '../types/novyx';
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
  onUpdateSettings: (
    updates: Partial<
      Pick<
        UserAccountRecord,
        | 'displayName'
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
  { id: 'talk', label: 'Talk & Family', icon: Sparkles },
  { id: 'tools', label: 'Chat Tools & Memory', icon: SlidersHorizontal },
  { id: 'plans', label: 'Plans & Model', icon: Crown },
  { id: 'account', label: 'Account & Usage', icon: UserCheck },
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
  onUpdateSettings,
  onCreateMemory,
  onToggleMemory,
  onDeleteMemory,
  onSignOut,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [displayName, setDisplayName] = useState(userAccount?.displayName || '');
  const [newMemory, setNewMemory] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryCategory>('preference');
  const [usage, setUsage] = useState<UsageStats | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    setDisplayName(userAccount?.displayName || '');
  }, [userAccount?.displayName]);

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
      } catch {
        // ignore transient fetch errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen, tab, idTokenGetter]);

  if (!isOpen || !userAccount) return null;

  const activePlan = getPlanMeta(userAccount.planTier || 'free');

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemory.trim()) return;
    await onCreateMemory(newMemory.trim(), newCategory);
    setNewMemory('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-[2px]">
      <div className="w-full sm:max-w-4xl rounded-t-3xl sm:rounded-3xl border border-[#E2E8F0] dark:border-[#253238] bg-[#F8FAFC] dark:bg-[#0B1114] overflow-hidden max-h-[92dvh] flex flex-col pb-[env(safe-area-inset-bottom)]">
        {/* Header + Unified Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 sm:px-6 py-3.5 border-b border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] shrink-0">
          <div className="flex items-center gap-3 sm:gap-5 flex-wrap min-w-0">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
              Settings
            </h2>
            <nav
              aria-label="Settings sections"
              className="flex items-center gap-1 p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] overflow-x-auto max-w-full"
            >
              {TAB_LABELS.map((item) => {
                const Icon = item.icon;
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                        : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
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
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2429] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {tab === 'talk' && (
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-5">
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
              {/* Chat Tools Card */}
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      Thinking Speed &amp; Depth
                    </div>
                    <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                      Fast everyday replies, smart Auto-routing, or Deep reasoning
                    </div>
                  </div>
                  <div className="inline-flex self-start p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238]">
                    {(['fast', 'auto', 'reasoning'] as ChatMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          onChangeMode(m);
                          void onUpdateSettings({ defaultMode: m });
                        }}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                          mode === m
                            ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                            : 'text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                        }`}
                      >
                        {m === 'reasoning' ? 'Deep' : m}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253238] flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <Globe className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        Live Web Search Grounding
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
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
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      webSearch
                        ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                        : 'bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] text-[#475569] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {webSearch ? 'Enabled' : 'Off'}
                  </button>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253238] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <FolderKanban className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        Family &amp; Project Folders
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                        Filter chats or add custom instructions for a workspace
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={activeWorkspaceId}
                      onChange={(e) => onSelectWorkspace(e.target.value)}
                      aria-label="Active workspace folder"
                      className="min-h-[40px] px-3 rounded-xl text-xs font-semibold bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF] cursor-pointer"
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
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold bg-[#E6F7F5] text-[#0F514C] dark:bg-[#133A38] dark:text-[#CCFBF1] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Manage Folders
                    </button>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253238] flex items-center justify-between gap-4">
                  <div className="flex items-start gap-2.5">
                    <Download className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] mt-0.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        Export Current Chat
                      </div>
                      <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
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
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl text-xs font-semibold bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>
                </div>
              </div>

              {/* Saved Memories Card */}
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-5 space-y-5">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#253238]">
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      Personal &amp; Family Memory
                    </div>
                    <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                      Let NOVYX AI remember helpful details you choose to save
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void onUpdateSettings({ memoryEnabled: !userAccount.memoryEnabled })
                    }
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                      userAccount.memoryEnabled
                        ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                        : 'bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] text-[#475569] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {userAccount.memoryEnabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                <form
                  onSubmit={handleAddMemory}
                  className="space-y-3 pb-4 border-b border-[#E2E8F0] dark:border-[#253238]"
                >
                  <div className="text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    Saved Family &amp; Personal Memories ({memories.length})
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-semibold bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9]"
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
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl text-sm bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                    />
                    <button
                      type="submit"
                      disabled={!newMemory.trim()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 rounded-xl text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#2DD4BF] dark:text-[#042F2E] disabled:opacity-50 text-white cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </form>

                {memories.length === 0 ? (
                  <p className="text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1] py-2">
                    No saved memories yet. Add helpful family preferences above or save details during conversation.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {memories.map((mem) => (
                      <div
                        key={mem.id}
                        className="flex items-start justify-between gap-3 p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#253238] bg-[#F8FAFC] dark:bg-[#0B1114]"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm text-[#0F172A] dark:text-[#F1F5F9] break-words">
                            {mem.content}
                          </div>
                          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] capitalize">
                            {mem.category} · {mem.enabled ? 'Active' : 'Paused'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void onToggleMemory(mem.id, !mem.enabled)}
                            className="min-h-[36px] px-3 rounded-lg text-xs font-semibold border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2429] cursor-pointer"
                          >
                            {mem.enabled ? 'Pause' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteMemory(mem.id)}
                            aria-label="Delete memory"
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#64748B] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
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
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-5 space-y-5">
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-[#475569] dark:text-[#CBD5E1]">
                    Your Display Name
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="flex-1 min-h-[44px] px-3.5 rounded-xl text-sm bg-[#F8FAFC] dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateSettings({
                          displayName: displayName.trim() || userAccount.displayName,
                        })
                      }
                      className="px-5 min-h-[44px] rounded-xl text-xs font-semibold bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#2DD4BF] dark:text-[#042F2E] text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Save
                    </button>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Signed in as {userEmail}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253238] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      Appearance Theme
                    </div>
                    <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                      Serene Pearl light mode, Obsidian Jade night mode, or match device
                    </div>
                  </div>
                  <div className="inline-flex self-start p-1 rounded-xl bg-[#F1F5F9] dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238]">
                    {(['light', 'dark', 'system'] as ThemePreference[]).map((pref) => (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => void onUpdateSettings({ themePreference: pref })}
                        className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                          userAccount.themePreference === pref
                            ? 'bg-[#0F766E] text-white dark:bg-[#2DD4BF] dark:text-[#042F2E]'
                            : 'text-[#475569] dark:text-[#CBD5E1]'
                        }`}
                      >
                        {pref}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#253238] flex items-center justify-between gap-4">
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Signed in securely with Google
                  </div>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl text-xs font-semibold border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
                    Current Membership
                  </div>
                  <div className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {activePlan.name} · {userAccount.billingCycle === 'annual' ? 'Annual' : 'Monthly'}
                  </div>
                  <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    {activePlan.dimensionNumber}. {activePlan.dimensionTitle} · {activePlan.creditAllowance.dailyStandardChats} chats · {activePlan.creditAllowance.voiceMinutesDaily} voice
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('plans')}
                  className="min-h-[40px] px-4 rounded-xl text-xs font-semibold bg-[#E6F7F5] text-[#0F514C] dark:bg-[#133A38] dark:text-[#CCFBF1] hover:opacity-90 cursor-pointer whitespace-nowrap self-start sm:self-center"
                >
                  Change Plan
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] space-y-1">
                  <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    Total Account Requests
                  </div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                    {userAccount.totalRequests.toLocaleString()}
                  </div>
                </div>
                <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] space-y-1">
                  <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    Total Tokens Processed
                  </div>
                  <div className="text-2xl font-semibold font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                    {userAccount.totalTokens.toLocaleString()}
                  </div>
                </div>
              </div>

              {usage && (
                <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#253238] bg-white dark:bg-[#131B1F] space-y-3">
                  <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Rate Limits ({usage.dayKey} UTC)
                  </div>
                  <div className="space-y-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                    <div className="flex items-center justify-between">
                      <span>Requests in last minute</span>
                      <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                        {usage.minuteUsed} / {usage.minuteLimit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Daily requests</span>
                      <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                        {usage.dailyRequests} / {usage.dailyLimit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Session tokens today</span>
                      <span className="font-mono tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                        {usage.dailyTokens.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
