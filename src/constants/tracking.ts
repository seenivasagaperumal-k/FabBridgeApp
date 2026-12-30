export const MANUFACTURING_STAGES = [
  'Order Confirmed',
  'Design/Drawing Review',
  'Raw Material Preparation',
  'Machining/Manufacturing',
  'Quality Inspection',
  'Packing',
  'Ready for Delivery',
  'Delivered',
] as const;

export type ManufacturingStage = (typeof MANUFACTURING_STAGES)[number];

export const STAGE_ICONS: Record<string, string> = {
  'Order Confirmed': '📋',
  'Design/Drawing Review': '📐',
  'Raw Material Preparation': '🧱',
  'Machining/Manufacturing': '⚙️',
  'Quality Inspection': '🔍',
  Packing: '📦',
  'Ready for Delivery': '🚚',
  Delivered: '✅',
};

export function getStageIndex(stageName?: string | null): number {
  if (!stageName) return 0;
  const clean = String(stageName).trim().toLowerCase();
  const idx = MANUFACTURING_STAGES.findIndex((s) => s.toLowerCase() === clean);
  return idx >= 0 ? idx : 0;
}

export function getStageProgressPercent(stageName?: string | null): number {
  const idx = getStageIndex(stageName);
  return ((idx + 1) / MANUFACTURING_STAGES.length) * 100;
}

export function formatProgressPercent(stageName?: string | null): string {
  const pct = getStageProgressPercent(stageName);
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`;
}

export function formatTimestampMs(ts: any): number {
  if (!ts) return 0;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  if (typeof ts.toDate === 'function') return ts.toDate().getTime();
  if (ts instanceof Date) return ts.getTime();
  if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  const parsed = new Date(ts).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatShortDate(ts: any): string {
  const ms = formatTimestampMs(ts);
  if (!ms) return 'Recently';
  try {
    return new Date(ms).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return 'Recently';
  }
}

export function formatDateTime(ts: any): string {
  const ms = formatTimestampMs(ts);
  if (!ms) return 'Just now';
  try {
    return new Date(ms).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return 'Just now';
  }
}

export function getInitials(name?: string | null): string {
  const words = String(name || 'C').trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return String(words[0] || 'C').slice(0, 2).toUpperCase();
}
