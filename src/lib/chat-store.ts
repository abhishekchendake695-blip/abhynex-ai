import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Chat, Message, Mode, ProviderId } from '@/lib/types';
import { generateId } from '@/lib/utils';

interface ChatState {
  chats: Chat[];
  activeChatId: string | null;
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

interface ChatActions {
  createChat: (title?: string, mode?: Mode, modelId?: string, providerId?: ProviderId) => string;
  deleteChat: (chatId: string) => void;
  renameChat: (chatId: string, title: string) => void;
  setActiveChat: (chatId: string | null) => void;
  addMessage: (message: Omit<Message, 'id' | 'timestamp'> & { timestamp?: number }) => string;
  updateMessage: (messageId: string, updates: Partial<Message>) => void;
  appendToMessage: (messageId: string, content: string) => void;
  clearChats: () => void;
  exportChat: (chatId: string) => string | null;
  importChats: (jsonString: string) => { success: number; failed: number };
  setMessages: (messages: Message[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  getActiveChat: () => Chat | undefined;
  getMessagesForChat: (chatId: string) => Message[];
  duplicateChat: (chatId: string) => string | null;
  updateChatMetadata: (chatId: string, metadata: Partial<Chat>) => void;
}

type ChatStore = ChatState & ChatActions;

const DEFAULT_CHAT_TITLE = 'New Chat';

export const useChatStore = create<ChatStore>()(
  persist(
    (set, get) => ({
      chats: [],
      activeChatId: null,
      messages: [],
      isLoading: false,
      error: null,

      createChat: (title = DEFAULT_CHAT_TITLE, mode = 'default', modelId, providerId) => {
        const newChat: Chat = {
          id: generateId('chat'),
          title,
          mode,
          modelId,
          providerId,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messageCount: 0,
          metadata: {},
        };

        set((state) => ({
          chats: [newChat, ...state.chats],
          activeChatId: newChat.id,
          messages: [],
        }));

        return newChat.id;
      },

      deleteChat: (chatId: string) => {
        set((state) => {
          const newChats = state.chats.filter((chat) => chat.id !== chatId);
          let newActiveId = state.activeChatId;
          let newMessages = state.messages;

          if (state.activeChatId === chatId) {
            newActiveId = newChats[0]?.id ?? null;
            newMessages = [];
          }

          return {
            chats: newChats,
            activeChatId: newActiveId,
            messages: newActiveId === state.activeChatId ? state.messages : newMessages,
          };
        });
      },

      renameChat: (chatId: string, title: string) => {
        const trimmedTitle = title.trim();
        if (!trimmedTitle) return;

        set((state) => ({
          chats: state.chats.map((chat) =>
            chat.id === chatId
              ? { ...chat, title: trimmedTitle, updatedAt: Date.now() }
              : chat
          ),
        }));
      },

      setActiveChat: (chatId: string | null) => {
        if (chatId === null) {
          set({ activeChatId: null, messages: [] });
          return;
        }

        const chat = get().chats.find((c) => c.id === chatId);
        if (!chat) return;

        set({ activeChatId: chatId, messages: [] });
      },

      addMessage: (messageData) => {
        const messageId = generateId('msg');
        const timestamp = messageData.timestamp ?? Date.now();

        const newMessage: Message = {
          id: messageId,
          timestamp,
          ...messageData,
        } as Message;

        set((state) => {
          const updatedMessages = [...state.messages, newMessage];
          const activeChatId = state.activeChatId;

          return {
            messages: updatedMessages,
            chats: activeChatId
              ? state.chats.map((chat) =>
                  chat.id === activeChatId
                    ? { ...chat, messageCount: chat.messageCount + 1, updatedAt: Date.now() }
                    : chat
                )
              : state.chats,
          };
        });

        return messageId;
      },

      updateMessage: (messageId: string, updates: Partial<Message>) => {
        set((state) => ({
          messages: state.messages.map((msg) =>
            msg.id === messageId ? { ...msg, ...updates } : msg
          ),
        }));
      },

      appendToMessage: (messageId: string, content: string) => {
        set((state) => ({
          messages: state.messages.map((msg) =>
            msg.id === messageId
              ? { ...msg, content: msg.content + content }
              : msg
          ),
        }));
      },

      clearChats: () => {
        set({ chats: [], activeChatId: null, messages: [] });
      },

      exportChat: (chatId: string) => {
        const state = get();
        const chat = state.chats.find((c) => c.id === chatId);
        if (!chat) return null;

        const chatMessages = state.messages.filter((m) => {
          // In a real app, messages would be linked to chatId
          // For now, we export all messages when a chat is active
          return true;
        });

        const exportData = {
          version: 1,
          exportedAt: Date.now(),
          chat,
          messages: chatMessages,
        };

        return JSON.stringify(exportData, null, 2);
      },

      importChats: (jsonString: string) => {
        try {
          const data = JSON.parse(jsonString);
          let success = 0;
          let failed = 0;

          if (data.chat && data.messages) {
            // Single chat export format
            const chatId = generateId('chat');
            const importedChat: Chat = {
              ...data.chat,
              id: chatId,
              createdAt: data.chat.createdAt ?? Date.now(),
              updatedAt: Date.now(),
            };

            set((state) => ({
              chats: [importedChat, ...state.chats],
            }));
            success++;
          } else if (Array.isArray(data)) {
            // Multiple chats format
            data.forEach((item: { chat?: Chat; messages?: Message[] }) => {
              if (item.chat) {
                const chatId = generateId('chat');
                const importedChat: Chat = {
                  ...item.chat,
                  id: chatId,
                  createdAt: item.chat.createdAt ?? Date.now(),
                  updatedAt: Date.now(),
                };

                set((state) => ({
                  chats: [importedChat, ...state.chats],
                }));
                success++;
              } else {
                failed++;
              }
            });
          } else {
            failed++;
          }

          return { success, failed };
        } catch {
          return { success: 0, failed: 1 };
        }
      },

      setMessages: (messages: Message[]) => {
        set({ messages });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      setError: (error: string | null) => {
        set({ error });
      },

      getActiveChat: () => {
        const { chats, activeChatId } = get();
        return chats.find((chat) => chat.id === activeChatId);
      },

      getMessagesForChat: (chatId: string) => {
        // In a more complete implementation, messages would be stored per chat
        // For now, return all messages if it's the active chat
        const { activeChatId, messages } = get();
        return activeChatId === chatId ? messages : [];
      },

      duplicateChat: (chatId: string) => {
        const { chats } = get();
        const chat = chats.find((c) => c.id === chatId);
        if (!chat) return null;

        const newChatId = generateId('chat');
        const duplicatedChat: Chat = {
          ...chat,
          id: newChatId,
          title: `${chat.title} (Copy)`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messageCount: 0,
        };

        set((state) => ({
          chats: [duplicatedChat, ...state.chats],
        }));

        return newChatId;
      },

      updateChatMetadata: (chatId: string, metadata: Partial<Chat>) => {
        set((state) => ({
          chats: state.chats.map((chat) =>
            chat.id === chatId
              ? { ...chat, ...metadata, updatedAt: Date.now() }
              : chat
          ),
        }));
      },
    }),
    {
      name: 'abhynex-chat-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        chats: state.chats,
        activeChatId: state.activeChatId,
        // Don't persist messages - they'll be loaded when chat is selected
        // Don't persist loading/error states
      }),
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        if (version === 0) {
          const oldState = persistedState as { chats?: Chat[]; activeChatId?: string | null };
          return {
            chats: oldState.chats ?? [],
            activeChatId: oldState.activeChatId ?? null,
            messages: [],
            isLoading: false,
            error: null,
          };
        }
        return persistedState as ChatState;
      },
    }
  )
);

// Selector hooks for common use cases
export const useChats = () => useChatStore((state) => state.chats);
export const useActiveChatId = () => useChatStore((state) => state.activeChatId);
export const useMessages = () => useChatStore((state) => state.messages);
export const useActiveChat = () => useChatStore((state) => state.getActiveChat());
export const useChatActions = () =>
  useChatStore((state) => ({
    createChat: state.createChat,
    deleteChat: state.deleteChat,
    renameChat: state.renameChat,
    setActiveChat: state.setActiveChat,
    addMessage: state.addMessage,
    updateMessage: state.updateMessage,
    appendToMessage: state.appendToMessage,
    clearChats: state.clearChats,
    exportChat: state.exportChat,
    importChats: state.importChats,
    duplicateChat: state.duplicateChat,
    updateChatMetadata: state.updateChatMetadata,
  }));
