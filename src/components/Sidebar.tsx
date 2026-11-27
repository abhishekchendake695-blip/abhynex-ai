import { useState, useRef, useEffect, useMemo } from 'react';
import { useChatStore } from '@/lib/chat-store';
import { useSettingsStore } from '@/lib/settings-store';
import { cn } from '@/lib/utils';
import {
  Plus,
  Search,
  MessageSquare,
  Edit2,
  Trash2,
  Check,
  X,
  Settings,
  User,
  Sparkles,
  Moon,
  Sun,
  PanelLeftClose,
  MoreVertical,
} from 'lucide-react';
import type { Chat } from '@/lib/types';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
}

interface ChatGroup {
  label: string;
  chats: Chat[];
}

/**
 * Helper to group chats by date categories: Today, Yesterday, Previous 7 Days, Previous 30 Days, Older
 */
function groupChatsByDate(chats: Chat[]): ChatGroup[] {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const startOfSevenDays = startOfToday - 6 * 86400000;
  const startOfThirtyDays = startOfToday - 29 * 86400000;

  const groups: Record<string, Chat[]> = {
    Today: [],
    Yesterday: [],
    'Previous 7 Days': [],
    'Previous 30 Days': [],
    Older: [],
  };

  // Sort chats newest first
  const sorted = [...chats].sort((a, b) => b.updatedAt - a.updatedAt);

  for (const chat of sorted) {
    const timestamp = chat.updatedAt || chat.createdAt;
    if (timestamp >= startOfToday) {
      groups['Today'].push(chat);
    } else if (timestamp >= startOfYesterday) {
      groups['Yesterday'].push(chat);
    } else if (timestamp >= startOfSevenDays) {
      groups['Previous 7 Days'].push(chat);
    } else if (timestamp >= startOfThirtyDays) {
      groups['Previous 30 Days'].push(chat);
    } else {
      groups['Older'].push(chat);
    }
  }

  return Object.entries(groups)
    .filter(([_, items]) => items.length > 0)
    .map(([label, items]) => ({ label, chats: items }));
}

export function Sidebar({ isOpen, onClose, onOpenSettings }: SidebarProps) {
  const { chats, activeChatId, createChat, deleteChat, renameChat, setActiveChat } = useChatStore();
  const { theme, setTheme } = useSettingsStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    const q = searchQuery.toLowerCase();
    return chats.filter((c) => c.title.toLowerCase().includes(q));
  }, [chats, searchQuery]);

  const groupedChats = useMemo(() => groupChatsByDate(filteredChats), [filteredChats]);

  const handleNewChat = () => {
    createChat();
    if (window.innerWidth < 800) {
      onClose();
    }
  };

  const handleSelectChat = (id: string) => {
    setActiveChat(id);
    if (window.innerWidth < 800) {
      onClose();
    }
  };

  const handleStartRename = (chat: Chat, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(chat.id);
    setEditingTitle(chat.title);
    setMenuOpenId(null);
  };

  const handleSaveRename = (id: string, e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (editingTitle.trim()) {
      renameChat(id, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  const handleCancelRename = () => {
    setEditingId(null);
    setEditingTitle('');
  };

  const handleDeleteChat = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    deleteChat(id);
    setMenuOpenId(null);
  };

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-warm-charcoal/50 backdrop-blur-sm md:hidden transition-opacity duration-200"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r bg-warm-cream dark:bg-warm-dark border-paper-border dark:border-warm-muted/20 shadow-lg md:shadow-none transition-transform duration-200 ease-in-out md:static md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
        aria-label="Sidebar Navigation"
      >
        {/* Sidebar Header: App Mark & New Chat */}
        <div className="flex flex-col gap-3 p-4 pb-2 border-b border-paper-border/50 dark:border-warm-muted/10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-serif text-lg font-bold tracking-tight text-warm-charcoal dark:text-warm-light">
                  ABHYNEX<span className="text-terracotta"> Ai</span>
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wider text-warm-muted">
                  Intelligence Engine
                </span>
              </div>
            </div>

            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-warm-muted hover:bg-paper-warm dark:hover:bg-warm-muted/20 md:hidden"
              aria-label="Close sidebar"
            >
              <PanelLeftClose className="h-5 w-5" />
            </button>
          </div>

          <button
            onClick={handleNewChat}
            className="group flex w-full items-center justify-between rounded-xl bg-paper-card dark:bg-warm-muted/10 px-4 py-2.5 text-sm font-medium text-warm-charcoal dark:text-warm-light border border-paper-border dark:border-warm-muted/20 shadow-sm hover:border-terracotta/40 dark:hover:border-terracotta/40 hover:bg-paper-warm dark:hover:bg-warm-muted/20 transition-all duration-150"
          >
            <span className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-terracotta group-hover:scale-110 transition-transform" />
              New Conversation
            </span>
            <kbd className="hidden md:inline-block text-[10px] font-mono text-warm-muted bg-paper-warm dark:bg-warm-muted/30 px-1.5 py-0.5 rounded border border-paper-border dark:border-warm-muted/20">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-4 py-2">
          <div className="relative flex items-center">
            <Search className="absolute left-3 h-3.5 w-3.5 text-warm-muted pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full rounded-lg bg-paper-card dark:bg-warm-muted/10 border border-paper-border dark:border-warm-muted/20 pl-8 pr-7 py-1.5 text-xs text-warm-charcoal dark:text-warm-light placeholder:text-warm-muted focus:outline-none focus:ring-1 focus:ring-terracotta/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 text-warm-muted hover:text-warm-charcoal dark:hover:text-warm-light"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-4 scrollbar-thin">
          {groupedChats.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-center px-4">
              <MessageSquare className="h-8 w-8 text-warm-muted/40 mb-2 stroke-1" />
              <p className="text-xs text-warm-muted">
                {searchQuery ? 'No matching chats found' : 'No conversations yet'}
              </p>
            </div>
          ) : (
            groupedChats.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-warm-muted/70">
                  {group.label}
                </div>
                <div className="space-y-0.5">
                  {group.chats.map((chat) => {
                    const isActive = chat.id === activeChatId;
                    const isEditing = editingId === chat.id;

                    return (
                      <div
                        key={chat.id}
                        onClick={() => !isEditing && handleSelectChat(chat.id)}
                        className={cn(
                          'group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors cursor-pointer',
                          isActive
                            ? 'bg-terracotta/10 text-terracotta font-medium dark:bg-terracotta/20 dark:text-terracotta-light'
                            : 'text-warm-charcoal dark:text-warm-light/90 hover:bg-paper-warm dark:hover:bg-warm-muted/20'
                        )}
                      >
                        <MessageSquare
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            isActive ? 'text-terracotta' : 'text-warm-muted group-hover:text-warm-charcoal dark:group-hover:text-warm-light'
                          )}
                        />

                        {isEditing ? (
                          <form
                            onSubmit={(e) => handleSaveRename(chat.id, e)}
                            className="flex flex-1 items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') handleCancelRename();
                              }}
                              className="w-full rounded bg-paper-card dark:bg-warm-dark px-1.5 py-0.5 text-xs text-warm-charcoal dark:text-warm-light border border-terracotta focus:outline-none"
                            />
                            <button
                              type="submit"
                              className="p-1 text-terracotta hover:bg-terracotta/10 rounded"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelRename}
                              className="p-1 text-warm-muted hover:bg-paper-warm dark:hover:bg-warm-muted/20 rounded"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </form>
                        ) : (
                          <>
                            <span className="flex-1 truncate leading-tight">
                              {chat.title || 'Untitled Conversation'}
                            </span>

                            {/* Actions overlay on hover / active */}
                            <div
                              className={cn(
                                'flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity',
                                (menuOpenId === chat.id || isActive) && 'opacity-100'
                              )}
                            >
                              <button
                                onClick={(e) => handleStartRename(chat, e)}
                                title="Rename chat"
                                className="p-1 text-warm-muted hover:text-warm-charcoal dark:hover:text-warm-light rounded hover:bg-paper-card dark:hover:bg-warm-muted/30"
                              >
                                <Edit2 className="h-3 w-3" />
                              </button>
                              <button
                                onClick={(e) => handleDeleteChat(chat.id, e)}
                                title="Delete chat"
                                className="p-1 text-warm-muted hover:text-red-500 rounded hover:bg-paper-card dark:hover:bg-warm-muted/30"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer User Chip & Quick Action Controls */}
        <div className="p-3 border-t border-paper-border/50 dark:border-warm-muted/10 bg-paper-warm/40 dark:bg-warm-dark/40 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 px-1 py-1">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-terracotta/15 text-terracotta font-serif font-semibold text-xs border border-terracotta/20">
                G
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-warm-charcoal dark:text-warm-light">
                  Guest User
                </span>
                <span className="text-[10px] text-warm-muted leading-none">
                  Local Mode Active
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                className="p-2 rounded-lg text-warm-muted hover:text-warm-charcoal dark:hover:text-warm-light hover:bg-paper-warm dark:hover:bg-warm-muted/20 transition-colors"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              <button
                onClick={onOpenSettings}
                title="Settings & API Keys"
                className="p-2 rounded-lg text-warm-muted hover:text-warm-charcoal dark:hover:text-warm-light hover:bg-paper-warm dark:hover:bg-warm-muted/20 transition-colors"
                aria-label="Open settings"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
