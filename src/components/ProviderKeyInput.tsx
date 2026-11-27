import React, { useState, useCallback } from 'react';
import {
  Key,
  Check,
  X,
  Eye,
  EyeOff,
  Loader2,
  ExternalLink,
  AlertCircle,
  Trash2,
  Zap,
  Sparkles,
  Search,
  Cpu,
  Globe,
  Wrench,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type { Provider, ProviderId, APIKeyStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface TestKeyResult {
  success: boolean;
  message?: string;
  latency?: number;
}

export interface ProviderKeyInputProps {
  /** Provider configuration object or minimal info */
  provider: Provider | { id: ProviderId; name: string; description?: string; getApiKeyUrl?: string; keyPlaceholder?: string };
  /** Current API key value */
  value: string;
  /** Callback fired when key text changes */
  onChange: (value: string) => void;
  /** Callback fired to test key against provider API */
  onTest?: (providerId: ProviderId, key: string) => Promise<TestKeyResult | boolean>;
  /** Callback fired when key is saved */
  onSave?: (providerId: ProviderId, key: string) => void;
  /** Callback fired when key is cleared/deleted */
  onClear?: () => void;
  /** Status of the current key validation */
  status?: APIKeyStatus | 'idle' | 'testing' | 'valid' | 'invalid';
  /** External error message string if validation failed */
  errorMessage?: string;
  /** Custom wrapper CSS class */
  className?: string;
  /** Auto-focus the input element on render */
  autoFocus?: boolean;
}

/**
 * Returns provider-specific icon component with themed color scheme.
 */
function getProviderIcon(providerId: ProviderId, className = 'w-5 h-5') {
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
      return <Key className={cn('text-stone-500 dark:text-stone-400', className)} />;
  }
}

/**
 * Default external developer key dashboard links if not provided.
 */
function getProviderKeyUrl(providerId: ProviderId): string {
  switch (providerId) {
    case 'gemini':
      return 'https://aistudio.google.com/app/apikey';
    case 'groq':
      return 'https://console.groq.com/keys';
    case 'openrouter':
      return 'https://openrouter.ai/keys';
    case 'deepseek':
      return 'https://platform.deepseek.com/api_keys';
    case 'exa':
      return 'https://dashboard.exa.ai/api-keys';
    case 'tavily':
      return 'https://app.tavily.com/home';
    default:
      return '#';
  }
}

/**
 * Default placeholder strings per provider format.
 */
function getProviderPlaceholder(providerId: ProviderId): string {
  switch (providerId) {
    case 'gemini':
      return 'AIzaSy...';
    case 'groq':
      return 'gsk_...';
    case 'openrouter':
      return 'sk-or-v1-...';
    case 'deepseek':
      return 'sk-...';
    case 'exa':
      return 'exa-...';
    case 'tavily':
      return 'tvly-...';
    default:
      return 'Enter API key...';
  }
}

/**
 * Reusable Provider Key Input component with show/hide password toggle,
 * live testing verification action, status indicators, and key acquisition link.
 */
export function ProviderKeyInput({
  provider,
  value,
  onChange,
  onTest,
  onSave,
  onClear,
  status = 'idle',
  errorMessage,
  className,
  autoFocus = false,
}: ProviderKeyInputProps) {
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message?: string; latency?: number } | null>(null);

  const providerId = provider.id;
  const providerName = provider.name;
  const description = 'description' in provider ? provider.description : undefined;
  const getKeyUrl = ('getApiKeyUrl' in provider && provider.getApiKeyUrl) ? provider.getApiKeyUrl : getProviderKeyUrl(providerId);
  const placeholder = ('keyPlaceholder' in provider && provider.keyPlaceholder) ? provider.keyPlaceholder : getProviderPlaceholder(providerId);

  const effectiveStatus = isTesting ? 'testing' : (status !== 'idle' ? status : (testResult ? (testResult.success ? 'valid' : 'invalid') : 'idle'));

  const handleTest = useCallback(async () => {
    if (!value.trim() || isTesting) return;

    setIsTesting(true);
    setTestResult(null);

    try {
      if (onTest) {
        const res = await onTest(providerId, value.trim());
        if (typeof res === 'boolean') {
          setTestResult({
            success: res,
            message: res ? 'API key is valid and working.' : 'Invalid API key or authentication failed.',
          });
        } else {
          setTestResult(res);
        }
      } else {
        // Fallback live call to /api/test-key endpoint
        const response = await fetch('/api/test-key', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ providerId, apiKey: value.trim() }),
        });
        const data = await response.json();
        if (response.ok && data.valid) {
          setTestResult({
            success: true,
            message: `Key valid (${data.latency || 120}ms)`,
            latency: data.latency,
          });
          if (onSave) onSave(providerId, value.trim());
        } else {
          setTestResult({
            success: false,
            message: data.error || 'API Key verification failed.',
          });
        }
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || 'Network error while testing key.',
      });
    } finally {
      setIsTesting(false);
    }
  }, [providerId, value, isTesting, onTest, onSave]);

  const handleClear = useCallback(() => {
    onChange('');
    setTestResult(null);
    if (onClear) onClear();
  }, [onChange, onClear]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
    if (testResult) setTestResult(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && value.trim()) {
      e.preventDefault();
      handleTest();
    }
  };

  return (
    <div
      className={cn(
        'p-4 rounded-xl transition-all duration-200',
        'bg-stone-50/80 dark:bg-stone-900/60',
        'border border-stone-200/80 dark:border-stone-800',
        'hover:border-stone-300 dark:hover:border-stone-700',
        className
      )}
    >
      {/* Provider Header Info */}
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-lg bg-white dark:bg-stone-800 border border-stone-200/60 dark:border-stone-700/60 shadow-sm shrink-0">
            {getProviderIcon(providerId)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate">
                {providerName}
              </h3>
              {effectiveStatus === 'valid' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  Active
                </span>
              )}
            </div>
            {description && (
              <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Get API Key External Link */}
        {getKeyUrl && getKeyUrl !== '#' && (
          <a
            href={getKeyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-terracotta-600 hover:text-terracotta-700 dark:text-terracotta-400 dark:hover:text-terracotta-300 transition-colors shrink-0"
            title={`Get ${providerName} API key`}
          >
            Get Key
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Input Group */}
      <div className="space-y-2">
        <div className="relative flex items-center">
          <input
            type={showKey ? 'text' : 'password'}
            value={value}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoFocus={autoFocus}
            spellCheck={false}
            autoComplete="off"
            className={cn(
              'w-full pl-3.5 pr-24 py-2 text-xs font-mono rounded-lg transition-all',
              'bg-white dark:bg-stone-950',
              'border text-stone-900 dark:text-stone-100',
              'placeholder:text-stone-400 dark:placeholder:text-stone-600',
              'focus:outline-none focus:ring-2 focus:ring-terracotta-500/20 focus:border-terracotta-500',
              effectiveStatus === 'valid'
                ? 'border-emerald-500/60 dark:border-emerald-600/60'
                : effectiveStatus === 'invalid'
                ? 'border-rose-500/60 dark:border-rose-600/60'
                : 'border-stone-300 dark:border-stone-700'
            )}
          />

          {/* Input Right Control Buttons */}
          <div className="absolute right-1.5 flex items-center gap-1">
            {value && (
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                aria-label={showKey ? 'Hide key' : 'Show key'}
                className="p-1 rounded text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition-colors"
                title={showKey ? 'Hide key' : 'Show key'}
              >
                {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            )}

            {value && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear API key"
                className="p-1 rounded text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
                title="Clear key"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Test Action Button */}
            <button
              type="button"
              onClick={handleTest}
              disabled={!value.trim() || isTesting}
              className={cn(
                'inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-all shadow-sm',
                'disabled:opacity-40 disabled:cursor-not-allowed',
                effectiveStatus === 'valid'
                  ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200 dark:hover:bg-emerald-900'
                  : 'bg-stone-900 dark:bg-stone-100 text-stone-100 dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200'
              )}
            >
              {isTesting ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Testing</span>
                </>
              ) : effectiveStatus === 'valid' ? (
                <>
                  <RefreshCw className="w-3 h-3" />
                  <span>Re-test</span>
                </>
              ) : (
                <span>Test</span>
              )}
            </button>
          </div>
        </div>

        {/* Validation Status & Message Display */}
        {(testResult || errorMessage || effectiveStatus === 'invalid' || effectiveStatus === 'valid') && (
          <div className="pt-0.5">
            {isTesting && (
              <div className="flex items-center gap-1.5 text-xs text-stone-500 dark:text-stone-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-terracotta-500" />
                <span>Verifying key authenticity with {providerName}...</span>
              </div>
            )}

            {!isTesting && testResult?.success && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{testResult.message || 'Key verified successfully.'}</span>
                {testResult.latency && (
                  <span className="text-[10px] text-stone-400 dark:text-stone-500 font-normal">
                    ({testResult.latency}ms response)
                  </span>
                )}
              </div>
            )}

            {!isTesting && (testResult?.success === false || errorMessage) && (
              <div className="flex items-start gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                <XCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <span>{testResult?.message || errorMessage || 'Invalid API Key. Please check and try again.'}</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
