import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RecentArenaEntry } from '@/types/database';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function copyToClipboard(text: string): Promise<void> {
  if (navigator.clipboard) return navigator.clipboard.writeText(text);
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
  return Promise.resolve();
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function getBaseUrl(): string {
  if (typeof window !== 'undefined') return window.location.origin;
  return 'http://localhost:3000';
}

export function getPublicArenaUrl(arenaId: string): string {
  return `${getBaseUrl()}/arena/${arenaId}`;
}

export function getAdminArenaUrl(arenaId: string, adminToken: string): string {
  return `${getBaseUrl()}/arena/${arenaId}/admin/${adminToken}`;
}

const RECENT_ARENAS_KEY = 'bdl-recent-arenas';

export function getRecentArenas(): RecentArenaEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_ARENAS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRecentArena(entry: RecentArenaEntry): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = getRecentArenas();
    const prev = existing.find((item) => item.id === entry.id);
    const merged: RecentArenaEntry = {
      ...prev,
      ...entry,
      adminToken: entry.adminToken || prev?.adminToken,
      visitedAt: new Date().toISOString(),
    };
    const filtered = existing.filter((item) => item.id !== entry.id);
    const updated = [merged, ...filtered].slice(0, 8);
    localStorage.setItem(RECENT_ARENAS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export function removeRecentArena(arenaId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const filtered = getRecentArenas().filter((item) => item.id !== arenaId);
    localStorage.setItem(RECENT_ARENAS_KEY, JSON.stringify(filtered));
  } catch {
    // ignore
  }
}
