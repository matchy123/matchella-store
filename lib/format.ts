// Formats a number as Kenyan shillings, e.g. 3500 -> "KES 3,500"
export function formatKES(amount: number | string | undefined | null): string {
  const value = Number(amount ?? 0);
  return `KES ${value.toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;
}

// "pajama-sets" -> "Pajama Sets"
export function titleFromSlug(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}
