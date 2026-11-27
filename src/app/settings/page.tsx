'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  Key,
  CheckCircle,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Download,
  Upload,
  Sun,
  Moon,
  Monitor,
  Brain,
  Zap,
  Globe,
  Code,
  Search,
  TestTube,
  Save,
  X,
  ChevronDown,
  ChevronUp,
  Info,
  Link,
  ExternalLink,
} from 'lucide-react';
import { useSettingsStore } from '@/lib/settings-store';
import { useChatStore } from '@/lib/chat-store';
import { getAllProviders, getModelsForProvider, validateProviderKey } from '@/lib/providers';
import { PROVIDERS, MODEL_DEFAULTS } from '@/lib/constants';
import { ProviderKeyInput } from '@/components/ProviderKeyInput';
import { ModeToggle } from '@/components/ModeToggle';
import { ModelSelector } from '@/components/ModelSelector';
import { cn } from '@/lib/utils';

type Theme = 'light' | 'dark' | 'system';

const THEME_OPTIONS: { value: Theme; label: string; icon: React.ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <Sun size={18} /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={18} /> },
  { value: 'system', label: 'System', icon: <Monitor size={18} /> },
];

const PROVIDER_ICONS: Record<string, React.ReactNode> = {
  gemini: <Brain size={20} className="text-abhynex-terracotta-500" />,
  groq: <Zap size={20} className="text-green-500" />,
  openrouter: <Globe size={20} className="text-blue-500" />,
  deepseek: <Code size={20} className="text-purple-500" />,
  exa: <Search size={20} className="text-orange-500" />,
  tavily: <TestTube size={20} className="text-cyan-500" />,
};

const PROVIDER_DESCRIPTIONS: Record<string, string> = {
  gemini: 'Google\'s multimodal AI models with strong reasoning and coding capabilities.',
  groq: 'Ultra-fast inference for open-source models. Optimized for speed.',
  openrouter: 'Access to 100+ models from multiple providers through a single API.',
  deepseek: 'Specialized in coding and mathematical reasoning tasks.',
  exa: 'Web search and research with neural retrieval capabilities.',
  tavily: 'Real-time web search optimized for AI agents and function calling.',
};

export default function SettingsPage() {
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

  const { exportChat, importChats, clearChats, chats } = useChatStore();

  const [testingProvider, setTestingProvider] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string; latency?: number }>>({});
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [exportFormat, setExportFormat] = useState<'json' | 'markdown' | 'pdf'>('json');
  const [exportChatId, setExportChatId] = useState<string | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<{ count: number; chats: string[] } | null>(null);
  const [showImportConfirm, setShowImportConfirm] = useState(false);
  const [expandedProviders, setExpandedProviders] = useState<Set<string>>(new Set());
  const [userName, setUserName] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [selectedModels, setSelectedModels] = useState<Record<string, string>>({});

  useEffect(() => {
    const savedName = localStorage.getItem('abhynex-user-name');
    if (savedName) setUserName(savedName);

    const savedPrompt = localStorage.getItem('abhynex-system-prompt');
    if (savedPrompt) setSystemPrompt(savedPrompt);
    else setSystemPrompt(PROVIDERS[0]?.systemPrompt || '');

    const savedModels = localStorage.getItem('abhynex-selected-models');
    if (savedModels) {
      try {
        setSelectedModels(JSON.parse(savedModels));
      } catch {
        setSelectedModels(MODEL_DEFAULTS);
      }
    } else {
      setSelectedModels(MODEL_DEFAULTS);
    }
  }, []);

  const handleThemeChange = useCallback((newTheme: Theme) => {
    setTheme(newTheme);
    localStorage.setItem('abhynex-theme', newTheme);
  }, [setTheme]);

  const handleUserNameChange = useCallback((name: string) => {
    setUserName(name);
    localStorage.setItem('abhynex-user-name', name);
  }, []);

  const handleSystemPromptChange = useCallback((prompt: string) => {
    setSystemPrompt(prompt);
    localStorage.setItem('abhynex-system-prompt', prompt);
  }, []);

  const handleModelChange = useCallback((providerId: string, modelId: string) => {
    const newModels = { ...selectedModels, [providerId]: modelId };
    setSelectedModels(newModels);
    localStorage.setItem('abhynex-selected-models', JSON.stringify(newModels));
  }, [selectedModels]);

  const toggleProvider = useCallback((providerId: string) => {
    setExpandedProviders(prev => {
      const next = new Set(prev);
      if (next.has(providerId)) next.delete(providerId);
      else next.add(providerId);
      return next;
    });
  }, []);

  const handleTestKey = useCallback(async (providerId: string, key: string) => {
    if (!key.trim()) return;

    setTestingProvider(providerId);
    setTestResults(prev => ({ ...prev, [providerId]: { success: false, message: 'Testing...' } }));

    try {
      const result = await validateProviderKey(providerId, key);
      setTestResults(prev => ({
        ...prev,
        [providerId]: {
          success: result.valid,
          message: result.message,
          latency: result.latency,
        },
      }));

      if (result.valid) {
        setValidated(providerId, true);
      }
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        [providerId]: {
          success: false,
          message: error instanceof Error ? error.message : 'Test failed',
        },
      }));
      setValidated(providerId, false);
    } finally {
      setTestingProvider(null);
    }
  }, [setValidated]);

  const handleSaveKey = useCallback((providerId: string, key: string) => {
    if (key.trim()) {
      setApiKey(providerId, key);
      setValidated(providerId, false);
      setTestResults(prev => ({ ...prev, [providerId]: { success: false, message: '' } }));
    } else {
      removeApiKey(providerId);
      setValidated(providerId, false);
      setTestResults(prev => ({ ...prev, [providerId]: { success: false, message: '' } }));
    }
  }, [setApiKey, removeApiKey, setValidated]);

  const handleExport = useCallback(async () => {
    if (!exportChatId) return;

    try {
      const data = exportChat(exportChatId, exportFormat);
      const chat = chats.find(c => c.id === exportChatId);
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `abhynex-${chat?.title?.toLowerCase().replace(/\s+/g, '-') || 'chat'}-${timestamp}.${exportFormat}`;

      const blob = new Blob([data], {
        type: exportFormat === 'json' ? 'application/json' : exportFormat === 'markdown' ? 'text/markdown' : 'application/pdf',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setShowExportDialog(false);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    }
  }, [exportChatId, exportFormat, exportChat, chats]);

  const handleImportFile = useCallback((file: File) => {
    setImportFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsed = JSON.parse(content);
        const chatList = Array.isArray(parsed) ? parsed : parsed.chats || [parsed];
        setImportPreview({
          count: chatList.length,
          chats: chatList.map((c: any) => c.title || 'Untitled').slice(0, 10),
        });
        setShowImportConfirm(true);
      } catch {
        alert('Invalid file format. Please select a valid JSON export file.');
      }
    };
    reader.readAsText(file);
  }, []);

  const handleImportConfirm = useCallback(() => {
    if (!importFile) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        importChats(content);
        setShowImportConfirm(false);
        setImportFile(null);
        setImportPreview(null);
      } catch {
        alert('Import failed. Please check the file format.');
      }
    };
    reader.readAsText(importFile);
  }, [importFile, importChats]);

  const handleClearAllChats = useCallback(() => {
    if (confirm('Are you sure you want to delete all conversations? This cannot be undone.')) {
      clearChats();
    }
  }, [clearChats]);

  const providers = getAllProviders();

  return (
    <div className="abhynex-settings-page min-h-screen bg-abhynex-surface-light dark:bg-abhynex-surface-dark">
      <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Settings className="text-abhynex-terracotta-500" size={28} />
            <h1 className="text-3xl font-serif font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark">
              Settings
            </h1>
          </div>
          <p className="text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark">
            Manage API keys, preferences, and data
          </p>
        </header>

        <div className="space-y-6">
          {/* Profile Section */}
          <section className="abhynex-card bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6">
            <h2 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark mb-4 flex items-center gap-2">
              <Brain className="text-abhynex-terracotta-500" size={20} />
              Profile
            </h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="user-name" className="block text-sm font-medium text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-1">
                  Display Name
                </label>
                <input
                  id="user-name"
                  type="text"
                  value={userName}
                  onChange={(e) => handleUserNameChange(e.target.value)}
                  placeholder="Friend"
                  className="w-full px-4 py-3 bg-abhynex-surface-light dark:bg-abhynex-surface-dark border border-abhynex-border-light dark:border-abhynex-border-dark rounded-xl text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark placeholder-abhynex-text-muted-light dark:placeholder-abhynex-text-muted-dark focus:outline-none focus:ring-2 focus:ring-abhynex-terracotta-500 focus:border-transparent transition-all"
                />
                <p className="mt-1 text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">
                  Used in greetings and empty states
                </p>
              </div>

              <div>
                <label htmlFor="system-prompt" className="block text-sm font-medium text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-1">
                  System Prompt
                </label>
                <textarea
                  id="system-prompt"
                  value={systemPrompt}
                  onChange={(e) => handleSystemPromptChange(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-3 bg-abhynex-surface-light dark:bg-abhynex-surface-dark border border-abhynex-border-light dark:border-abhynex-border-dark rounded-xl text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark placeholder-abhynex-text-muted-light dark:placeholder-abhynex-text-muted-dark focus:outline-none focus:ring-2 focus:ring-abhynex-terracotta-500 focus:border-transparent transition-all font-mono text-sm resize-y min-h-[100px]"
                  placeholder="Enter custom system prompt..."
                />
                <p className="mt-1 text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">
                  Applied to all new conversations. Leave empty for default.
                </p>
              </div>
            </div>
          </section>

          {/* Theme Section */}
          <section className="abhynex-card bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6">
            <h2 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark mb-4 flex items-center gap-2">
              <Sun className="text-abhynex-terracotta-500" size={20} />
              Appearance
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {THEME_OPTIONS.map(({ value, label, icon }) => (
                <button
                  key={value}
                  onClick={() => handleThemeChange(value)}
                  className={cn(
                    'relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all',
                    theme === value
                      ? 'border-abhynex-terracotta-500 bg-abhynex-terracotta-50 dark:bg-abhynex-terracotta-950/30'
                      : 'border-abhynex-border-light dark:border-abhynex-border-dark hover:border-abhynex-terracotta-300 dark:hover:border-abhynex-terracotta-700'
                  )}
                >
                  <div className={cn(
                    'p-3 rounded-lg',
                    theme === value
                      ? 'bg-abhynex-terracotta-100 dark:bg-abhynex-terracotta-900/50'
                      : 'bg-abhynex-surface-light dark:bg-abhynex-surface-dark'
                  )}>
                    {icon}
                  </div>
                  <span className={cn(
                    'font-medium text-sm',
                    theme === value
                      ? 'text-abhynex-terracotta-700 dark:text-abhynex-terracotta-300'
                      : 'text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark'
                  )}>
                    {label}
                  </span>
                  {theme === value && (
                    <CheckCircle className="absolute top-2 right-2 text-abhynex-terracotta-500" size={16} />
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* API Keys Section */}
          <section className="abhynex-card bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark flex items-center gap-2">
                <Key className="text-abhynex-terracotta-500" size={20} />
                API Keys
              </h2>
              <Info className="text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark" size={18} />
            </div>
            <p className="text-sm text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-6">
              Enter your API keys for each provider. Keys are stored locally in your browser and never sent to our servers.
            </p>

            <div className="space-y-4">
              {providers.map((provider) => {
                const isExpanded = expandedProviders.has(provider.id);
                const key = getKey(provider.id);
                const validated = isValidated(provider.id);
                const testResult = testResults[provider.id];
                const models = getModelsForProvider(provider.id);
                const currentModel = selectedModels[provider.id] || models[0]?.id || '';

                return (
                  <div
                    key={provider.id}
                    className={cn(
                      'rounded-xl border transition-all overflow-hidden',
                      isExpanded
                        ? 'border-abhynex-terracotta-200 dark:border-abhynex-terracotta-800 bg-abhynex-terracotta-50 dark:bg-abhynex-terracotta-950/20'
                        : 'border-abhynex-border-light dark:border-abhynex-border-dark'
                    )}
                  >
                    <button
                      onClick={() => toggleProvider(provider.id)}
                      className="w-full p-4 flex items-center gap-3 text-left"
                    >
                      <div className={cn(
                        'p-2 rounded-lg flex-shrink-0',
                        isExpanded
                          ? 'bg-abhynex-terracotta-100 dark:bg-abhynex-terracotta-900/50'
                          : 'bg-abhynex-surface-light dark:bg-abhynex-surface-dark'
                      )}>
                        {PROVIDER_ICONS[provider.id] || <Key size={20} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark">
                            {provider.name}
                          </h3>
                          {validated && (
                            <CheckCircle className="text-green-500 flex-shrink-0" size={16} />
                          )}
                          {testResult?.success === false && testResult.message && (
                            <AlertCircle className="text-red-500 flex-shrink-0" size={16} />
                          )}
                          {testingProvider === provider.id && (
                            <Loader2 className="text-abhynex-terracotta-500 animate-spin flex-shrink-0" size={16} />
                          )}
                        </div>
                        <p className="text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark mt-0.5 truncate">
                          {PROVIDER_DESCRIPTIONS[provider.id]}
                        </p>
                      </div>
                      <ChevronDown
                        className={cn(
                          'text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark transition-transform',
                          isExpanded && 'rotate-180'
                        )}
                        size={20}
                      />
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-4 border-t border-abhynex-border-light dark:border-abhynex-border-dark animate-slide-down">
                        <div className="space-y-4 mt-4">
                          <ProviderKeyInput
                            provider={provider}
                            value={key}
                            onChange={(newKey) => handleSaveKey(provider.id, newKey)}
                            onTest={() => handleTestKey(provider.id, key)}
                            status={validated ? 'valid' : testResult?.success === false ? 'invalid' : 'unknown'}
                            testing={testingProvider === provider.id}
                            testMessage={testResult?.message}
                            testLatency={testResult?.latency}
                          />

                          {models.length > 0 && (
                            <div>
                              <label className="block text-sm font-medium text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-2">
                                Default Model
                              </label>
                              <ModelSelector
                                value={currentModel}
                                onChange={(modelId) => handleModelChange(provider.id, modelId)}
                                models={models}
                                placeholder="Select default model"
                              />
                            </div>
                          )}

                          {testResult?.message && (
                            <div className={cn(
                              'p-3 rounded-lg text-sm flex items-start gap-2',
                              testResult.success
                                ? 'bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 border border-green-200 dark:border-green-800'
                                : 'bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800'
                            )}>
                              {testResult.success ? (
                                <CheckCircle size={16} className="flex-shrink-0 mt-0.5" />
                              ) : (
                                <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                              )}
                              <div>
                                <p className="font-medium">{testResult.success ? 'Connection successful' : 'Connection failed'}</p>
                                <p className="text-xs opacity-80 mt-0.5">{testResult.message}</p>
                                {testResult.latency && (
                                  <p className="text-xs opacity-60 mt-0.5">Latency: {testResult.latency}ms</p>
                                )}
                              </div>
                            </div>
                          )}

                          <div className="pt-2 border-t border-abhynex-border-light dark:border-abhynex-border-dark">
                            <a
                              href={provider.docsUrl || '#'}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-abhynex-terracotta-600 dark:text-abhynex-terracotta-400 hover:underline flex items-center gap-1"
                            >
                              <ExternalLink size={14} />
                              Get API Key
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Chat Modes Section */}
          <section className="abhynex-card bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6">
            <h2 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark mb-4 flex items-center gap-2">
              <Brain className="text-abhynex-terracotta-500" size={20} />
              Chat Modes
            </h2>
            <p className="text-sm text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-4">
              Configure behavior for different conversation types
            </p>
            <ModeToggle />
          </section>

          {/* Data Management Section */}
          <section className="abhynex-card bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6">
            <h2 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark mb-4 flex items-center gap-2">
              <Download className="text-abhynex-terracotta-500" size={20} />
              Data Management
            </h2>
            <p className="text-sm text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-6">
              Export, import, or clear your conversation history
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <button
                onClick={() => {
                  setExportChatId(chats[0]?.id || null);
                  setShowExportDialog(true);
                }}
                disabled={chats.length === 0}
                className="abhynex-btn p-4 rounded-xl border border-abhynex-border-light dark:border-abhynex-border-dark bg-abhynex-surface-light dark:bg-abhynex-surface-dark hover:border-abhynex-terracotta-300 dark:hover:border-abhynex-terracotta-700 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-abhynex-terracotta-100 dark:bg-abhynex-terracotta-900/50">
                    <Download className="text-abhynex-terracotta-500" size={20} />
                  </div>
                  <div>
                    <h3 className="font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark">
                      Export Conversations
                    </h3>
                    <p className="text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">
                      Save chats as JSON, Markdown, or PDF
                    </p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => {
                  const input = document.createElement('input');
                  input.type = 'file';
                  input.accept = '.json';
                  input.onchange = (e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImportFile(file);
                  };
                  input.click();
                }}
                className="abhynex-btn p-4 rounded-xl border border-abhynex-border-light dark:border-abhynex-border-dark bg-abhynex-surface-light dark:bg-abhynex-surface-dark hover:border-abhynex-terracotta-300 dark:hover:border-abhynex-terracotta-700 transition-all text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/50">
                    <Upload className="text-blue-500" size={20} />
                  </div>
                  <div>
                    <h3 className="font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark">
                      Import Conversations
                    </h3>
                    <p className="text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">
                      Restore from a JSON export file
                    </p>
                  </div>
                </div>
              </button>
            </div>

            <div className="pt-4 border-t border-abhynex-border-light dark:border-abhynex-border-dark">
              <button
                onClick={handleClearAllChats}
                disabled={chats.length === 0}
                className="abhynex-btn w-full sm:w-auto px-4 py-2 rounded-lg border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Trash2 size={18} />
                Clear All Conversations
                <span className="text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">
                  ({chats.length})
                </span>
              </button>
            </div>
          </section>

          {/* About Section */}
          <section className="abhynex-card bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6">
            <h2 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark mb-4 flex items-center gap-2">
              <Info className="text-abhynex-terracotta-500" size={20} />
              About
            </h2>
            <div className="space-y-3 text-sm text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark">
              <div className="flex justify-between">
                <span className="text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">Version</span>
                <span className="font-mono">1.0.0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">Providers</span>
                <span>{providers.length} configured</span>
              </div>
              <div className="flex justify-between">
                <span className="text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">Conversations</span>
                <span>{chats.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">Storage</span>
                <span>Local (browser)</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-abhynex-border-light dark:border-abhynex-border-dark">
              <p className="text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">
                ABHYNEX Ai — Warm Reading Assistant. Built with Next.js, React, and TypeScript.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Export Dialog */}
      {showExportDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => setShowExportDialog(false)}>
          <div className="bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6 w-full max-w-md animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark">Export Conversation</h3>
              <button onClick={() => setShowExportDialog(false)} className="p-1 rounded-lg hover:bg-abhynex-surface-light dark:hover:bg-abhynex-surface-dark transition-colors">
                <X size={20} className="text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-2">
                  Select Conversation
                </label>
                <select
                  value={exportChatId || ''}
                  onChange={(e) => setExportChatId(e.target.value)}
                  className="w-full px-4 py-3 bg-abhynex-surface-light dark:bg-abhynex-surface-dark border border-abhynex-border-light dark:border-abhynex-border-dark rounded-xl text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark focus:outline-none focus:ring-2 focus:ring-abhynex-terracotta-500 focus:border-transparent"
                >
                  <option value="">Choose a conversation...</option>
                  {chats.map((chat) => (
                    <option key={chat.id} value={chat.id}>
                      {chat.title || 'Untitled'} ({chat.messageCount} messages)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark mb-2">
                  Format
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['json', 'markdown', 'pdf'] as const).map((format) => (
                    <button
                      key={format}
                      onClick={() => setExportFormat(format)}
                      className={cn(
                        'p-3 rounded-lg border-2 text-center transition-all',
                        exportFormat === format
                          ? 'border-abhynex-terracotta-500 bg-abhynex-terracotta-50 dark:bg-abhynex-terracotta-950/30'
                          : 'border-abhynex-border-light dark:border-abhynex-border-dark hover:border-abhynex-terracotta-300'
                      )}
                    >
                      <span className="font-medium text-sm text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark capitalize">
                        {format}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowExportDialog(false)}
                  className="flex-1 px-4 py-2 rounded-lg border border-abhynex-border-light dark:border-abhynex-border-dark text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark hover:bg-abhynex-surface-light dark:hover:bg-abhynex-surface-dark transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExport}
                  disabled={!exportChatId}
                  className="flex-1 px-4 py-2 rounded-lg bg-abhynex-terracotta-500 text-white hover:bg-ab-hover:bg-abhynex-terracotta-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Export
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Import Confirm Dialog */}
      {showImportConfirm && importPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={() => { setShowImportConfirm(false); setImportFile(null); setImportPreview(null); }}>
          <div className="bg-abhynex-surface-elevated-light dark:bg-abhynex-surface-elevated-dark rounded-2xl border border-abhynex-border-light dark:border-abhynex-border-dark p-6 w-full max-w-md animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark">Import Conversations</h3>
              <button onClick={() => { setShowImportConfirm(false); setImportFile(null); setImportPreview(null); }} className="p-1 rounded-lg hover:bg-abhynex-surface-light dark:hover:bg-abhynex-surface-dark transition-colors">
                <X size={20} className="text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-abhynex-surface-light dark:bg-abhynex-surface-dark border border-abhynex-border-light dark:border-abhynex-border-dark">
                <p className="font-medium text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark mb-2">
                  Ready to import {importPreview.count} conversation{importPreview.count !== 1 ? 's' : ''}
                </p>
                <ul className="space-y-1 max-h-40 overflow-y-auto">
                  {importPreview.chats.map((title, index) => (
                    <li key={index} className="text-sm text-abhynex-text-secondary-light dark:text-abhynex-text-secondary-dark flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-abhynex-terracotta-500 flex-shrink-0" />
                      {title}{index === importPreview.chats.length - 1 && importPreview.count > 10 ? ` and ${importPreview.count - 10} more...` : ''}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="text-sm text-abhynex-text-muted-light dark:text-abhynex-text-muted-dark">
                This will add these conversations to your history. Existing conversations will not be replaced.
              </p>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setShowImportConfirm(false); setImportFile(null); setImportPreview(null); }}
                  className="flex-1 px-4 py-2 rounded-lg border border-abhynex-border-light dark:border-abhynex-border-dark text-abhynex-text-primary-light dark:text-abhynex-text-primary-dark hover:bg-abhynex-surface-light dark:hover:bg-abhynex-surface-dark transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportConfirm}
                  className="flex-1 px-4 py-2 rounded-lg bg-abhynex-terracotta-500 text-white hover:bg-abhynex-terracotta-600 transition-colors"
                >
                  Import
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes slide-down {
          from { opacity: 0; max-height: 0; }
          to { opacity: 1; max-height: 500px; }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-down {
          animation: slide-down 200ms ease-out forwards;
        }
        .animate-slide-up {
          animation: slide-up 200ms ease-out forwards;
        }
        .abhynex-btn {
          @apply focus:outline-none focus:ring-2 focus:ring-abhynex-terracotta-500 focus:ring-offset-2 focus:ring-offset-abhynex-surface-light dark:focus:ring-offset-abhynex-surface-dark;
        }
        .abhynex-card {
          @apply shadow-sm;
        }
      `}</style>
    </div>
  );
}
