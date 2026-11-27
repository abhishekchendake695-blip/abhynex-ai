import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { PROVIDERS } from '@/lib/constants';
import type { ProviderId, Mode, Model, Provider } from '@/lib/types';
import { useSettingsStore } from '@/lib/settings-store';
import { cn } from '@/lib/utils';
import {
  ChevronDown,
  Check,
  Search,
  Zap,
  Sparkles,
  Brain,
  Code,
  Key,
  Globe,
  Cpu,
  Wrench,
  AlertTriangle,
  Layers,
  Sparkle,
} from 'lucide-react';

export interface ModelSelectorProps {
  value?: {
    providerId: ProviderId;
    modelId: string;
  };
  providerId?: ProviderId;
  modelId?: string;
  onChange?: (providerId: ProviderId, modelId: string) => void;
  onSelect?: (providerId: ProviderId, modelId: string) => void;
  mode?: Mode;
  className?: string;
  disabled?: boolean;
}

/**
 * Renders an icon corresponding to the AI provider.
 */
function ProviderIcon({ providerId, className = 'w-4 h-4' }: { providerId: ProviderId; className?: string }) {
  switch (providerId) {
    case 'gemini':
      return <Sparkles className={cn('text-amber-500 dark:text-amber-400', className)} />;
    case 'groq':
      return <Zap className={cn('text-emerald-500 dark:text-emerald-400', className)} />;
    case 'deepseek':
      return <Cpu className={cn('text-blue-500 dark:text-blue-400', className)} />;
    case 'openrouter':
      return <Globe className={cn('text-purple-500 dark:text-purple-400', className)} />;
    case 'exa':
      return <Search className={cn('text-orange-500 dark:text-orange-400', className)} />;
    case 'tavily':
      return <Wrench className={cn('text-cyan-500 dark:text-cyan-400', className)} />;
    default:
      return <Layers className={cn('text-stone-500 dark:text-stone-400', className)} />;
  }
}

/**
 * Returns badge label and style for specific model attributes or mode match.
 */
function ModelBadges({ model, mode }: { model: Model; mode?: Mode }) {
  const isRecommendedForMode =
    (mode === 'coding' && (model.supportsCoding || model.id.includes('coder') || model.id.includes('code'))) ||
    (mode === 'reasoning' && (model.supportsReasoning || model.id.includes('r1') || model.id.includes('thinking'))) ||
    (mode === 'default' && model.isFast);

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {isRecommendedForMode && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium tracking-tight rounded bg-terracotta-100 text-terracotta-800 dark:bg-terracotta-950/60 dark:text-terracotta-300 border border-terracotta-200 dark:border-terracotta-800">
          <Sparkle className="w-2.5 h-2.5" />
          Recommended
        </span>
      )}
      {model.isFast && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40">
          <Zap className="w-2.5 h-2.5" />
          Ultra Fast
        </span>
      )}
      {model.supportsReasoning && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200/60 dark:border-purple-800/40">
          <Brain className="w-2.5 h-2.5" />
          Reasoning
        </span>
      )}
      {model.supportsCoding && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-200/60 dark:border-blue-800/40">
          <Code className="w-2.5 h-2.5" />
          Code
        </span>
      )}
      {model.supportsFunctionCalling && (
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300 border border-stone-200 dark:border-stone-700">
          Tools
        </span>
      )}
    </div>
  );
}

export function ModelSelector({
  value,
  providerId: directProviderId,
  modelId: directModelId,
  onChange,
  onSelect,
  mode = 'default',
  className,
  disabled = false,
}: ModelSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { apiKeys } = useSettingsStore();

  // Resolve current provider and model from props flexible format
  const currentProviderId: ProviderId =
    value?.providerId ?? directProviderId ?? PROVIDERS[0].id;
  const currentModelId: string =
    value?.modelId ?? directModelId ?? PROVIDERS[0].models[0]?.id ?? '';

  // Find active provider and model objects
  const selectedProvider = useMemo(
    () => PROVIDERS.find((p) => p.id === currentProviderId) ?? PROVIDERS[0],
    [currentProviderId]
  );

  const selectedModel = useMemo(
    () =>
      selectedProvider.models.find((m) => m.id === currentModelId) ??
      selectedProvider.models[0] ?? {
        id: currentModelId,
        name: currentModelId,
        providerId: currentProviderId,
      },
    [selectedProvider, currentModelId, currentProviderId]
  );

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSelection = useCallback(
    (provId: ProviderId, modId: string) => {
      if (onChange) onChange(provId, modId);
      if (onSelect) onSelect(provId, modId);
      setIsOpen(false);
    },
    [onChange, onSelect]
  );

  // Filter providers and models by search query
  const filteredProviders = useMemo(() => {
    if (!searchQuery.trim()) return PROVIDERS;

    const query = searchQuery.toLowerCase().trim();
    return PROVIDERS.map((provider) => {
      const matchesProvider = provider.name.toLowerCase().includes(query);
      const matchingModels = provider.models.filter(
        (m) =>
          m.name.toLowerCase().includes(query) ||
          m.id.toLowerCase().includes(query) ||
          (m.description && m.description.toLowerCase().includes(query))
      );

      if (matchesProvider) {
        return provider;
      }
      return {
        ...provider,
        models: matchingModels,
      };
    }).filter((provider) => provider.models.length > 0);
  }, [searchQuery]);

  const currentHasKey = Boolean(apiKeys[currentProviderId]?.trim());

  return (
    <div ref={containerRef} className={cn('relative inline-block text-left', className)}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        disabled={disabled}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        className={cn(
          'group flex items-center justify-between gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 border shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-terracotta-500/40',
          isOpen
            ? 'bg-warm-100 border-stone-300 dark:bg-charcoal-800 dark:border-stone-700 shadow'
            : 'bg-warm-50/80 hover:bg-warm-100/90 border-stone-200/80 dark:bg-charcoal-900/80 dark:hover:bg-charcoal-800 dark:border-stone-800',
          disabled && 'opacity-50 cursor-not-allowed'
        )}
      >
        <div className="flex items-center gap-2 min-w-0 max-w-[200px] sm:max-w-[280px]">
          <ProviderIcon providerId={selectedProvider.id} className="w-4 h-4 shrink-0" />
          <span className="truncate font-sans font-medium text-stone-800 dark:text-stone-200">
            {selectedModel.name}
          </span>
          <span className="hidden sm:inline-block text-[11px] font-normal text-stone-400 dark:text-stone-500 shrink-0">
            ({selectedProvider.name})
          </span>
          {!currentHasKey && (
            <span
              title="API key missing for this provider"
              className="inline-flex items-center text-amber-500 shrink-0"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-stone-400 dark:text-stone-500 transition-transform duration-200 shrink-0',
            isOpen && 'rotate-180 text-terracotta-600 dark:text-terracotta-400'
          )}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          tabIndex={-1}
          className="absolute top-full left-0 mt-1.5 w-[310px] sm:w-[380px] max-h-[480px] z-50 flex flex-col rounded-2xl bg-warm-50/95 dark:bg-charcoal-900/95 backdrop-blur-md border border-stone-200 dark:border-stone-800 shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150"
        >
          {/* Header with Search */}
          <div className="p-2.5 border-b border-stone-200/60 dark:border-stone-800/80 bg-warm-100/40 dark:bg-charcoal-800/40">
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 w-3.5 h-3.5 text-stone-400 dark:text-stone-500 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search models or providers..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-warm-50 dark:bg-charcoal-950 border border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-200 placeholder-stone-400 dark:placeholder-stone-500 focus:outline-none focus:ring-1 focus:ring-terracotta-500"
              />
            </div>
          </div>

          {/* List of Providers & Models */}
          <div className="flex-1 overflow-y-auto p-2 space-y-3 custom-scrollbar">
            {filteredProviders.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-400 dark:text-stone-500">
                No models match &quot;{searchQuery}&quot;
              </div>
            ) : (
              filteredProviders.map((provider: Provider) => {
                const hasKey = Boolean(apiKeys[provider.id]?.trim());

                return (
                  <div key={provider.id} className="space-y-1">
                    {/* Provider Group Header */}
                    <div className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider">
                      <div className="flex items-center gap-1.5">
                        <ProviderIcon providerId={provider.id} className="w-3.5 h-3.5" />
                        <span>{provider.name}</span>
                      </div>
                      {!hasKey && (
                        <span className="flex items-center gap-1 text-[10px] font-normal text-amber-600 dark:text-amber-400 lowercase italic">
                          <Key className="w-3 h-3" /> key required
                        </span>
                      )}
                    </div>

                    {/* Model Items */}
                    <div className="space-y-0.5">
                      {provider.models.map((model: Model) => {
                        const isSelected =
                          provider.id === currentProviderId && model.id === currentModelId;

                        return (
                          <button
                            key={model.id}
                            type="button"
                            onClick={() => handleSelection(provider.id, model.id)}
                            className={cn(
                              'w-full flex items-start justify-between p-2 rounded-xl text-left transition-all duration-150 border',
                              isSelected
                                ? 'bg-terracotta-50/80 dark:bg-terracotta-950/30 border-terracotta-200 dark:border-terracotta-900/50 text-terracotta-950 dark:text-terracotta-100'
                                : 'bg-transparent border-transparent hover:bg-warm-100/70 dark:hover:bg-charcoal-800/60 text-stone-700 dark:text-stone-300'
                            )}
                          >
                            <div className="space-y-0.5 min-w-0 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-medium text-xs truncate">{model.name}</span>
                                {isSelected && (
                                  <Check className="w-3.5 h-3.5 text-terracotta-600 dark:text-terracotta-400 shrink-0" />
                                )}
                              </div>
                              {model.description && (
                                <p className="text-[11px] text-stone-500 dark:text-stone-400 line-clamp-1 leading-tight">
                                  {model.description}
                                </p>
                              )}
                              <ModelBadges model={model} mode={mode} />
                            </div>

                            <span className="text-[10px] font-mono text-stone-400 dark:text-stone-500 shrink-0 mt-0.5">
                              {model.contextLength
                                ? `${Math.round(model.contextLength / 1000)}k`
                                : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Status Hint */}
          <div className="p-2 border-t border-stone-200/60 dark:border-stone-800/80 bg-warm-100/30 dark:bg-charcoal-900/60 flex items-center justify-between text-[11px] text-stone-500 dark:text-stone-400">
            <span className="truncate">Active mode: <strong className="capitalize text-stone-700 dark:text-stone-300">{mode}</strong></span>
            <span className="text-[10px] text-stone-400 dark:text-stone-500">ABHYNEX Engine</span>
          </div>
        </div>
      )}
    </div>
  );
}
