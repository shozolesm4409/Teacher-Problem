import { DailyMillMonth, SettingSheetEntry } from '../types';

export interface DatabaseSettings {
  autoSyncOnStartup: boolean;
  cacheTtlMinutes: number;
  defaultRecordsTab: 'all' | 'own';
  showAuditColumns: boolean;
  googleSheetUrl: string;
}

const DB_SETTINGS_KEY = 'sheetSync_dbSettings';

export const DEFAULT_DB_SETTINGS: DatabaseSettings = {
  autoSyncOnStartup: true,
  cacheTtlMinutes: 5,
  defaultRecordsTab: 'own',
  showAuditColumns: true,
  googleSheetUrl: '',
};

export function getDbSettings(): DatabaseSettings {
  try {
    const raw = localStorage.getItem(DB_SETTINGS_KEY);
    if (!raw) return DEFAULT_DB_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      autoSyncOnStartup:
        typeof parsed.autoSyncOnStartup === 'boolean'
          ? parsed.autoSyncOnStartup
          : DEFAULT_DB_SETTINGS.autoSyncOnStartup,
      cacheTtlMinutes:
        typeof parsed.cacheTtlMinutes === 'number' && parsed.cacheTtlMinutes >= 0
          ? parsed.cacheTtlMinutes
          : DEFAULT_DB_SETTINGS.cacheTtlMinutes,
      defaultRecordsTab:
        parsed.defaultRecordsTab === 'all' || parsed.defaultRecordsTab === 'own'
          ? parsed.defaultRecordsTab
          : DEFAULT_DB_SETTINGS.defaultRecordsTab,
      showAuditColumns:
        typeof parsed.showAuditColumns === 'boolean'
          ? parsed.showAuditColumns
          : DEFAULT_DB_SETTINGS.showAuditColumns,
      googleSheetUrl:
        typeof parsed.googleSheetUrl === 'string'
          ? parsed.googleSheetUrl
          : DEFAULT_DB_SETTINGS.googleSheetUrl,
    };
  } catch {
    return DEFAULT_DB_SETTINGS;
  }
}

export function saveDbSettings(settings: DatabaseSettings): void {
  try {
    localStorage.setItem(DB_SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.warn('Could not save database settings to localStorage:', e);
  }
}

export const ACTIVE_SHEETS_CACHE_KEY = 'sheetSync_activeSheetsCache';

export function getCachedActiveSheets(): SettingSheetEntry[] | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SHEETS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedActiveSheets(rows: SettingSheetEntry[]): void {
  try {
    localStorage.setItem(ACTIVE_SHEETS_CACHE_KEY, JSON.stringify(rows));
  } catch (e) {
    console.warn('Could not cache active sheets to localStorage:', e);
  }
}

export function clearCachedActiveSheets(): void {
  try {
    localStorage.removeItem(ACTIVE_SHEETS_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

export const DAILY_MILL_CACHE_KEY = 'sheetSync_dailyMillCache';

export function getCachedDailyMillList(): DailyMillMonth[] | null {
  try {
    const raw = localStorage.getItem(DAILY_MILL_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCachedDailyMillList(months: DailyMillMonth[]): void {
  try {
    localStorage.setItem(DAILY_MILL_CACHE_KEY, JSON.stringify(months));
  } catch (e) {
    console.warn('Could not cache Daily Mill List to localStorage:', e);
  }
}

export function clearCachedDailyMillList(): void {
  try {
    localStorage.removeItem(DAILY_MILL_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

