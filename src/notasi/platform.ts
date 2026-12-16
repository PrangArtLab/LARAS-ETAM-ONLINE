export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent || '');
}

export function formatShortcutForOS(combo: string): string {
  if (!combo) return '';
  if (!isMacPlatform()) return combo;
  return combo
    .replace(/\bCtrl\+/gi, '⌘')
    .replace(/\bCmd\+/gi, '⌘')
    .replace(/\bAlt\+/gi, '⌥')
    .replace(/\bShift\+/gi, '⇧');
}
