'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import { SettingsModal } from '@/components/SettingsModal';
import { useChatStore } from '@/lib/chat-store';
import { useSettingsStore } from '@/lib/settings-store';
import { useChat } from '@/hooks/useChat';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useLocalStorage } from '@/hooks/useLocalStorage';

export default function ChatPage() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [userName, setUserName] = useLocalStorage('abhynex-user-name', 'Friend');
  const [hasHydrated, setHasHydrated] = useState(false);

  const {
    chats,
    activeChatId,
    messages,
    createChat,
    deleteChat,
    renameChat,
    setActiveChat,
    addMessage,
    updateMessage,
    appendToMessage,
    clearChats,
    exportChat,
    importChats,
  } = useChatStore();

  const {
    theme,
    setTheme,
    apiKeys,
    validatedKeys,
    setApiKey,
    removeApiKey,
    setValidated,
    getKey,
    isValidated,
  } = useSettingsStore();

  const {
    sendMessage,
    regenerate,
    stopStreaming,
    switchModel,
    setMode,
    mode,
    currentModel,
    isStreaming,
  } = useChat();

  const activeChat = chats.find((c) => c.id === activeChatId);
  const activeMessages = messages[activeChatId] || [];

  useEffect(() => {
    setHasHydrated(true);
    const savedTheme = localStorage.getItem('abhynex-theme') as 'light' | 'dark' | 'system' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, [setTheme]);

  useEffect(() => {
    if (!hasHydrated) return;
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    if (theme === 'system') {
      root.classList.add(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    } else {
      root.classList.add(theme);
    }
  }, [theme, hasHydrated]);

  const handleNewChat = useCallback(() => {
    const chat = createChat();
    setActiveChat(chat.id);
    setIsSidebarOpen(false);
  }, [createChat, setActiveChat]);

  const handleSidebarToggle = useCallback(() => {
    setIsSidebarOpen((prev) => !prev);
  }, []);

  const handleSettingsToggle = useCallback(() => {
    setIsSettingsOpen((prev) => !prev);
  }, []);

  const handleExportChat = useCallback(async () => {
    if (!activeChatId) return;
    const data = exportChat(activeChatId);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `abhynex-chat-${activeChatId}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [activeChatId, exportChat]);

  const handleImportChat = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        importChats(data);
      } catch (err) {
        console.error('Failed to import chat:', err);
      }
    };
    reader.readAsText(file);
  }, [importChats]);

  const handleModelChange = useCallback((modelId: string) => {
    switchModel(modelId);
  }, [switchModel]);

  const handleModeChange = useCallback((newMode: 'default' | 'coding' | 'reasoning') => {
    setMode(newMode);
  }, [setMode]);

  const handleSendMessage = useCallback(
    async (content: string, attachments: File[] = []) => {
      if (!activeChatId) {
        const chat = createChat();
        setActiveChat(chat.id);
        await sendMessage(content, attachments, chat.id);
      } else {
        await sendMessage(content, attachments, activeChatId);
      }
      setIsSidebarOpen(false);
    },
    [activeChatId, createChat, setActiveChat, sendMessage]
  );

  const handleRegenerate = useCallback(
    async (messageId: string) => {
      if (!activeChatId) return;
      await regenerate(activeChatId, messageId);
    },
    [activeChatId, regenerate]
  );

  const handleStop = useCallback(() => {
    stopStreaming();
  }, [stopStreaming]);

  const handleMessageAction = useCallback(
    async (action: 'copy' | 'regenerate' | 'like' | 'dislike' | 'edit', messageId: string, data?: string) => {
      switch (action) {
        case 'copy':
          if (data) {
            await navigator.clipboard.writeText(data);
          }
          break;
        case 'regenerate':
          await handleRegenerate(messageId);
          break;
        case 'edit':
          if (data && activeChatId) {
            updateMessage(activeChatId, messageId, { content: data });
          }
          break;
        case 'like':
        case 'dislike':
          if (activeChatId) {
            updateMessage(activeChatId, messageId, { feedback: action === 'like' ? 'positive' : 'negative' });
          }
          break;
      }
    },
    [activeChatId, handleRegenerate, updateMessage]
  );

  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      handleSendMessage(suggestion);
    },
    [handleSendMessage]
  );

  const handleDeleteChat = useCallback(
    (chatId: string) => {
      deleteChat(chatId);
      if (activeChatId === chatId) {
        const remaining = chats.filter((c) => c.id !== chatId);
        setActiveChat(remaining[0]?.id || null);
      }
    },
    [activeChatId, chats, deleteChat, setActiveChat]
  );

  const handleRenameChat = useCallback(
    (chatId: string, newTitle: string) => {
      renameChat(chatId, newTitle);
    },
    [renameChat]
  );

  const handleThemeChange = useCallback(
    (newTheme: 'light' | 'dark' | 'system') => {
      setTheme(newTheme);
    },
    [setTheme]
  );

  const handleApiKeyChange = useCallback(
    (providerId: string, key: string) => {
      setApiKey(providerId, key);
    },
    [setApiKey]
  );

  const handleApiKeyTest = useCallback(
    async (providerId: string, key: string) => {
      const res = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: providerId, key }),
      });
      const data = await res.json();
      setValidated(providerId, data.valid);
      return data.valid;
    },
    [setValidated]
  );

  const handleApiKeyRemove = useCallback(
    (providerId: string) => {
      removeApiKey(providerId);
    },
    [removeApiKey]
  );

  useKeyboardShortcuts({
    'meta+k': () => handleNewChat(),
    'meta+shift+c': () => handleSettingsToggle(),
    'meta+b': () => handleSidebarToggle(),
    escape: () => {
      if (isSettingsOpen) setIsSettingsOpen(false);
      if (isSidebarOpen) setIsSidebarOpen(false);
    },
  });

  if (!hasHydrated) {
    return (
      <div className="abhynex-page min-h-screen bg-abhynex-surface-light dark:bg-abhynex-surface-dark">
        <div className="abhynex-loading flex h-screen items-center justify-center">
          <div className="abhynex-spinner w-8 h-8 border-2 border-abhynex-terracotta-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="abhynex-page min-h-screen bg-abhynex-surface-light dark:bg-abhynex-surface-dark flex flex-col">
      <ChatInterface
        sidebarOpen={isSidebarOpen}
        onSidebarToggle={handleSidebarToggle}
        settingsOpen={isSettingsOpen}
        onSettingsToggle={handleSettingsToggle}
        userName={userName}
        onUserNameChange={setUserName}
        chats={chats}
        activeChatId={activeChatId}
        messages={activeMessages}
        isStreaming={isStreaming}
        mode={mode}
        currentModel={currentModel}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onRenameChat={handleRenameChat}
        onSetActiveChat={setActiveChat}
        onSendMessage={handleSendMessage}
        onRegenerate={handleRegenerate}
        onStop={handleStop}
        onMessageAction={handleMessageAction}
        onSuggestionClick={handleSuggestionClick}
        onModelChange={handleModelChange}
        onModeChange={handleModeChange}
        onExportChat={handleExportChat}
        onImportChat={handleImportChat}
        apiKeys={apiKeys}
        validatedKeys={validatedKeys}
        onApiKeyChange={handleApiKeyChange}
        onApiKeyTest={handleApiKeyTest}
        onApiKeyRemove={handleApiKeyRemove}
        theme={theme}
        onThemeChange={handleThemeChange}
      />
      <SettingsModal
        open={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        apiKeys={apiKeys}
        validatedKeys={validatedKeys}
        theme={theme}
        onThemeChange={handleThemeChange}
        onApiKeyChange={handleApiKeyChange}
        onApiKeyTest={handleApiKeyTest}
        onApiKeyRemove={handleApiKeyRemove}
        userName={userName}
        onUserNameChange={setUserName}
      />
    </div>
  );
}
