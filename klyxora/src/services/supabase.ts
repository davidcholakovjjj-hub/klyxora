import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://qknbgyexxnglvyyotwhz.supabase.co';
export const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_x2vhxchIyk0T27_8kTcLrw_YOmHgyMH';
export const EMAIL_DOMAIN = 'pixiechat.app';
export const VAPID_PUBLIC =
  'BFxzaIXxSBIziodxuAXd0NsWe5Ycf9FN8qE00IUKPA_FMjysuc5WOtolkqJvQ4AEBCsF0I2R74JqpAu9DGqlJ7w';

const memoryStorage = new Map<string, string>();
const safeStorage: Storage = {
  get length() {
    try {
      return window.localStorage.length;
    } catch {
      return memoryStorage.size;
    }
  },
  clear() {
    try {
      window.localStorage.clear();
    } catch {
      memoryStorage.clear();
    }
  },
  getItem(key: string) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStorage.get(key) ?? null;
    }
  },
  key(index: number) {
    try {
      return window.localStorage.key(index);
    } catch {
      return Array.from(memoryStorage.keys())[index] ?? null;
    }
  },
  removeItem(key: string) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      memoryStorage.delete(key);
    }
  },
  setItem(key: string, value: string) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      memoryStorage.set(key, value);
    }
  },
};

export const isSupabaseConfigured =
  !SUPABASE_URL.includes('YOUR-PROJECT') && !SUPABASE_ANON_KEY.includes('YOUR-ANON-KEY');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: safeStorage,
      },
      realtime: {
        params: { eventsPerSecond: 20 },
      },
    })
  : null;

export interface Profile {
  id: string;
  username: string;
  status: string;
  avatar_url?: string | null;
  banner_url?: string | null;
  theme?: string;
  coins: number;
  is_admin?: boolean;
  premium_until?: string | null;
  deluxe_until?: string | null;
  verified?: boolean;
  badge?: string | null;
}

export interface Room {
  id: string;
  name: string;
  topic?: string;
  is_dm?: boolean;
  unread?: number;
  icon?: string;
}

export interface ChatMessage {
  id: string;
  room_id: string;
  user_id: string;
  username: string;
  avatar_url?: string | null;
  content: string;
  created_at: string;
  reply_to?: string | null;
  whisper_to?: string | null;
  reactions?: Record<string, string[]>;
  pinned?: boolean;
  game?: 'ttt' | 'rps' | null;
  sticker?: string | null;
  edited?: boolean;
  is_system?: boolean;
}
