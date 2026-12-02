// Matchella colour names -> swatch hex. Product colours are stored by name.
export const COLOR_SWATCHES: Record<string, string> = {
  Sage: '#9CAF88',
  Butter: '#FFEDA2',
  Espresso: '#3E2723',
  Cream: '#F1E9D8',
  Blush: '#E8B4B0',
  Lilac: '#C8B6DB',
  Sky: '#A9C8E2',
  Navy: '#263A5E',
  Charcoal: '#3F4245',
  Terracotta: '#C46D4E',
};

export function colorHex(name: string | undefined | null): string {
  if (!name) return 'transparent';
  return COLOR_SWATCHES[name] ?? name.toLowerCase();
}
