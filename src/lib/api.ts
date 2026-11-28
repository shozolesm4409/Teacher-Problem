/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ApiResponse, User, MillEntry, CommentOption, SettingSheetEntry, DailyMillItem, DailyMillMonth } from '../types';

// NOTE: The user must deploy the Apps Script as a Web App and provide the URL here.
// In production, this can be set via env var VITE_SCRIPT_URL or configured in Database Settings.
export const DEFAULT_SCRIPT_URL =
  (import.meta as any).env.VITE_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbyOv_IynUMqlPeh2GoPD1CjMSvCOi3ssipthLKsHfnnFTX9wYMjKkUfpCrWWi8XvFAK/exec';

const CUSTOM_URL_STORAGE_KEY = 'sheetSync_scriptUrl';

export function getActiveScriptUrl(): string {
  try {
    const custom = localStorage.getItem(CUSTOM_URL_STORAGE_KEY);
    if (custom && custom.trim().startsWith('http')) {
      return custom.trim();
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_SCRIPT_URL;
}

export function setActiveScriptUrl(url: string): void {
  const trimmed = url.trim();
  if (!trimmed || trimmed === DEFAULT_SCRIPT_URL) {
    localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
  } else {
    localStorage.setItem(CUSTOM_URL_STORAGE_KEY, trimmed);
  }
}

export function resetActiveScriptUrl(): void {
  localStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
}

async function request<T>(action: string, data?: any): Promise<ApiResponse<T>> {
  const scriptUrl = getActiveScriptUrl();
  if (!scriptUrl) {
    return { success: false, error: 'Apps Script URL not configured' };
  }

  try {
    const response = await fetch(`${scriptUrl}?action=${action}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(data || {}),
      redirect: 'follow'
    });
    const text = await response.text();
    try {
      return JSON.parse(text);
    } catch {
      if (!response.ok) {
        return { success: false, error: `HTTP ${response.status} from Apps Script Web App.` };
      }
      return {
        success: false,
        error: 'Apps Script returned a non-JSON response. Verify Web App deployment URL and "Anyone" access.',
      };
    }
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export const api = {
  login: (userId: string) => request<User>('login', { userId }),
  getConfig: () => request<{ comments: CommentOption[], users: User[], sheetUrl?: string }>('getConfig'),
  testConnection: async (): Promise<ApiResponse<{ latencyMs: number; commentsCount: number; usersCount: number }>> => {
    const start = performance.now();
    const res = await request<{ comments: CommentOption[]; users: User[] }>('getConfig');
    const latencyMs = Math.round(performance.now() - start);
    if (res.success && res.data) {
      return {
        success: true,
        data: {
          latencyMs,
          commentsCount: res.data.comments?.length || 0,
          usersCount: res.data.users?.length || 0,
        },
      };
    }
    return { success: false, error: res.error || 'Connection test failed' };
  },
  getMillList: () => request<MillEntry[]>('getMillList'),
  addMillEntry: (entry: Omit<MillEntry, 'sl'>) => request<void>('addEntry', entry),
  addMillEntries: async (entries: Omit<MillEntry, 'sl'>[]): Promise<ApiResponse<{ count: number }>> => {
    if (entries.length === 0) {
      return { success: false, error: 'No entries provided' };
    }
    if (entries.length === 1) {
      const singleRes = await request<void>('addEntry', entries[0]);
      return singleRes.success
        ? { success: true, data: { count: 1 } }
        : { success: false, error: singleRes.error };
    }
    const batchRes = await request<{ count: number }>('addEntries', { entries });
    if (batchRes.success) {
      return batchRes;
    }
    if (String(batchRes.error || '').toLowerCase().includes('invalid action')) {
      let savedCount = 0;
      for (const entry of entries) {
        const res = await request<void>('addEntry', entry);
        if (!res.success) {
          return {
            success: false,
            error:
              savedCount > 0
                ? `Saved ${savedCount} of ${entries.length} entries before error: ${res.error}`
                : res.error || 'Failed to save entries',
          };
        }
        savedCount += 1;
      }
      return { success: true, data: { count: savedCount } };
    }
    return batchRes;
  },
  updateMillEntry: (entry: MillEntry) => request<void>('updateEntry', entry),
  deleteMillEntry: (sl: string | number) => request<void>('deleteEntry', { sl }),
  searchExaminer: (tPin: string) => request<{ examinerName: string; institute: string; department: string; phone: string }>('searchExaminer', { tPin }),
  getAllExaminers: () => request<any[]>('getAllExaminers'),
  addComment: (comment: Omit<CommentOption, 'sl'>) => request<void>('addComment', comment),
  updateComment: (comment: CommentOption) => request<void>('updateComment', comment),
  deleteComment: (sl: string | number) => request<void>('deleteComment', { sl }),
  updateUserPermission: (userId: string, permission: string, audit?: { updatorDate: string, updatorName: string, updatorUserId: string }) => request<void>('updateUserPermission', { userId, permission, ...audit }),
  addUser: (user: Omit<User, 'sl'>) => request<void>('addUser', user),
  updateUser: (user: User) => request<void>('updateUser', user),
  deleteUser: (userId: string) => request<void>('deleteUser', { userId }),
  getSettingsSheet: () => request<SettingSheetEntry[]>('getSettingsSheet'),
  addSettingSheet: (entry: Omit<SettingSheetEntry, 'sl'>) => request<{ sl: number }>('addSettingSheet', entry),
  updateSettingSheet: (entry: SettingSheetEntry) => request<void>('updateSettingSheet', entry),
  setActiveSettingSheet: (
    sl: string | number,
    audit?: { updatorDate: string; updatorName: string; updatorUserId: string }
  ) => request<void>('setActiveSettingSheet', { sl, ...audit }),
  deleteSettingSheet: (sl: string | number) => request<void>('deleteSettingSheet', { sl }),
  getDailyMillList: () => request<DailyMillMonth[]>('getDailyMillList'),
  addDailyMillMonth: (entry: {
    id?: string;
    monthName: string;
    allMonthData?: DailyMillItem[];
    creatorDate: string;
    creatorName: string;
    creatorUserId: string;
  }) => request<{ sl: number; id: string }>('addDailyMillMonth', entry),
  updateDailyMillMonth: (entry: {
    sl: string | number;
    id: string;
    monthName: string;
    updatorDate: string;
    updatorName: string;
    updatorUserId: string;
  }) => request<void>('updateDailyMillMonth', entry),
  deleteDailyMillMonth: (sl: string | number) => request<void>('deleteDailyMillMonth', { sl }),
  addDailyMillItem: (payload: {
    monthSl: string | number;
    items: Partial<DailyMillItem>[];
    updatorDate: string;
    updatorName: string;
    updatorUserId: string;
  }) => request<DailyMillItem[]>('addDailyMillItem', payload),
  updateDailyMillItem: (payload: {
    monthSl: string | number;
    itemSl: string | number;
    item: Partial<DailyMillItem>;
    updatorDate: string;
    updatorName: string;
    updatorUserId: string;
  }) => request<DailyMillItem[]>('updateDailyMillItem', payload),
  deleteDailyMillItem: (payload: {
    monthSl: string | number;
    itemSl: string | number;
    updatorDate: string;
    updatorName: string;
    updatorUserId: string;
  }) => request<DailyMillItem[]>('deleteDailyMillItem', payload),
};
