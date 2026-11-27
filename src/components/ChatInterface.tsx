import { useState, useEffect, useCallback, useRef } from 'react';
import { useChatStore } from '@/lib/chat-store';
import { useSettingsStore } from '@/lib/settings-store';
import { useChat } from '@/hooks/useChat';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { Sidebar } from './Sidebar';
import { MessageList } from './MessageList';
import { Composer } from './Composer';
import { ModelSelector } from './ModelSelector';
import { ModeToggle } from './ModeToggle';
import { ScrollToBottom } from './ScrollToBottom';
import { EmptyState } from './EmptyState';
import { SettingsModal } from './SettingsModal';
import { ExportDialog } from './ExportDialog';
import { ThinkingIndicator } from './ThinkingIndicator';
import { cn } from '@/lib/utils';
import type { Mode, ProviderId } from '@/lib/types';
import {
  Menu,
  X,
  Sun,
  Moon,
  Share2,
  Settings,
  ChevronDown,
  Sparkles,
  Brain,
  Code,
  Calculator,
  Search,
  MoreHorizontal,
  Copy,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  Edit2,
  Trash2,
  Download,
  FileText,
  Loader2,
} from 'lucide-react';

export function ChatInterface() {
  const {
    chats,
    activeChatId,
    messages,
    createChat,
    deleteChat,
    renameChat,
    setActiveChat,
    exportChat,
    importChats,
    clearChats,
  } = useChatStore();

  const { theme, setTheme, apiKeys } = useSettingsStore();

  const {
    sendMessage,
    regenerate,
    stopStreaming,
    switchModel,
    setMode,
    isStreaming,
    streamingMessageId,
  } = useChat();

  const activeChat = chats.find((c) => c.id === activeChatId);
  const activeMessages = messages[activeChatId] ?? [];

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportChatId, setExportChatId] = useState<string | null>(null);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showWelcome, setShowWelcome] = useState(false);

  const mainRef = useRef<HTMLMainElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);

  const currentModel = useChatStore.getState().currentModel ?? { providerId: 'groq', modelId: 'llama-3.1-70b-versatile' };
  const currentMode = useChatStore.getState().currentMode ?? 'default';

  const filteredChats = chats.filter((chat) =>
    chat.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const groupedChats = useCallback(() => {
    const now = Date.now();
    const today = new Date(now).toDateString();
    const yesterday = new Date(now - 86400000).toDateString();

    const groups: Record<string, typeof chats> = {
      Today: [],
      Yesterday: [],
      Earlier: [],
    };

    filteredChats.forEach((chat) => {
      const chatDate = new Date(chat.updatedAt).toDateString();
      if (chatDate === today) groups.Today.push(chat);
      else if (chatDate === yesterday) groups.Yesterday.push(chat);
      else groups.Earlier.push(chat);
    });

    return Object.entries(groups).filter(([, value]) => value.length > 0);
  }, [filteredChats]);

  const handleNewChat = useCallback(() => {
    const chat = createChat();
    setActiveChat(chat.id);
    setSidebarOpen(false);
    setShowWelcome(true);
    setTimeout(() => setShowWelcome(false), 300);
  }, [createChat, setActiveChat]);

  const handleDeleteChat = useCallback(
    (chatId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (confirm('Delete this conversation?')) {
        deleteChat(chatId);
        if (activeChatId === chatId) {
          const remaining = chats.filter((c) => c.id !== chatId);
          if (remaining.length > 0) setActiveChat(remaining[0].id);
        }
      }
    },
    [deleteChat, activeChatId, chats, setActiveChat]
  );

  const handleRenameChat = useCallback(
    (chatId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const chat = chats.find((c) => c.id === chatId);
      if (!chat) return;
      const newTitle = prompt('Rename conversation:', chat.title);
      if (newTitle && newTitle.trim()) {
        renameChat(chatId, newTitle.trim());
      }
    },
    [chats, renameChat]
  );

  const handleExportChat = useCallback(
    (chatId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setExportChatId(chatId);
      setExportOpen(true);
    },
    []
  );

  const handleImportChats = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target?.result as string);
          importChats(data);
        } catch {
          alert('Invalid chat file');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    },
    [importChats]
  );

  const handleClearAllChats = useCallback(() => {
    if (confirm('Clear all conversations? This cannot be undone.')) {
      clearChats();
    }
  }, [clearChats]);

  const handleMessageAction = useCallback(
    async (messageId: string, action: string) => {
      const message = activeMessages.find((m) => m.id === messageId);
      if (!message) return;

      switch (action) {
        case 'copy':
          navigator.clipboard.writeText(
            typeof message.content === 'string' ? message.content : ''
          );
          break;
        case 'regenerate':
          if (message.role === 'assistant') {
            const userMsg = [...activeMessages].reverse().find((m) => m.role === 'user' && m.id !== messageId);
            if (userMsg) {
              await regenerate();
            }
          }
          break;
        case 'edit':
          if (message.role === 'user') {
            setEditingMessageId(messageId);
            setEditContent(typeof message.content === 'string' ? message.content : '');
          }
          break;
        case 'delete':
          // Would need deleteMessage in store
          break;
        case 'like':
        case 'dislike':
          // Would update message feedback
          break;
      }
    },
    [activeMessages, regenerate]
  );

  const handleSaveEdit = useCallback(async () => {
    if (editingMessageId && editContent.trim()) {
      // Would need updateMessage in store
      setEditingMessageId(null);
      setEditContent('');
    }
  }, [editingMessageId, editContent]);

  const handleCancelEdit = useCallback(() => {
    setEditingMessageId(null);
    setEditContent('');
  }, []);

  const handleSuggestionClick = useCallback(
    (text: string) => {
      sendMessage(text);
      setShowWelcome(false);
    },
    [sendMessage]
  );

  const handleThemeToggle = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

  const handleShare = useCallback(() => {
    setShowShareMenu(!showShareMenu);
  }, [showShareMenu]);

  const handleModelChange = useCallback(
    (providerId: ProviderId, modelId: string) => {
      switchModel(providerId, modelId);
      setShowModelSelector(false);
    },
    [switchModel]
  );

  const handleModeChange = useCallback(
    (mode: Mode) => {
      setMode(mode);
    },
    [setMode]
  );

  useKeyboardShortcuts({
    'meta+k': () => composerRef.current?.querySelector('textarea')?.focus(),
    'meta+shift+c': handleNewChat,
    'meta+shift+s': handleShare,
    'meta+,': () => setSettingsOpen(true),
    escape: () => {
      setSidebarOpen(false);
      setSettingsOpen(false);
      setExportOpen(false);
      setShowModelSelector(false);
      setShowShareMenu(false);
      setEditingMessageId(null);
    },
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (showShareMenu && !e.composedPath().includes(document.getElementById('share-menu'))) {
        setShowShareMenu(false);
      }
      if (showModelSelector && !e.composedPath().includes(document.getElementById('model-selector'))) {
        setShowModelSelector(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showShareMenu, showModelSelector]);

  const hasValidKeys = Object.values(apiKeys).some((key) => key && key.trim().length > 0);

  return (
    <div className="abhynex-chat-interface flex h-screen w-full bg-background font-sans antialiased">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        chats={filteredChats}
        groupedChats={groupedChats()}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        onSelectChat={setActiveChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        onExportChat={handleExportChat}
        onImportChats={handleImportChats}
        onClearAllChats={handleClearAllChats}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />

      <main
        ref={mainRef}
        className="abhynex-main flex flex-1 flex-col overflow-hidden transition-all duration-200"
        style={{ maxWidth: '100%' }}
      >
        <header className="abhynex-header flex items-center justify-between gap-3 px-4 py-3 border-b border-border/50 bg-background/80 backdrop-blur-sm sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              className="abhynex-menu-btn lg:hidden p-2 rounded-lg hover:bg-accent/10 transition-colors"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={22} className="text-foreground" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-terracotta/80 to-amber/60 flex items-center justify-center">
                <Sparkles size={16} className="text-white" />
              </div>
              <h1 className="text-lg font-semibold text-foreground tracking-tight">ABHYNEX Ai</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 justify-center max-w-md">
            <ModelSelector
              id="model-selector"
              value={currentModel}
              onChange={handleModelChange}
              open={showModelSelector}
              onOpenChange={setShowModelSelector}
              mode={currentMode}
            />
          </div>

          <div className="flex items-center gap-1">
            <ModeToggle value={currentMode} onChange={handleModeChange} />

            <div className="relative" id="share-menu">
              <button
                className="abhynex-icon-btn p-2 rounded-lg hover:bg-accent/10 transition-colors"
                onClick={handleShare}
                aria-label="Share conversation"
              >
                <Share2 size={20} className="text-foreground/70" />
              </button>
              {showShareMenu && (
                <div className="abhynex-dropdown absolute right-0 top-full mt-2 w-48 bg-card border border-border rounded-xl shadow-lg py-2 z-50 animate-fade-in">
                  <button className="abhynex-dropdown-item w-full px-4 py-2 text-left flex items-center gap-2 text-sm text-foreground hover:bg-accent/10">
                    <Copy size={16} /> Copy Link
                  </button>
                  <button className="abhynex-dropdown-item w-full px-4 py-2 text-left flex items-center gap-2 text-sm text-foreground hover:bg-accent/10">
                    <Download size={16} /> Export as Markdown
                  </button>
                  <button className="abhynex-dropdown-item w-full px-4 py-2 text-left flex items-center gap-2 text-sm text-foreground hover:bg-accent/10">
                    <FileText size={16} /> Export as JSON
                  </button>
                </div>
              )}
            </div>

            <button
              className="abhynex-icon-btn p-2 rounded-lg hover:bg-accent/10 transition-colors"
              onClick={handleThemeToggle}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={20} className="text-foreground/70" /> : <Moon size={20} className="text-foreground/70" />}
            </button>

            <button
              className="abhynex-icon-btn p-2 rounded-lg hover:bg-accent/10 transition-colors"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
            >
              <Settings size={20} className="text-foreground/70" />
            </button>
          </div>
        </header>

        <div className="abhynex-thread flex-1 overflow-y-auto p-4 md:p-6 relative">
          <div className="abhynex-thread-inner max-w-3xl mx-auto w-full">
            {activeMessages.length === 0 && !isStreaming && !showWelcome ? (
              <EmptyState onSuggestionClick={handleSuggestionClick} />
            ) : (
              <>
                <MessageList
                  messages={activeMessages}
                  onMessageAction={handleMessageAction}
                  streamingMessageId={streamingMessageId}
                  editingMessageId={editingMessageId}
                  editContent={editContent}
                  onSaveEdit={handleSaveEdit}
                  onCancelEdit={handleCancelEdit}
                />

                {isStreaming && (
                  <div className="abhynex-thinking-container flex items-start gap-3 px-2 py-4">
                    <div className="w-8 h-8 rounded-full bg-terracotta/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Brain size={16} className="text-terracotta" />
                    </div>
                    <ThinkingIndicator variant="dots" />
                  </div>
                )}

                <ScrollToBottom />
              </>
            )}
          </div>
        </div>

        <div className="abhynex-composer-container border-t border-border/50 bg-background/80 backdrop-blur-sm">
          <Composer
            ref={composerRef}
            onSend={sendMessage}
            onStop={stopStreaming}
            disabled={isStreaming || !hasValidKeys}
            isStreaming={isStreaming}
            mode={currentMode}
            model={`${currentModel.providerId}:${currentModel.modelId}`}
            placeholder={hasValidKeys ? 'Message ABHYNEX Ai...' : 'Add an API key in Settings to start chatting'}
          />
        </div>
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} chatId={exportChatId} />

      {showWelcome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto animate-scale-in bg-card border border-border rounded-2xl p-8 max-w-md w-full mx-4 shadow-xl">
            <div className="text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-terracotta/80 to-amber/60 flex items-center justify-center mx-auto mb-4">
                <Sparkles size={32} className="text-white" />
              </div>
              <h2 className="text-2xl font-bold text-foreground mb-2">Welcome to ABHYNEX Ai</h2>
              <p className="text-muted-foreground mb-6">
                Start a new conversation or choose a suggestion below.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  { label: 'Code Assistant', icon: Code, prompt: 'Help me write a React component with TypeScript' },
                  { label: 'Math Reasoning', icon: Calculator, prompt: 'Solve this step by step: ∫(x² + 3x + 2)dx from 0 to 5' },
                  { label: 'Deep Research', icon: Search, prompt: 'Research the latest developments in quantum computing' },
                  { label: 'Creative Writing', icon: Brain, prompt: 'Write a short story about an AI that learns to dream' },
                ].map(({ label, icon: Icon, prompt }) => (
                  <button
                    key={label}
                    onClick={() => handleSuggestionClick(prompt)}
                    className="abhynex-suggestion-card p-4 rounded-xl border border-border text-left hover:border-terracotta/50 hover:bg-terracotta/5 transition-all duration-200"
                  >
                    <Icon size={20} className="text-terracotta mb-2" />
                    <span className="font-medium text-foreground">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
