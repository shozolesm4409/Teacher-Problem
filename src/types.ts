/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  sl: number;
  userId: string;
  fullName: string;
  role: 'Admin' | 'User';
  permission: string;
  creatorDate?: string;
  creatorName?: string;
  creatorUserId?: string;
  updatorDate?: string;
  updatorName?: string;
  updatorUserId?: string;
}

export interface MillEntry {
  sl: number;
  date?: string;
  tPin: string;
  nickName: string;
  institute: string;
  department: string;
  phone: string;
  comment: string;
  creatorDate?: string;
  creatorName?: string;
  creatorUserId?: string;
  updatorDate?: string;
  updatorName?: string;
  updatorUserId?: string;
}

export interface CommentOption {
  sl: number;
  comment: string;
  rm: string;
  creatorDate?: string;
  creatorName?: string;
  creatorUserId?: string;
  updatorDate?: string;
  updatorName?: string;
  updatorUserId?: string;
}

export interface SettingSheetEntry {
  sl: number;
  googleSheetUrl: string;
  sheetName: string;
  status: 'Active' | 'Inactive' | string;
  creatorDate?: string;
  creatorName?: string;
  creatorUserId?: string;
  updatorDate?: string;
  updatorName?: string;
  updatorUserId?: string;
}

export interface DailyMillItem {
  SL: number;
  Date: string;
  Type: string;
  Lunch: string;
  Nasta?: string;
  Dinner: string;
  ID: string;
  'Creator Date'?: string;
  'Creator Name'?: string;
  'Creator User ID'?: string;
  'Updator Date'?: string;
  'Updator Name'?: string;
  'Updator User ID'?: string;
}

export interface DailyMillMonth {
  sl: number;
  id: string;
  monthName: string;
  allMonthData: DailyMillItem[];
  creatorDate?: string;
  creatorName?: string;
  creatorUserId?: string;
  updatorDate?: string;
  updatorName?: string;
  updatorUserId?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
