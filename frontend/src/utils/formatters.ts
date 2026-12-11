export const FOOD_CATEGORIES = [
  'Cooked Meal',
  'Raw Vegetables',
  'Baked Goods',
  'Packaged Food',
  'Fruits',
  'Dairy Products',
  'Others',
] as const;

export function timeAgo(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr).getTime();
  if (Number.isNaN(parsed)) return dateStr;
  const diff = Math.floor((Date.now() - parsed) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  return `${Math.floor(diff / 86400)} day(s) ago`;
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatExpiryDisplay(expiryDatetime?: string | null): string {
  if (!expiryDatetime) return 'N/A';
  return expiryDatetime.replace('T', ' ');
}

export function isDonationExpired(expiryDatetime?: string | null): boolean {
  if (!expiryDatetime) return false;
  return new Date(expiryDatetime).getTime() <= Date.now();
}

export interface ExpiryUrgency {
  level: 'expired' | 'urgent' | 'soon' | 'today' | 'fresh';
  label: string;
}

export function getExpiryUrgency(expiryDatetime?: string | null): ExpiryUrgency | null {
  if (!expiryDatetime) return null;
  const diff = new Date(expiryDatetime).getTime() - Date.now();
  if (diff <= 0) {
    return { level: 'expired', label: 'Expired' };
  }
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const timeText = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;

  if (hours < 3) {
    return { level: 'urgent', label: `Expires in ${timeText} (Urgent)` };
  }
  if (hours < 12) {
    return { level: 'soon', label: `Expires in ${timeText}` };
  }
  if (hours < 24) {
    return { level: 'today', label: `Expires in ${timeText}` };
  }
  return { level: 'fresh', label: `Expires in ${timeText}` };
}

export function getMinLocalDatetime(): string {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 16);
}
