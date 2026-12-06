import React, { useMemo, useState } from 'react';
import {
  Check,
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
  UserAccountRecord,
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
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onRenameConversation: (id: string, title: string) => Promise<void>;
  onDeleteConversation: (id: string) => Promise<void>;
  activeWorkspaceId: string;
  onOpenSettings: (tab?: SettingsTab) => void;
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
  activeWorkspaceId,
  onOpenSettings,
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
    <aside className="flex flex-col h-full w-[85vw] max-w-[296px] lg:w-[276px] bg-[#F1F5F9] dark:bg-[#131B1F] border-r border-[#E2E8F0] dark:border-[#253238] select-none pb-[env(safe-area-inset-bottom)]">
      {/* Top Brand & Collapse Row */}
      <div className="flex items-center justify-between px-4 h-14 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <NovyxMark className="w-6 h-6 shrink-0" />
          <span className="text-[16px] font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
            NOVYX AI
          </span>
        </div>

        <button
          type="button"
          onClick={onCollapseDesktop}
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
          className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1A2429] transition-colors cursor-pointer"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-[#475569] dark:text-[#CBD5E1] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1A2429] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Serene Actions: New Chat & Search */}
      <div className="px-3 pb-3 space-y-2.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 min-h-[44px] px-4 rounded-xl bg-white hover:bg-[#F8FAFC] dark:bg-[#1A2429] dark:hover:bg-[#222E34] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <span>New Chat</span>
        </button>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-[#94A3B8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search conversations"
            className="w-full min-h-[40px] sm:min-h-[38px] pl-9 pr-8 rounded-xl text-[13px] bg-white dark:bg-[#0B1114] border border-[#E2E8F0] dark:border-[#253238] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#64748B] dark:placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F766E] dark:focus:border-[#2DD4BF]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Conversation History List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-4">
        {groups.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <MessageSquare className="w-5 h-5 mx-auto mb-2 text-[#64748B] dark:text-[#94A3B8]" />
            <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              {searchQuery ? 'No matching conversations' : 'Start a new chat above'}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 py-1 text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                {group.label}
              </div>
              {group.items.map((conv) => {
                const isActive = conv.id === activeConversationId;
                const isEditing = editingId === conv.id;

                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center gap-1.5 rounded-xl px-3 min-h-[42px] sm:min-h-[38px] transition-colors ${
                      isActive
                        ? 'bg-[#E6F7F5] text-[#0F514C] dark:bg-[#133A38] dark:text-[#CCFBF1]'
                        : 'text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#E2E8F0]/60 dark:hover:bg-[#1A2429]'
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
                          className="flex-1 min-w-0 text-xs bg-transparent border-b border-[#0F766E] dark:border-[#2DD4BF] focus:outline-none py-0.5"
                        />
                        <button
                          type="submit"
                          aria-label="Save title"
                          className="text-[#0F766E] dark:text-[#2DD4BF] p-1.5 cursor-pointer"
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
      <div className="p-3 border-t border-[#E2E8F0] dark:border-[#253238] shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenSettings('talk');
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[50px] rounded-xl bg-white dark:bg-[#1A2429] border border-[#E2E8F0] dark:border-[#253238] hover:border-[#0F766E] dark:hover:border-[#2DD4BF] transition-colors text-left cursor-pointer"
        >
          {userAccount?.photoURL ? (
            <img
              src={userAccount.photoURL}
              alt={userAccount.displayName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover shrink-0 border border-[#E2E8F0] dark:border-[#253238]"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-[#0F766E] dark:bg-[#2DD4BF] text-white dark:text-[#042F2E] flex items-center justify-center text-xs font-semibold shrink-0">
              {(userAccount?.displayName || userEmail || 'N').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
              {userAccount?.displayName || 'All Settings & Plans'}
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
              {activeChar ? `${activeChar.emoji} ${activeChar.label}` : 'NOVYX AI'} · {activePlan.name}
            </div>
          </div>
          <Settings className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF] shrink-0" />
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className={`hidden lg:block shrink-0 ${isOpen ? 'w-[276px]' : 'w-0 overflow-hidden'}`}>
        {isOpen && sidebarContent}
      </div>

      {/* Mobile slide-over drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
