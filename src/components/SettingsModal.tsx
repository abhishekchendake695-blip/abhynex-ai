import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  Key,
  Palette,
  HardDrive,
  Info,
  Check,
  RefreshCw,
  Upload,
  Download,
  Trash2,
  ShieldCheck,
  ExternalLink,
  Zap,
  Brain,
  Code,
  Sliders,
  Sun,
  Moon,
  Monitor,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  FileCode,
  HelpCircle,
  Cpu,
} from 'lucide-react';
import { useSettingsStore } from '@/lib/settings-store';
import { useChatStore } from '@/lib/chat-store';
import { PROVIDERS, DEFAULT_SYSTEM_PROMPT, CODING_SYSTEM_PROMPT, REASONING_SYSTEM_PROMPT } from '@/lib/constants';
import { ProviderKeyInput } from '@/components/ProviderKeyInput';
import type { ProviderId, Mode } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface SettingsModalProps {
  /**
   * Controls whether the settings modal/drawer is open
   */
  open: boolean;

  /**
   * Callback fired when closing the modal
   */
  onClose: () => void;

  /**
   * Optional initial tab active state
   */
  initialTab?: 'api-keys' | 'appearance' | 'data' | 'about';
}

type TabType = 'api-keys' | 'appearance' | 'data' | 'about';

/**
 * SettingsModal provides a comprehensive UI for managing API keys for Gemini, Groq, DeepSeek,
 * OpenRouter, Exa, and Tavily, system preferences, custom prompts, and data export/import for ABHYNEX Ai.
 */
export function SettingsModal({ open, onClose, initialTab = 'api-keys' }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [testStatuses, setTestStatuses] = useState<Record<ProviderId, 'unconfigured' | 'testing' | 'valid' | 'invalid'>>({
    gemini: 'unconfigured',
    groq: 'unconfigured',
    deepseek: 'unconfigured',
    openrouter: 'unconfigured',
    exa: 'unconfigured',
    tavily: 'unconfigured',
  });
  const [testingAll, setTestingAll] = useState(false);
  const [confirmClearChats, setConfirmClearChats] = useState(false);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [customPromptInput, setCustomPromptInput] = useState('');
  const [promptSavedNotification, setPromptSavedNotification] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const {
    theme,
    apiKeys,
    validatedKeys,
    systemPrompt,
    defaultMode,
    setTheme,
    setApiKey,
    removeApiKey,
    setValidated,
    setSystemPrompt,
    setDefaultMode,
    resetSettings,
  } = useSettingsStore();

  const { chats, clearChats, importChats } = useChatStore();

  // Sync state when open
  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setCustomPromptInput(systemPrompt || DEFAULT_SYSTEM_PROMPT);
      setConfirmClearChats(false);
      setConfirmResetAll(false);
      setImportStatus(null);
      setPromptSavedNotification(false);

      // Initialize test statuses from store validation cache
      const initialStatuses: Record<ProviderId, 'unconfigured' | 'testing' | 'valid' | 'invalid'> = {
        gemini: 'unconfigured',
        groq: 'unconfigured',
        deepseek: 'unconfigured',
        openrouter: 'unconfigured',
        exa: 'unconfigured',
        tavily: 'unconfigured',
      };

      PROVIDERS.forEach((provider) => {
        const key = apiKeys[provider.id];
        if (key && key.trim().length > 0) {
          initialStatuses[provider.id] = validatedKeys[provider.id] ? 'valid' : 'unconfigured';
        } else {
          initialStatuses[provider.id] = 'unconfigured';
        }
      });

      setTestStatuses(initialStatuses);
    }
  }, [open, initialTab, apiKeys, validatedKeys, systemPrompt]);

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  // Focus trap management
  useEffect(() => {
    if (open && modalRef.current) {
      modalRef.current.focus();
    }
  }, [open]);

  // Function to test an individual provider key
  const handleTestKey = async (providerId: ProviderId) => {
    const key = apiKeys[providerId];
    if (!key || key.trim() === '') {
      setTestStatuses((prev) => ({ ...prev, [providerId]: 'unconfigured' }));
      setValidated(providerId, false);
      return;
    }

    setTestStatuses((prev) => ({ ...prev, [providerId]: 'testing' }));

    try {
      const response = await fetch('/api/test-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providerId, apiKey: key }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setTestStatuses((prev) => ({ ...prev, [providerId]: 'valid' }));
        setValidated(providerId, true);
      } else {
        setTestStatuses((prev) => ({ ...prev, [providerId]: 'invalid' }));
        setValidated(providerId, false);
      }
    } catch {
      setTestStatuses((prev) => ({ ...prev, [providerId]: 'invalid' }));
      setValidated(providerId, false);
    }
  };

  // Test all configured keys
  const handleTestAllKeys = async () => {
    setTestingAll(true);
    const configuredProviders = PROVIDERS.filter((p) => Boolean(apiKeys[p.id]?.trim()));

    for (const provider of configuredProviders) {
      await handleTestKey(provider.id);
    }

    setTestingAll(false);
  };

  // Handle file import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = importChats(content);
        if (success) {
          setImportStatus({ type: 'success', message: 'Conversations imported successfully!' });
        } else {
          setImportStatus({ type: 'error', message: 'Invalid JSON format. Export file corrupted.' });
        }
      }
    };
    reader.onerror = () => {
      setImportStatus({ type: 'error', message: 'Failed to read import file.' });
    };
    reader.readAsText(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Export all conversations
  const handleExportAll = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(chats, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `abhynex-ai-chats-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Save system prompt
  const handleSaveSystemPrompt = () => {
    setSystemPrompt(customPromptInput);
    setPromptSavedNotification(true);
    setTimeout(() => setPromptSavedNotification(false), 2500);
  };

  // Preset prompt updates
  const handlePresetPrompt = (preset: 'default' | 'coding' | 'reasoning') => {
    let text = DEFAULT_SYSTEM_PROMPT;
    if (preset === 'coding') text = CODING_SYSTEM_PROMPT;
    if (preset === 'reasoning') text = REASONING_SYSTEM_PROMPT;
    setCustomPromptInput(text);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-10 bg-stone-900/60 backdrop-blur-sm transition-opacity duration-200 animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        tabIndex={-1}
        className={cn(
          'relative flex flex-col w-full max-w-4xl h-[90vh] max-h-[760px] rounded-2xl shadow-2xl overflow-hidden outline-none',
          'bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 border border-stone-200 dark:border-stone-800'
        )}
      >
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 bg-white/70 dark:bg-stone-900/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 id="settings-title" className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
                ABHYNEX Ai Settings
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Manage API providers, reasoning parameters, custom prompts & app preferences
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Body Layout: Left Rail Tabs + Main Content Area */}
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          {/* Navigation Tabs */}
          <nav
            aria-label="Settings categories"
            className="flex md:flex-col overflow-x-auto md:overflow-x-visible w-full md:w-64 p-3 gap-1 border-b md:border-b-0 md:border-r border-stone-200 dark:border-stone-800 bg-stone-100/50 dark:bg-stone-950/40 shrink-0"
          >
            <button
              onClick={() => setActiveTab('api-keys')}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap md:whitespace-normal',
                activeTab === 'api-keys'
                  ? 'bg-amber-600 text-white shadow-sm dark:bg-amber-600 dark:text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 hover:text-stone-900 dark:hover:text-stone-100'
              )}
            >
              <Key className="w-4 h-4 shrink-0" />
              <span>API Providers & Keys</span>
            </button>

            <button
              onClick={() => setActiveTab('appearance')}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap md:whitespace-normal',
                activeTab === 'appearance'
                  ? 'bg-amber-600 text-white shadow-sm dark:bg-amber-600 dark:text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 hover:text-stone-900 dark:hover:text-stone-100'
              )}
            >
              <Palette className="w-4 h-4 shrink-0" />
              <span>Appearance & Prompts</span>
            </button>

            <button
              onClick={() => setActiveTab('data')}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap md:whitespace-normal',
                activeTab === 'data'
                  ? 'bg-amber-600 text-white shadow-sm dark:bg-amber-600 dark:text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 hover:text-stone-900 dark:hover:text-stone-100'
              )}
            >
              <HardDrive className="w-4 h-4 shrink-0" />
              <span>Data & Backup</span>
            </button>

            <button
              onClick={() => setActiveTab('about')}
              className={cn(
                'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap md:whitespace-normal',
                activeTab === 'about'
                  ? 'bg-amber-600 text-white shadow-sm dark:bg-amber-600 dark:text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:bg-stone-200/60 dark:hover:bg-stone-800/60 hover:text-stone-900 dark:hover:text-stone-100'
              )}
            >
              <Info className="w-4 h-4 shrink-0" />
              <span>About & System Info</span>
            </button>
          </nav>

          {/* Scrollable Tab Panels */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            {/* TAB 1: API KEYS */}
            {activeTab === 'api-keys' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-stone-700 dark:text-stone-300">
                  <div className="flex items-start gap-3">
                    <ShieldCheck className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm">
                      <p className="font-medium text-stone-900 dark:text-stone-100">Local & Secure Key Storage</p>
                      <p className="text-stone-600 dark:text-stone-400 mt-0.5">
                        Your API keys are stored only in your browser local storage. They are sent directly to official model API endpoints.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleTestAllKeys}
                    disabled={testingAll}
                    className="inline-flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white disabled:opacity-50 transition-colors shrink-0 shadow-sm"
                  >
                    <RefreshCw className={cn('w-3.5 h-3.5', testingAll && 'animate-spin')} />
                    <span>Test All Keys</span>
                  </button>
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Supported Model Providers
                  </h3>

                  <div className="grid grid-cols-1 gap-4">
                    {PROVIDERS.map((provider) => (
                      <ProviderKeyInput
                        key={provider.id}
                        provider={provider}
                        value={apiKeys[provider.id] || ''}
                        onChange={(val) => {
                          if (val) {
                            setApiKey(provider.id, val);
                          } else {
                            removeApiKey(provider.id);
                          }
                          setTestStatuses((prev) => ({
                            ...prev,
                            [provider.id]: val.trim() ? 'unconfigured' : 'unconfigured',
                          }));
                        }}
                        onTest={() => handleTestKey(provider.id)}
                        status={testStatuses[provider.id]}
                      />
                    ))}
                  </div>
                </div>

                <div className="pt-2 text-xs text-stone-500 dark:text-stone-400 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>
                    Need help obtaining keys? Click the link icon next to each provider above to visit their official developer dashboard.
                  </span>
                </div>
              </div>
            )}

            {/* TAB 2: APPEARANCE & SYSTEM PROMPT */}
            {activeTab === 'appearance' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {/* Theme Selection */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    UI Theme & Warm Aesthetics
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      onClick={() => setTheme('light')}
                      className={cn(
                        'flex flex-col items-center justify-center gap-2 p-4 rounded-xl border text-sm font-medium transition-all',
                        theme === 'light'
                          ? 'border-amber-600 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold shadow-sm'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50'
                      )}
                    >
                      <Sun className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      <span>Warm Light</span>
                    </button>

                    <button
                      onClick={() => setTheme('dark')}
                      className={cn(
                        'flex flex-col items-center justify-center gap-2 p-4 rounded-xl border text-sm font-medium transition-all',
                        theme === 'dark'
                          ? 'border-amber-600 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold shadow-sm'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50'
                      )}
                    >
                      <Moon className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      <span>Deep Charcoal</span>
                    </button>

                    <button
                      onClick={() => setTheme('system')}
                      className={cn(
                        'flex flex-col items-center justify-center gap-2 p-4 rounded-xl border text-sm font-medium transition-all',
                        theme === 'system'
                          ? 'border-amber-600 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold shadow-sm'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-700/50'
                      )}
                    >
                      <Monitor className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                      <span>System Sync</span>
                    </button>
                  </div>
                </div>

                {/* Default Working Mode */}
                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Default Task Mode
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      onClick={() => setDefaultMode('default')}
                      className={cn(
                        'flex items-center gap-3 p-3.5 rounded-xl border text-left text-sm transition-all',
                        defaultMode === 'default'
                          ? 'border-amber-600 bg-amber-500/10 text-stone-900 dark:text-stone-100 font-medium'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      )}
                    >
                      <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-xs text-stone-900 dark:text-stone-100">General Assistant</div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400">Standard balanced mode</div>
                      </div>
                    </button>

                    <button
                      onClick={() => setDefaultMode('coding')}
                      className={cn(
                        'flex items-center gap-3 p-3.5 rounded-xl border text-left text-sm transition-all',
                        defaultMode === 'coding'
                          ? 'border-amber-600 bg-amber-500/10 text-stone-900 dark:text-stone-100 font-medium'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      )}
                    >
                      <Code className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-xs text-stone-900 dark:text-stone-100">Coding Powerhouse</div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400">Optimized for syntax & refactoring</div>
                      </div>
                    </button>

                    <button
                      onClick={() => setDefaultMode('reasoning')}
                      className={cn(
                        'flex items-center gap-3 p-3.5 rounded-xl border text-left text-sm transition-all',
                        defaultMode === 'reasoning'
                          ? 'border-amber-600 bg-amber-500/10 text-stone-900 dark:text-stone-100 font-medium'
                          : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                      )}
                    >
                      <Brain className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <div>
                        <div className="font-semibold text-xs text-stone-900 dark:text-stone-100">Math & Reasoning</div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400">Step-by-step & KaTeX math</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Custom System Prompt Editor */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                      System Instructions Persona
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handlePresetPrompt('default')}
                        className="text-xs text-stone-500 hover:text-amber-600 dark:hover:text-amber-400 underline transition-colors"
                      >
                        Default
                      </button>
                      <span className="text-stone-300 dark:text-stone-700">•</span>
                      <button
                        onClick={() => handlePresetPrompt('coding')}
                        className="text-xs text-stone-500 hover:text-amber-600 dark:hover:text-amber-400 underline transition-colors"
                      >
                        Coder
                      </button>
                      <span className="text-stone-300 dark:text-stone-700">•</span>
                      <button
                        onClick={() => handlePresetPrompt('reasoning')}
                        className="text-xs text-stone-500 hover:text-amber-600 dark:hover:text-amber-400 underline transition-colors"
                      >
                        Math Logic
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <textarea
                      rows={6}
                      value={customPromptInput}
                      onChange={(e) => setCustomPromptInput(e.target.value)}
                      placeholder="Enter custom high-level instructions for ABHYNEX Ai..."
                      className={cn(
                        'w-full p-3.5 text-xs font-mono rounded-xl border resize-y transition-colors outline-none',
                        'bg-white dark:bg-stone-950 border-stone-300 dark:border-stone-800',
                        'focus:border-amber-600 focus:ring-1 focus:ring-amber-600 text-stone-800 dark:text-stone-200'
                      )}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs text-stone-500 dark:text-stone-400">
                      {customPromptInput.length} characters
                    </span>
                    <div className="flex items-center gap-2">
                      {promptSavedNotification && (
                        <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium animate-in fade-in">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Saved!
                        </span>
                      )}
                      <button
                        onClick={handleSaveSystemPrompt}
                        className="px-4 py-2 rounded-xl text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white shadow-sm transition-colors"
                      >
                        Save System Prompt
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: DATA & BACKUP */}
            {activeTab === 'data' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Conversation Backup & Portability
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800/50 space-y-3">
                      <div className="flex items-center gap-2 font-medium text-stone-900 dark:text-stone-100 text-sm">
                        <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Export All Conversations</span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Download all active chats, history, code snippets, and reasoning logs as a single JSON backup.
                      </p>
                      <button
                        onClick={handleExportAll}
                        disabled={chats.length === 0}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200 disabled:opacity-40 transition-colors shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export ({chats.length} chats)</span>
                      </button>
                    </div>

                    <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800/50 space-y-3">
                      <div className="flex items-center gap-2 font-medium text-stone-900 dark:text-stone-100 text-sm">
                        <Upload className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Import Backup</span>
                      </div>
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        Restore conversations from a previously exported ABHYNEX Ai JSON format file.
                      </p>
                      <input
                        type="file"
                        ref={fileInputRef}
                        accept=".json"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors shadow-sm"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Select JSON File</span>
                      </button>
                    </div>
                  </div>

                  {importStatus && (
                    <div
                      className={cn(
                        'p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border',
                        importStatus.type === 'success'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20'
                      )}
                    >
                      {importStatus.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{importStatus.message}</span>
                    </div>
                  )}
                </div>

                <div className="space-y-4 pt-4 border-t border-stone-200 dark:border-stone-800">
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                    Danger Zone
                  </h3>

                  <div className="space-y-3">
                    {/* Clear Chat History */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-950/60 bg-rose-500/5">
                      <div>
                        <div className="font-medium text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                          Clear Conversation History
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          Deletes all stored chat threads permanently from this browser.
                        </div>
                      </div>

                      {confirmClearChats ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              clearChats();
                              setConfirmClearChats(false);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                          >
                            Yes, Clear All
                          </button>
                          <button
                            onClick={() => setConfirmClearChats(false)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmClearChats(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Clear Conversations</span>
                        </button>
                      )}
                    </div>

                    {/* Reset Application Settings */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-rose-200 dark:border-rose-950/60 bg-rose-500/5">
                      <div>
                        <div className="font-medium text-xs sm:text-sm text-stone-900 dark:text-stone-100">
                          Reset All Settings & Keys
                        </div>
                        <div className="text-xs text-stone-500 dark:text-stone-400">
                          Removes all configured API keys, resets prompt, theme, and options to default.
                        </div>
                      </div>

                      {confirmResetAll ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              resetSettings();
                              setConfirmResetAll(false);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                          >
                            Reset Everything
                          </button>
                          <button
                            onClick={() => setConfirmResetAll(false)}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmResetAll(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-rose-600 dark:text-rose-400 border border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Reset Settings</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: ABOUT & SYSTEM INFO */}
            {activeTab === 'about' && (
              <div className="space-y-6 animate-in fade-in duration-200">
                <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-500/10 via-stone-100 to-stone-200/50 dark:from-amber-950/20 dark:via-stone-900 dark:to-stone-950 border border-amber-500/20 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold text-lg shadow-md">
                      A
                    </div>
                    <div>
                      <h3 className="text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
                        ABHYNEX Ai
                      </h3>
                      <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
                        Next-Gen Multi-Provider Intelligence Engine v1.0.0
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                    ABHYNEX Ai combines ultra-fast inference (Groq speed targeted at 20 tokens vs GPT 120 baseline),
                    high-precision mathematical reasoning with LaTeX rendering, and deep software coding capabilities into a
                    unified, warm reading interface inspired by Gemini and Claude.
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                    <div className="p-3 rounded-xl bg-white/60 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 text-center">
                      <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">Groq Target</div>
                      <div className="text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">20 ms / tok</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/60 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 text-center">
                      <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">GPT Benchmark</div>
                      <div className="text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5">120 ms / tok</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/60 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 text-center">
                      <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">Math Engine</div>
                      <div className="text-base font-bold text-blue-600 dark:text-blue-400 mt-0.5">KaTeX Math</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/60 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700/60 text-center">
                      <div className="text-xs text-stone-500 dark:text-stone-400 font-medium">Search Tools</div>
                      <div className="text-base font-bold text-purple-600 dark:text-purple-400 mt-0.5">Tavily & Exa</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    System Architecture & Backend API Notice
                  </h4>
                  <div className="p-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-800/40 text-xs text-stone-600 dark:text-stone-300 space-y-2">
                    <p>
                      ABHYNEX Ai is built with Next.js App Router, React 18, TypeScript, PrismJS syntax highlighting, and KaTeX math parsing.
                    </p>
                    <p className="text-stone-500 dark:text-stone-400 italic">
                      Replies are demo replies produced by local JavaScript when no API keys are provided. To connect real AI provider models,
                      enter your API key in the API Providers tab above.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between px-6 py-3.5 border-t border-stone-200 dark:border-stone-800 bg-stone-100/60 dark:bg-stone-900/90 text-xs text-stone-500 dark:text-stone-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>ABHYNEX Ai Ready</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium bg-amber-600 hover:bg-amber-700 text-white transition-colors shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
