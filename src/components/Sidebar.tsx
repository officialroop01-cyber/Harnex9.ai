import React, { useMemo, useState } from 'react';
import {
  AudioLines,
  Bookmark,
  Check,
  Compass,
  FolderKanban,
  HelpCircle,
  MessageSquare,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ConversationRecord,
  FamilyCharacterId,
  TalkStyle,
  UserAccountRecord,
  WorkspaceRecord,
} from '../types/novyx';
import { getFamilyCharacterMeta } from '../lib/voices';
import { getPlanMeta } from '../lib/plans';
import type { SettingsTab } from './SettingsModal';
import { NovyxMark } from './NovyxLogo';

interface SidebarProps {
  isOpen: boolean;
  onCloseMobile: () => void;
  onCollapseDesktop: () => void;
  conversations: ConversationRecord[];
  activeConversationId: string | null;
  savedConversationIds?: string[];
  onToggleSaveConversation?: (id: string) => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onExplore?: () => void;
  onRenameConversation: (id: string, title: string) => Promise<void>;
  onDeleteConversation: (id: string) => Promise<void>;
  workspaces: WorkspaceRecord[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onOpenWorkspaceModal: () => void;
  onOpenSettings: (tab?: SettingsTab) => void;
  onOpenLiveTalk: () => void;
  talkStyle: TalkStyle;
  onChangeTalkStyle: (style: TalkStyle) => void;
  familyCharacter: FamilyCharacterId;
  userAccount: UserAccountRecord | null;
  userEmail: string;
}

function groupConversationsByRecency(items: ConversationRecord[]) {
  const now = Date.now();
  const oneDay = 86_400_000;
  const sevenDays = 7 * oneDay;

  const today: ConversationRecord[] = [];
  const week: ConversationRecord[] = [];
  const older: ConversationRecord[] = [];

  for (const item of items) {
    const age = now - item.updatedAtMs;
    if (age < oneDay) today.push(item);
    else if (age < sevenDays) week.push(item);
    else older.push(item);
  }

  return [
    { label: 'Today', items: today },
    { label: 'Previous 7 Days', items: week },
    { label: 'Older', items: older },
  ].filter((g) => g.items.length > 0);
}

export function Sidebar({
  isOpen,
  onCloseMobile,
  onCollapseDesktop,
  conversations,
  activeConversationId,
  savedConversationIds = [],
  onToggleSaveConversation,
  onSelectConversation,
  onNewChat,
  onExplore,
  onRenameConversation,
  onDeleteConversation,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenWorkspaceModal,
  onOpenSettings,
  onOpenLiveTalk,
  familyCharacter,
  userAccount,
  userEmail,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const activeChar = getFamilyCharacterMeta(familyCharacter);
  const activePlan = getPlanMeta(userAccount?.planTier || 'free');
  const savedSet = useMemo(() => new Set(savedConversationIds), [savedConversationIds]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((c) => {
      if (savedOnly && !savedSet.has(c.id)) return false;
      const workspaceMatch =
        activeWorkspaceId === 'all' || (c.workspaceId || 'general') === activeWorkspaceId;
      if (!workspaceMatch) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [conversations, searchQuery, activeWorkspaceId, savedOnly, savedSet]);

  const groups = useMemo(
    () => groupConversationsByRecency(filteredConversations),
    [filteredConversations]
  );

  const commitRename = async (id: string) => {
    const trimmed = editingTitle.trim();
    setEditingId(null);
    if (trimmed) {
      await onRenameConversation(id, trimmed);
    }
  };

  const sidebarContent = (
    <aside className="flex flex-col h-full w-[85vw] max-w-[300px] lg:w-[276px] bg-white/95 dark:bg-[#000000] border-r border-slate-200 dark:border-white/[0.08] select-none pb-[env(safe-area-inset-bottom)]">
      {/* Top Brand & Collapse Row */}
      <div className="flex items-center justify-between px-4 h-14 border-b border-slate-200/70 dark:border-white/[0.06] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <NovyxMark className="w-6 h-6 shrink-0" />
          <span className="font-display text-[15px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F4F7FB] whitespace-nowrap">
            HARNEX 9 AI
          </span>
        </div>

        <button
          type="button"
          onClick={onCollapseDesktop}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl text-slate-500 dark:text-slate-400 hover:text-cyan-500 dark:hover:text-cyan-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <div className="px-3 pt-3 pb-2.5 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setSavedOnly(false);
            onNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-2xl gloss-button text-white text-sm font-semibold transition-all cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>

        {/* Core Sidebar Links: Explore, Saved Chats, AI Tools, Projects, Settings, Help & Support */}
        <nav aria-label="Sidebar navigation" className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => {
              setSavedOnly(false);
              if (onExplore) onExplore();
              else onNewChat();
              onCloseMobile();
            }}
            className={`flex items-center gap-2 min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
              !activeConversationId && !savedOnly
                ? 'bg-cyan-500/10 border-cyan-500/40 text-blue-700 dark:text-cyan-300'
                : 'bg-slate-50 dark:bg-[#08090D] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-cyan-400/35'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
            <span>Explore</span>
          </button>

          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`flex items-center justify-between gap-1.5 min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-all cursor-pointer whitespace-nowrap ${
              savedOnly
                ? 'bg-purple-500/15 border-purple-400/50 text-purple-700 dark:text-purple-300 neon-active-card'
                : 'bg-slate-50 dark:bg-[#08090D] border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-purple-400/35'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 truncate">
              <Bookmark className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
              <span className="truncate">Saved</span>
            </span>
            {savedConversationIds.length > 0 && (
              <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {savedConversationIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings('general');
              onCloseMobile();
            }}
            className="flex items-center gap-2 min-h-[38px] px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#08090D] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-cyan-400/35 transition-all cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>AI Tools</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenWorkspaceModal();
              onCloseMobile();
            }}
            className="flex items-center gap-2 min-h-[38px] px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#08090D] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-cyan-400/35 transition-all cursor-pointer whitespace-nowrap"
          >
            <FolderKanban className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span>Projects</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings('appearance');
              onCloseMobile();
            }}
            className="flex items-center gap-2 min-h-[38px] px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#08090D] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-cyan-400/35 transition-all cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings('about');
              onCloseMobile();
            }}
            className="flex items-center gap-2 min-h-[38px] px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#08090D] border border-slate-200 dark:border-white/[0.08] text-slate-700 dark:text-slate-300 hover:border-cyan-400/35 transition-all cursor-pointer whitespace-nowrap"
          >
            <HelpCircle className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
            <span>Help</span>
          </button>
        </nav>

        {/* Project Filter */}
        <select
          value={activeWorkspaceId}
          onChange={(e) => onSelectWorkspace(e.target.value)}
          aria-label="Filter chats by project"
          className="w-full min-h-[36px] px-3 rounded-xl text-xs font-medium bg-slate-50 dark:bg-[#08090D] border border-slate-200 dark:border-white/[0.08] text-[#0F172A] dark:text-[#F4F7FB] focus:outline-none focus:border-cyan-400/60 cursor-pointer"
        >
          <option value="all">All Projects</option>
          <option value="general">General</option>
          {workspaces.map((ws) => (
            <option key={ws.id} value={ws.id}>
              {ws.name}
            </option>
          ))}
        </select>

        {/* Search Chat History */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chat history..."
            aria-label="Search chat history"
            className="w-full min-h-[38px] pl-9 pr-8 rounded-xl text-xs bg-slate-50 dark:bg-[#08090D] border border-slate-200 dark:border-white/[0.08] text-[#0F172A] dark:text-[#F4F7FB] placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Chat History List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-4">
        {groups.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <MessageSquare className="w-5 h-5 mx-auto mb-2 text-slate-400 dark:text-slate-600" />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {savedOnly
                ? 'No saved chats yet. Tap the bookmark icon on any chat.'
                : searchQuery
                  ? 'No matching conversations'
                  : 'Your chat history appears here'}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.label}
              </div>
              {group.items.map((conv) => {
                const isActive = conv.id === activeConversationId;
                const isEditing = editingId === conv.id;
                const isSaved = savedSet.has(conv.id);

                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center gap-1 rounded-xl px-2.5 min-h-[42px] sm:min-h-[38px] transition-all ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-500/15 via-cyan-500/10 to-purple-500/15 text-[#0F172A] dark:text-white border border-cyan-400/35 neon-active-card'
                        : 'text-[#0F172A] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.05] border border-transparent'
                    }`}
                  >
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void commitRename(conv.id);
                        }}
                        className="flex items-center gap-1 flex-1 min-w-0"
                      >
                        <input
                          autoFocus
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={() => void commitRename(conv.id)}
                          className="flex-1 min-w-0 text-xs bg-transparent border-b border-cyan-400 focus:outline-none py-0.5"
                        />
                        <button
                          type="submit"
                          aria-label="Save title"
                          className="text-cyan-400 p-1.5 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectConversation(conv.id);
                            onCloseMobile();
                          }}
                          className="flex-1 min-w-0 text-left py-1.5 cursor-pointer"
                        >
                          <div className="text-[13px] font-medium truncate leading-snug">
                            {conv.title}
                          </div>
                        </button>
                        <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                          {onToggleSaveConversation && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleSaveConversation(conv.id);
                              }}
                              title={isSaved ? 'Remove from Saved Chats' : 'Save chat'}
                              aria-label={isSaved ? 'Remove from Saved Chats' : 'Save chat'}
                              className={`p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer ${
                                isSaved ? 'text-purple-500 dark:text-purple-400 opacity-100' : ''
                              }`}
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`}
                              />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingId(conv.id);
                              setEditingTitle(conv.title);
                            }}
                            title="Rename conversation"
                            aria-label="Rename conversation"
                            className="p-1.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void onDeleteConversation(conv.id);
                            }}
                            title="Delete conversation"
                            aria-label="Delete conversation"
                            className="p-1.5 rounded-lg hover:text-rose-600 dark:hover:text-rose-400 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Footer Live Voice + Your Profile Dock */}
      <div className="p-3 border-t border-slate-200/80 dark:border-white/[0.08] space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenLiveTalk();
            onCloseMobile();
          }}
          className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-[#0A0C12] border border-cyan-500/30 hover:border-cyan-400/60 text-xs font-semibold text-[#0F172A] dark:text-cyan-300 transition-all cursor-pointer whitespace-nowrap"
        >
          <AudioLines className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
          <span>Talk Live · {activeChar ? activeChar.label : 'HARNEX 9 AI'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettings('personalization');
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[48px] rounded-xl bg-slate-50 dark:bg-[#08090D] border border-slate-200 dark:border-white/[0.08] hover:border-cyan-400/45 transition-colors text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full gloss-button text-white flex items-center justify-center text-xs font-semibold shrink-0">
            {(userAccount?.displayName || userEmail || 'H').slice(0, 1).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F7FB] truncate">
              {userAccount?.displayName || 'Your Profile'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {activePlan.name} · {userEmail || 'Settings'}
            </div>
          </div>
          <Settings className="w-4 h-4 text-slate-400 dark:text-cyan-400 shrink-0" />
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Smooth Collapsible Desktop Sidebar */}
      <div
        className={`hidden lg:block shrink-0 transition-[width,opacity] duration-300 ease-out overflow-hidden ${
          isOpen ? 'w-[276px] opacity-100' : 'w-0 opacity-0'
        }`}
      >
        <div className="w-[276px] h-full">{sidebarContent}</div>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
