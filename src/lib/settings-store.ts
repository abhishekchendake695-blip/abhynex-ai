import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { ProviderId, Theme, APIKeyStatus } from '@/lib/types';

interface SettingsState {
  theme: Theme;
  apiKeys: Record<ProviderId, string>;
  validatedKeys: Record<ProviderId, APIKeyStatus>;
  setTheme: (theme: Theme) => void;
  setApiKey: (providerId: ProviderId, key: string) => void;
  removeApiKey: (providerId: ProviderId) => void;
  setValidated: (providerId: ProviderId, status: APIKeyStatus) => void;
  getKey: (providerId: ProviderId) => string | undefined;
  isValidated: (providerId: ProviderId) => boolean;
  clearAllKeys: () => void;
  resetValidation: (providerId: ProviderId) => void;
}

const PROVIDER_IDS: ProviderId[] = ['gemini', 'groq', 'openrouter', 'deepseek', 'exa', 'tavily'];

const initialApiKeys: Record<ProviderId, string> = {
  gemini: '',
  groq: '',
  openrouter: '',
  deepseek: '',
  exa: '',
  tavily: '',
};

const initialValidatedKeys: Record<ProviderId, APIKeyStatus> = {
  gemini: { providerId: 'gemini', valid: false, lastTested: 0 },
  groq: { providerId: 'groq', valid: false, lastTested: 0 },
  openrouter: { providerId: 'openrouter', valid: false, lastTested: 0 },
  deepseek: { providerId: 'deepseek', valid: false, lastTested: 0 },
  exa: { providerId: 'exa', valid: false, lastTested: 0 },
  tavily: { providerId: 'tavily', valid: false, lastTested: 0 },
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      apiKeys: initialApiKeys,
      validatedKeys: initialValidatedKeys,

      setTheme: (theme: Theme) => {
        set({ theme });
        if (typeof window !== 'undefined') {
          const root = document.documentElement;
          if (theme === 'system') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            root.classList.toggle('dark', prefersDark);
          } else {
            root.classList.toggle('dark', theme === 'dark');
          }
        }
      },

      setApiKey: (providerId: ProviderId, key: string) => {
        const trimmedKey = key.trim();
        set((state) => ({
          apiKeys: {
            ...state.apiKeys,
            [providerId]: trimmedKey,
          },
          validatedKeys: {
            ...state.validatedKeys,
            [providerId]: {
              ...state.validatedKeys[providerId],
              valid: false,
              error: undefined,
            },
          },
        }));
      },

      removeApiKey: (providerId: ProviderId) => {
        set((state) => {
          const newApiKeys = { ...state.apiKeys };
          const newValidatedKeys = { ...state.validatedKeys };
          delete newApiKeys[providerId];
          newValidatedKeys[providerId] = {
            providerId,
            valid: false,
            lastTested: 0,
          };
          return { apiKeys: newApiKeys, validatedKeys: newValidatedKeys };
        });
      },

      setValidated: (providerId: ProviderId, status: APIKeyStatus) => {
        set((state) => ({
          validatedKeys: {
            ...state.validatedKeys,
            [providerId]: {
              ...status,
              providerId,
            },
          },
        }));
      },

      getKey: (providerId: ProviderId) => {
        const key = get().apiKeys[providerId];
        return key && key.length > 0 ? key : undefined;
      },

      isValidated: (providerId: ProviderId) => {
        return get().validatedKeys[providerId]?.valid ?? false;
      },

      clearAllKeys: () => {
        set({
          apiKeys: initialApiKeys,
          validatedKeys: initialValidatedKeys,
        });
      },

      resetValidation: (providerId: ProviderId) => {
        set((state) => ({
          validatedKeys: {
            ...state.validatedKeys,
            [providerId]: {
              providerId,
              valid: false,
              lastTested: 0,
            },
          },
        }));
      },
    }),
    {
      name: 'abhynex-settings',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        theme: state.theme,
        apiKeys: state.apiKeys,
        validatedKeys: state.validatedKeys,
      }),
      version: 1,
      migrate: (persistedState: unknown, version: number) => {
        if (version === 0) {
          const state = persistedState as Partial<SettingsState>;
          return {
            theme: state.theme ?? 'system',
            apiKeys: state.apiKeys ?? initialApiKeys,
            validatedKeys: state.validatedKeys ?? initialValidatedKeys,
          };
        }
        return persistedState as SettingsState;
      },
    }
  )
);

if (typeof window !== 'undefined') {
  const store = useSettingsStore.getState();
  const theme = store.theme;
  const root = document.documentElement;
  if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    root.classList.toggle('dark', prefersDark);
  } else {
    root.classList.toggle('dark', theme === 'dark');
  }

  const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaQuery.addEventListener('change', (e) => {
    const currentTheme = useSettingsStore.getState().theme;
    if (currentTheme === 'system') {
      root.classList.toggle('dark', e.matches);
    }
  });
}

export function getApiKey(providerId: ProviderId): string | undefined {
  return useSettingsStore.getState().getKey(providerId);
}

export function isProviderValidated(providerId: ProviderId): boolean {
  return useSettingsStore.getState().isValidated(providerId);
}

export function getAllApiKeys(): Record<ProviderId, string> {
  return useSettingsStore.getState().apiKeys;
}

export function getAllValidationStatuses(): Record<ProviderId, APIKeyStatus> {
  return useSettingsStore.getState().validatedKeys;
}
