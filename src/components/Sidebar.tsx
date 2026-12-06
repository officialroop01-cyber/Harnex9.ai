import React, { useMemo, useState } from 'react';
import {
  AudioLines,
  Check,
  FolderKanban,
  MessageSquare,
  PanelLeftClose,
  Pencil,
  Plus,
  Search,
  Settings,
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
import { TALK_SECTIONS } from '../lib/talkSections';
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
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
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
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onOpenWorkspaceModal,
  onOpenSettings,
  onOpenLiveTalk,
  talkStyle,
  onChangeTalkStyle,
  familyCharacter,
  userAccount,
  userEmail,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const activeChar = getFamilyCharacterMeta(familyCharacter);
  const activePlan = getPlanMeta(userAccount?.planTier || 'free');

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((c) => {
      const workspaceMatch =
        activeWorkspaceId === 'all' || (c.workspaceId || 'general') === activeWorkspaceId;
      if (!workspaceMatch) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [conversations, searchQuery, activeWorkspaceId]);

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
    <aside className="flex flex-col h-full w-[85vw] max-w-[300px] lg:w-[280px] glass-panel border-r border-stone-300/75 dark:border-white/10 select-none pb-[env(safe-area-inset-bottom)]">
      {/* Top Brand & Collapse Row */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <NovyxMark className="w-6 h-6 shrink-0" />
          <span className="text-[16px] font-semibold tracking-tight text-[#121417] dark:text-[#F3F2EE] whitespace-nowrap">
            Harnex9 AI
          </span>
        </div>

        <button
          type="button"
          onClick={onCollapseDesktop}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#575D69] dark:text-[#9CA3AF] hover:bg-stone-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[#575D69] dark:text-[#9CA3AF] hover:bg-stone-900/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Actions: New Chat, Active Companion, 3 Talk Sections, Search, Folders */}
      <div className="px-3 pb-3 space-y-2.5 shrink-0">
        {/* Your Profile Area */}
        <button
          type="button"
          onClick={() => {
            onOpenSettings('account');
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl glass-surface border border-stone-300/80 dark:border-white/12 hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 transition-colors text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full gloss-button text-white flex items-center justify-center text-xs font-semibold shrink-0">
            {(userAccount?.displayName || userEmail || 'H').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6D32] dark:text-[#D4B679]">
              Your Profile
            </div>
            <div className="text-xs font-semibold text-[#121417] dark:text-[#F3F2EE] truncate">
              {userAccount?.displayName || 'Complete Profile'}
            </div>
            <div className="text-[11px] text-[#575D69] dark:text-[#9CA3AF] truncate">
              {userAccount?.profileBio || userEmail || 'Profile Active'}
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#8C6D32] dark:text-[#D4B679] shrink-0">
            Edit
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 min-h-[44px] px-4 rounded-xl glass-surface hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679]" />
          <span>New Chat</span>
        </button>

        {/* Active Companion + 1-Tap Talk Live Card */}
        <div className="rounded-xl glass-surface border border-stone-300/80 dark:border-white/12 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-stone-900/5 dark:bg-white/10 border border-stone-300/70 dark:border-white/12 flex items-center justify-center text-base shrink-0">
                {activeChar ? activeChar.emoji : '🤖'}
              </span>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8C6D32] dark:text-[#D4B679]">
                  Talking With
                </div>
                <div className="text-xs font-semibold text-[#121417] dark:text-[#F3F2EE] truncate">
                  {activeChar ? activeChar.label : 'Harnex9 AI'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onOpenSettings('talk');
                onCloseMobile();
              }}
              className="min-h-[32px] px-2.5 rounded-lg text-[11px] font-semibold bg-stone-900/5 dark:bg-white/10 text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Switch
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenLiveTalk();
              onCloseMobile();
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 rounded-lg gloss-button text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap"
          >
            <AudioLines className="w-3.5 h-3.5" />
            <span>Talk Live Now</span>
          </button>
        </div>

        {/* Quick 3 Talk Sections Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl glass-surface border border-stone-300/80 dark:border-white/12">
          {TALK_SECTIONS.map((sec) => {
            const active = talkStyle === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onChangeTalkStyle(sec.id)}
                title={`${sec.number}. ${sec.label} — ${sec.tagline}`}
                className={`min-h-[34px] px-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'bg-[#B5924C]/14 text-[#7A5D28] dark:bg-[#D4B679]/16 dark:text-[#D4B679] border border-[#B5924C]/40 dark:border-[#D4B679]/35'
                    : 'text-[#575D69] dark:text-[#9CA3AF] hover:text-[#121417] dark:hover:text-[#F3F2EE]'
                }`}
              >
                {sec.emoji} {sec.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Search Chats */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#575D69] dark:text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search conversations"
            className="w-full min-h-[40px] sm:min-h-[38px] pl-9 pr-8 rounded-xl text-[13px] glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] placeholder:text-[#787F8C] dark:placeholder:text-[#717886] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#575D69] hover:text-[#121417] dark:hover:text-[#F3F2EE] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Workspace Folder Filter + Manage */}
        <div className="flex items-center gap-1.5">
          <select
            value={activeWorkspaceId}
            onChange={(e) => onSelectWorkspace(e.target.value)}
            aria-label="Filter by workspace folder"
            className="flex-1 min-w-0 min-h-[36px] px-2.5 rounded-xl text-xs font-semibold glass-surface border border-stone-300/80 dark:border-white/12 text-[#121417] dark:text-[#F3F2EE] focus:outline-none focus:border-[#8C6D32] dark:focus:border-[#D4B679] cursor-pointer"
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
            onClick={() => {
              onOpenWorkspaceModal();
              onCloseMobile();
            }}
            title="Manage family & project folders"
            aria-label="Manage folders"
            className="inline-flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl text-xs font-semibold glass-surface border border-stone-300/80 dark:border-white/12 text-[#575D69] dark:text-[#9CA3AF] hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 hover:text-[#121417] dark:hover:text-[#F3F2EE] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FolderKanban className="w-3.5 h-3.5 text-[#8C6D32] dark:text-[#D4B679]" />
            <span>Folders</span>
          </button>
        </div>
      </div>

      {/* Conversation History List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-4">
        {groups.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <MessageSquare className="w-5 h-5 mx-auto mb-2 text-[#575D69] dark:text-[#9CA3AF]" />
            <p className="text-xs text-[#575D69] dark:text-[#9CA3AF]">
              {searchQuery ? 'No matching conversations' : 'Start a new chat above'}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold text-[#575D69] dark:text-[#9CA3AF]">
                {group.label}
              </div>
              {group.items.map((conv) => {
                const isActive = conv.id === activeConversationId;
                const isEditing = editingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center gap-1.5 rounded-xl px-3 min-h-[42px] sm:min-h-[38px] transition-all ${
                      isActive
                        ? 'bg-[#B5924C]/12 text-[#121417] dark:bg-[#D4B679]/14 dark:text-[#F3F2EE] border border-[#B5924C]/40 dark:border-[#D4B679]/35 neon-active-card'
                        : 'text-[#121417] dark:text-[#F3F2EE] hover:bg-stone-900/5 dark:hover:bg-white/8 border border-transparent'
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
                          className="flex-1 min-w-0 text-xs bg-transparent border-b border-[#8C6D32] dark:border-[#D4B679] focus:outline-none py-0.5"
                        />
                        <button
                          type="submit"
                          aria-label="Save title"
                          className="text-[#8C6D32] dark:text-[#D4B679] p-1.5 cursor-pointer"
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

      {/* Footer Unified Settings & Account Entry */}
      <div className="p-3 border-t border-stone-300/70 dark:border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenSettings('account');
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[50px] rounded-xl glass-surface border border-stone-300/80 dark:border-white/12 hover:border-[#8C6D32]/50 dark:hover:border-[#D4B679]/45 transition-colors text-left cursor-pointer"
        >
          {userAccount?.photoURL ? (
            <img
              src={userAccount.photoURL}
              alt={userAccount.displayName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-stone-300/75 dark:border-white/20"
            />
          ) : (
            <div className="w-8 h-8 rounded-full gloss-button text-white flex items-center justify-center text-xs font-semibold shrink-0">
              {(userAccount?.displayName || userEmail || 'H').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-[#121417] dark:text-[#F3F2EE] truncate">
              {userAccount?.displayName || 'Profile & Settings'}
            </div>
            <div className="text-[11px] text-[#575D69] dark:text-[#9CA3AF] truncate">
              {activeChar ? `${activeChar.emoji} ${activeChar.label}` : 'Harnex9 AI'} · {activePlan.name}
            </div>
          </div>
          <Settings className="w-4 h-4 text-[#8C6D32] dark:text-[#D4B679] shrink-0" />
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className={`hidden lg:block shrink-0 ${isOpen ? 'w-[280px]' : 'w-0 overflow-hidden'}`}>
        {isOpen && sidebarContent}
      </div>

      {/* Mobile slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[3px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
