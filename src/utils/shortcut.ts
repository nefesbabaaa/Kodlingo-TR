export function normalizeShortcutUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Geçersiz uygulama bağlantısı.');
  }

  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('Yalnızca http veya https bağlantıları desteklenir.');
  }

  return `${parsed.origin}/`;
}
