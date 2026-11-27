import { useEffect, useCallback, useRef } from 'react';

interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
  preventDefault?: boolean;
  stopPropagation?: boolean;
}

interface ParsedShortcut extends KeyboardShortcut {
  normalizedKey: string;
}

type ShortcutHandler = () => void;
type ShortcutsMap = Record<string, ShortcutHandler>;

/**
 * Normalizes a key string to match KeyboardEvent.key values.
 */
function normalizeKey(key: string): string {
  const keyMap: Record<string, string> = {
    cmd: 'Meta',
    command: 'Meta',
    ctrl: 'Control',
    control: 'Control',
    shift: 'Shift',
    alt: 'Alt',
    option: 'Alt',
    space: ' ',
    esc: 'Escape',
    escape: 'Escape',
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    enter: 'Enter',
    return: 'Enter',
    backspace: 'Backspace',
    del: 'Delete',
    delete: 'Delete',
    tab: 'Tab',
    home: 'Home',
    end: 'End',
    pageup: 'PageUp',
    pagedown: 'PageDown',
    ins: 'Insert',
    insert: 'Insert',
    plus: '+',
    minus: '-',
    equals: '=',
    underscore: '_',
  };

  const lower = key.toLowerCase().trim();
  return keyMap[lower] ?? (lower.length === 1 ? lower.toUpperCase() : key);
}

/**
 * Parses a shortcut string like "Cmd+K" or "Ctrl+Shift+P" into a KeyboardShortcut object.
 */
function parseShortcut(shortcut: string): ParsedShortcut {
  const parts = shortcut.split('+').map((p) => p.trim());
  const result: ParsedShortcut = {
    key: '',
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    metaKey: false,
    preventDefault: true,
    stopPropagation: true,
    normalizedKey: '',
  };

  for (const part of parts) {
    const lower = part.toLowerCase();
    switch (lower) {
      case 'cmd':
      case 'command':
      case 'meta':
        result.metaKey = true;
        break;
      case 'ctrl':
      case 'control':
        result.ctrlKey = true;
        break;
      case 'shift':
        result.shiftKey = true;
        break;
      case 'alt':
      case 'option':
        result.altKey = true;
        break;
      default:
        result.key = part;
        result.normalizedKey = normalizeKey(part);
    }
  }

  return result;
}

/**
 * Checks if the current event matches the shortcut.
 */
function matchesShortcut(event: KeyboardEvent, shortcut: ParsedShortcut): boolean {
  // Check modifier keys
  if (shortcut.ctrlKey !== event.ctrlKey) return false;
  if (shortcut.shiftKey !== event.shiftKey) return false;
  if (shortcut.altKey !== event.altKey) return false;
  if (shortcut.metaKey !== event.metaKey) return false;

  // Check the main key
  return event.key === shortcut.normalizedKey;
}

/**
 * Determines if the event target is an input-like element where shortcuts should be ignored.
 */
function isInputTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tagName = target.tagName.toLowerCase();
  const isEditable = target.isContentEditable;

  // Input elements where typing occurs
  const inputTypes = [
    'input',
    'textarea',
    'select',
    'option',
    'optgroup',
  ];

  // Check if it's an input-like element
  if (inputTypes.includes(tagName)) {
    // Allow shortcuts in non-text inputs (checkbox, radio, etc.)
    if (tagName === 'input') {
      const input = target as HTMLInputElement;
      const type = input.type.toLowerCase();
      if (['text', 'search', 'url', 'tel', 'email', 'password', 'number', 'date', 'datetime-local', 'month', 'week', 'time'].includes(type)) {
        return true;
      }
      return false;
    }
    return true;
  }

  // Check for contenteditable
  if (isEditable) return true;

  // Check for elements with data attributes that indicate they should capture shortcuts
  if (target.hasAttribute('data-abhynex-capture-shortcuts')) return true;

  return false;
}

/**
 * Hook for registering global keyboard shortcuts.
 * 
 * @param shortcuts - Record mapping shortcut strings (e.g., "Cmd+K", "Ctrl+Shift+C") to handler functions
 * @param options - Configuration options
 * 
 * @example
 * ```tsx
 * useKeyboardShortcuts({
 *   'Cmd+K': () => openCommandPalette(),
 *   'Cmd+Shift+C': () => toggleSidebar(),
 *   'Escape': () => closeModals(),
 *   'Cmd+Enter': () => sendMessage(),
 * });
 * ```
 */
export function useKeyboardShortcuts(
  shortcuts: ShortcutsMap,
  options: {
    /** Enable/disable all shortcuts */
    enabled?: boolean;
    /** Allow shortcuts even when focused on input elements */
    allowInInputs?: boolean;
    /** Custom target element (default: window) */
    target?: EventTarget | null;
  } = {}
): void {
  const {
    enabled = true,
    allowInInputs = false,
    target = typeof window !== 'undefined' ? window : null,
  } = options;

  // Store parsed shortcuts to avoid re-parsing on every keystroke
  const parsedShortcutsRef = useRef<Map<string, ParsedShortcut>>(new Map());
  const handlersRef = useRef<Map<string, ShortcutHandler>>(new Map());

  // Update refs when shortcuts change
  useEffect(() => {
    parsedShortcutsRef.current.clear();
    handlersRef.current.clear();

    for (const [shortcutStr, handler] of Object.entries(shortcuts)) {
      try {
        const parsed = parseShortcut(shortcutStr);
        parsedShortcutsRef.current.set(shortcutStr, parsed);
        handlersRef.current.set(shortcutStr, handler);
      } catch (error) {
        console.warn(`[useKeyboardShortcuts] Invalid shortcut: "${shortcutStr}"`, error);
      }
    }
  }, [shortcuts]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      // Skip if target is an input element (unless explicitly allowed)
      if (!allowInInputs && isInputTarget(event.target)) {
        return;
      }

      // Check each registered shortcut
      for (const [shortcutStr, parsed] of parsedShortcutsRef.current.entries()) {
        if (matchesShortcut(event, parsed)) {
          const handler = handlersRef.current.get(shortcutStr);
          if (handler) {
            if (parsed.preventDefault) {
              event.preventDefault();
            }
            if (parsed.stopPropagation) {
              event.stopPropagation();
            }
            handler();
            break; // Only trigger the first matching shortcut
          }
        }
      }
    },
    [enabled, allowInInputs]
  );

  useEffect(() => {
    if (!target) return;

    target.addEventListener('keydown', handleKeyDown as EventListener);

    return () => {
      target.removeEventListener('keydown', handleKeyDown as EventListener);
    };
  }, [target, handleKeyDown]);
}

/**
 * Hook for registering a single keyboard shortcut with a more ergonomic API.
 * 
 * @example
 * ```tsx
 * useKeyboardShortcut('Cmd+K', () => openCommandPalette());
 * useKeyboardShortcut('Escape', () => closeModals(), { allowInInputs: true });
 * ```
 */
export function useKeyboardShortcut(
  shortcut: string,
  handler: ShortcutHandler,
  options: {
    enabled?: boolean;
    allowInInputs?: boolean;
    target?: EventTarget | null;
  } = {}
): void {
  useKeyboardShortcuts({ [shortcut]: handler }, options);
}

/**
 * Predefined shortcut categories for common actions.
 * Use these to maintain consistency across the app.
 */
export const SHORTCUTS = {
  // Navigation
  COMMAND_PALETTE: 'Cmd+K',
  TOGGLE_SIDEBAR: 'Cmd+Shift+C',
  TOGGLE_THEME: 'Cmd+Shift+T',
  FOCUS_SEARCH: 'Cmd+Shift+F',
  FOCUS_COMPOSER: 'Cmd+L',

  // Chat actions
  NEW_CHAT: 'Cmd+N',
  SEND_MESSAGE: 'Cmd+Enter',
  SEND_MESSAGE_ALT: 'Ctrl+Enter',
  REGENERATE: 'Cmd+R',
  STOP_STREAMING: 'Escape',
  CLEAR_CHAT: 'Cmd+Shift+X',

  // Model/Mode
  TOGGLE_MODE: 'Cmd+M',
  SWITCH_MODEL: 'Cmd+Shift+M',

  // Settings
  OPEN_SETTINGS: 'Cmd+,',
  EXPORT_CHAT: 'Cmd+E',

  // Editing
  UNDO: 'Cmd+Z',
  REDO: 'Cmd+Shift+Z',
  COPY: 'Cmd+C',
  PASTE: 'Cmd+V',
  SELECT_ALL: 'Cmd+A',

  // View
  ZOOM_IN: 'Cmd+=',
  ZOOM_OUT: 'Cmd+-',
  ZOOM_RESET: 'Cmd+0',
  TOGGLE_FULLSCREEN: 'Cmd+Shift+F',

  // Help
  SHOW_SHORTCUTS: 'Cmd+/',
  SHOW_HELP: 'F1',
} as const;

/**
 * Helper to format a shortcut for display (converts to platform-appropriate notation).
 */
export function formatShortcut(shortcut: string, platform: 'mac' | 'windows' | 'linux' = 'mac'): string {
  const isMac = platform === 'mac';
  const parts = shortcut.split('+').map((p) => p.trim());

  return parts
    .map((part) => {
      const lower = part.toLowerCase();
      if (lower === 'cmd' || lower === 'command' || lower === 'meta') {
        return isMac ? '⌘' : 'Ctrl';
      }
      if (lower === 'ctrl' || lower === 'control') {
        return isMac ? '⌃' : 'Ctrl';
      }
      if (lower === 'shift') {
        return isMac ? '⇧' : 'Shift';
      }
      if (lower === 'alt' || lower === 'option') {
        return isMac ? '⌥' : 'Alt';
      }
      // Format special keys
      const specialKeys: Record<string, string> = {
        enter: '⏎',
        escape: 'Esc',
        space: 'Space',
        arrowup: '↑',
        arrowdown: '↓',
        arrowleft: '←',
        arrowright: '→',
        backspace: '⌫',
        delete: 'Del',
        tab: 'Tab',
        home: 'Home',
        end: 'End',
        pageup: 'PgUp',
        pagedown: 'PgDn',
        insert: 'Ins',
        plus: '+',
        minus: '−',
        equals: '=',
      };
      return specialKeys[lower] ?? part.toUpperCase();
    })
    .join(isMac ? '' : '+');
}

/**
 * Detects the current platform for shortcut formatting.
 */
export function getPlatform(): 'mac' | 'windows' | 'linux' {
  if (typeof navigator === 'undefined') return 'mac';
  const platform = navigator.platform.toLowerCase();
  if (platform.includes('mac')) return 'mac';
  if (platform.includes('win')) return 'windows';
  return 'linux';
}
