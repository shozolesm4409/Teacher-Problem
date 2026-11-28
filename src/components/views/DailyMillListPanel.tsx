import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CalendarDays,
  Plus,
  RefreshCw,
  Edit2,
  Trash2,
  X,
  Check,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Search,
  Utensils,
  Coffee,
  Moon as DinnerIcon,
  Layers,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { DailyMillItem, DailyMillMonth, User } from '../../types';
import { api } from '../../lib/api';
import { hasModulePerm } from '../../lib/permissions';
import { getCachedDailyMillList, saveCachedDailyMillList } from '../../lib/dbSettings';

interface DailyMillListPanelProps {
  user: User;
  isDarkMode?: boolean;
  showAuditColumns?: boolean;
  onMonthsChange?: (months: DailyMillMonth[]) => void;
}

const MONTH_OPTIONS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const TYPE_OPTIONS = ['Model Test', 'Academic', 'EAP', 'VAP', 'Other'];

const MONTH_CARD_PALETTES = [
  {
    light: 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/75 border-[#6ee7b7] hover:border-[#107c10]',
    dark: 'bg-gradient-to-br from-[#064e3b]/50 via-[#0d121c] to-[#022c22]/60 border-emerald-500/45 hover:border-emerald-400',
    badgeLight: 'bg-[#107c10] text-white',
    badgeDark: 'bg-emerald-500/25 text-emerald-300',
    ringLight: 'ring-2 ring-[#107c10] border-[#107c10]',
    ringDark: 'ring-2 ring-[#4ade80] border-[#4ade80]',
  },
  {
    light: 'bg-gradient-to-br from-[#f0f9ff] via-white to-[#e0f2fe]/80 border-sky-300 hover:border-sky-500',
    dark: 'bg-gradient-to-br from-sky-950/50 via-[#0d121c] to-[#0f172a] border-sky-500/45 hover:border-sky-400',
    badgeLight: 'bg-sky-600 text-white',
    badgeDark: 'bg-sky-500/25 text-sky-300',
    ringLight: 'ring-2 ring-sky-600 border-sky-600',
    ringDark: 'ring-2 ring-sky-400 border-sky-400',
  },
  {
    light: 'bg-gradient-to-br from-[#f5f3ff] via-white to-[#ede9fe]/80 border-violet-300 hover:border-violet-500',
    dark: 'bg-gradient-to-br from-violet-950/50 via-[#0d121c] to-[#0f172a] border-violet-500/45 hover:border-violet-400',
    badgeLight: 'bg-violet-600 text-white',
    badgeDark: 'bg-violet-500/25 text-violet-300',
    ringLight: 'ring-2 ring-violet-600 border-violet-600',
    ringDark: 'ring-2 ring-violet-400 border-violet-400',
  },
  {
    light: 'bg-gradient-to-br from-[#fffbeb] via-white to-[#fef3c7]/80 border-amber-300 hover:border-amber-500',
    dark: 'bg-gradient-to-br from-amber-950/50 via-[#0d121c] to-[#0f172a] border-amber-500/45 hover:border-amber-400',
    badgeLight: 'bg-amber-600 text-white',
    badgeDark: 'bg-amber-500/25 text-amber-300',
    ringLight: 'ring-2 ring-amber-600 border-amber-600',
    ringDark: 'ring-2 ring-amber-400 border-amber-400',
  },
  {
    light: 'bg-gradient-to-br from-cyan-50 via-white to-cyan-100/80 border-cyan-300 hover:border-cyan-500',
    dark: 'bg-gradient-to-br from-cyan-950/50 via-[#0d121c] to-[#0f172a] border-cyan-500/45 hover:border-cyan-400',
    badgeLight: 'bg-cyan-600 text-white',
    badgeDark: 'bg-cyan-500/25 text-cyan-300',
    ringLight: 'ring-2 ring-cyan-600 border-cyan-600',
    ringDark: 'ring-2 ring-cyan-400 border-cyan-400',
  },
  {
    light: 'bg-gradient-to-br from-rose-50 via-white to-rose-100/80 border-rose-300 hover:border-rose-500',
    dark: 'bg-gradient-to-br from-rose-950/50 via-[#0d121c] to-[#0f172a] border-rose-500/45 hover:border-rose-400',
    badgeLight: 'bg-rose-600 text-white',
    badgeDark: 'bg-rose-500/25 text-rose-300',
    ringLight: 'ring-2 ring-rose-600 border-rose-600',
    ringDark: 'ring-2 ring-rose-400 border-rose-400',
  },
];

function getMobileCardTint(typeVal: string, isDarkMode: boolean): string {
  const t = String(typeVal || '').trim().toLowerCase();
  if (t.includes('academic')) {
    return isDarkMode
      ? 'bg-gradient-to-br from-[#064e3b]/40 via-[#0d121c] to-[#022c22]/45 border-emerald-500/40'
      : 'bg-gradient-to-br from-emerald-50 via-white to-emerald-100/60 border-emerald-200';
  }
  if (t.includes('eap')) {
    return isDarkMode
      ? 'bg-gradient-to-br from-violet-950/45 via-[#0d121c] to-[#0f172a] border-violet-500/40'
      : 'bg-gradient-to-br from-violet-50 via-white to-violet-100/60 border-violet-200';
  }
  if (t.includes('vap')) {
    return isDarkMode
      ? 'bg-gradient-to-br from-amber-950/45 via-[#0d121c] to-[#0f172a] border-amber-500/40'
      : 'bg-gradient-to-br from-amber-50 via-white to-amber-100/60 border-amber-200';
  }
  if (t.includes('model')) {
    return isDarkMode
      ? 'bg-gradient-to-br from-sky-950/45 via-[#0d121c] to-[#0f172a] border-sky-500/40'
      : 'bg-gradient-to-br from-sky-50 via-white to-sky-100/60 border-sky-200';
  }
  return isDarkMode
    ? 'bg-gradient-to-br from-cyan-950/45 via-[#0d121c] to-[#0f172a] border-cyan-500/40'
    : 'bg-gradient-to-br from-cyan-50 via-white to-cyan-100/60 border-cyan-200';
}

interface DraftDailyItem {
  Date: string;
  Type: string;
  Lunch: string;
  Nasta: string;
  Dinner: string;
  ID: string;
}

function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

function toNumeric(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function getMonthNumberSuffix(monthName: string): string {
  const idx = MONTH_OPTIONS.findIndex(
    (m) => m.toLowerCase() === String(monthName || '').trim().toLowerCase()
  );
  const monthNum = idx >= 0 ? idx + 1 : new Date().getMonth() + 1;
  return String(monthNum).padStart(2, '0');
}

function findRunningMonth(list: DailyMillMonth[]): DailyMillMonth | null {
  if (!list.length) return null;
  const runningMonthName = MONTH_OPTIONS[new Date().getMonth()].toLowerCase();
  const matches = list.filter((m) =>
    String(m.monthName || '').trim().toLowerCase().includes(runningMonthName)
  );
  if (matches.length > 0) {
    return matches[matches.length - 1];
  }
  return list[list.length - 1];
}

export default function DailyMillListPanel({
  user,
  isDarkMode = false,
  showAuditColumns = true,
  onMonthsChange,
}: DailyMillListPanelProps) {
  const canCreate = hasModulePerm(user, 'dailyMill', 'create');
  const canEdit = hasModulePerm(user, 'dailyMill', 'edit');
  const canDelete = hasModulePerm(user, 'dailyMill', 'delete');

  const [months, setMonths] = useState<DailyMillMonth[]>(() => getCachedDailyMillList() ?? []);
  const [selectedMonthSl, setSelectedMonthSl] = useState<number | string | null>(() => {
    const cached = getCachedDailyMillList();
    return cached ? (findRunningMonth(cached)?.sl ?? null) : null;
  });
  const [isMonthsExpanded, setIsMonthsExpanded] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(() => getCachedDailyMillList() === null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [needsScriptRedeploy, setNeedsScriptRedeploy] = useState<boolean>(false);
  const [itemSearch, setItemSearch] = useState<string>('');

  // Month modal state
  const [monthModalOpen, setMonthModalOpen] = useState<boolean>(false);
  const [editingMonth, setEditingMonth] = useState<DailyMillMonth | null>(null);
  const [monthNameInput, setMonthNameInput] = useState<string>('');
  const [monthYearInput, setMonthYearInput] = useState<number>(() => new Date().getFullYear());
  const [monthIdInput, setMonthIdInput] = useState<string>('');
  const [monthIdManuallyEdited, setMonthIdManuallyEdited] = useState<boolean>(false);
  const [isSavingMonth, setIsSavingMonth] = useState<boolean>(false);
  const [deletingMonth, setDeletingMonth] = useState<DailyMillMonth | null>(null);
  const [isDeletingMonth, setIsDeletingMonth] = useState<boolean>(false);

  // Add multiple daily items modal state
  const [addItemsModalOpen, setAddItemsModalOpen] = useState<boolean>(false);
  const [targetMonthSl, setTargetMonthSl] = useState<string>('');
  const [draftItems, setDraftItems] = useState<DraftDailyItem[]>([
    { Date: getTodayDateString(), Type: TYPE_OPTIONS[0], Lunch: '', Nasta: '', Dinner: '', ID: '' },
  ]);
  const [isSavingItems, setIsSavingItems] = useState<boolean>(false);

  // Edit / Delete single daily item modal state
  const [editingItem, setEditingItem] = useState<DailyMillItem | null>(null);
  const [editItemForm, setEditItemForm] = useState<DraftDailyItem>({
    Date: '',
    Type: TYPE_OPTIONS[0],
    Lunch: '',
    Nasta: '',
    Dinner: '',
    ID: '',
  });
  const [isUpdatingItem, setIsUpdatingItem] = useState<boolean>(false);
  const [deletingItem, setDeletingItem] = useState<DailyMillItem | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState<boolean>(false);

  const fetchDailyMillList = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (!silent) {
      setIsLoading(true);
    }
    try {
      const res = await api.getDailyMillList();
      if (res.success && Array.isArray(res.data)) {
        setMonths(res.data);
        saveCachedDailyMillList(res.data);
        setNeedsScriptRedeploy(false);
        setSelectedMonthSl((prev) => {
          if (prev !== null && res.data!.some((m) => String(m.sl) === String(prev))) {
            return prev;
          }
          const running = findRunningMonth(res.data!);
          return running ? running.sl : null;
        });
      } else if (!silent) {
        const errMsg = res.error || 'Failed to load Daily Mill List.';
        if (errMsg.toLowerCase().includes('invalid action')) {
          setNeedsScriptRedeploy(true);
        }
        setFeedback({ type: 'error', message: errMsg });
      }
    } catch {
      if (!silent) {
        setFeedback({ type: 'error', message: 'Network error while loading Daily Mill List.' });
      }
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    onMonthsChange?.(months);
  }, [months, onMonthsChange]);

  useEffect(() => {
    if (getCachedDailyMillList() === null) {
      fetchDailyMillList({ silent: false });
    }
  }, [fetchDailyMillList]);

  const selectedMonth = useMemo(
    () => months.find((m) => String(m.sl) === String(selectedMonthSl)) || null,
    [months, selectedMonthSl]
  );

  const monthTotals = useMemo(() => {
    const items = selectedMonth?.allMonthData || [];
    let lunch = 0;
    let nasta = 0;
    let dinner = 0;
    items.forEach((it) => {
      lunch += toNumeric(it.Lunch);
      nasta += toNumeric(it.Nasta);
      dinner += toNumeric(it.Dinner);
    });
    return {
      count: items.length,
      lunch,
      nasta,
      dinner,
      total: lunch + nasta + dinner,
    };
  }, [selectedMonth]);

  const filteredItems = useMemo(() => {
    const items = selectedMonth?.allMonthData || [];
    const q = itemSearch.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        String(it.Date || '').toLowerCase().includes(q) ||
        String(it.Type || '').toLowerCase().includes(q) ||
        String(it.ID || '').toLowerCase().includes(q) ||
        String(it.SL || '').toLowerCase().includes(q)
    );
  }, [selectedMonth, itemSearch]);

  const uniqueDateSummary = useMemo(() => {
    const items = selectedMonth?.allMonthData || [];
    const map = new Map<
      string,
      { date: string; lunch: number; nasta: number; dinner: number; total: number; entries: number }
    >();
    items.forEach((it) => {
      const dateKey = String(it.Date || '').trim() || 'No Date';
      const lunch = toNumeric(it.Lunch);
      const nasta = toNumeric(it.Nasta);
      const dinner = toNumeric(it.Dinner);
      const existing = map.get(dateKey);
      if (existing) {
        existing.lunch += lunch;
        existing.nasta += nasta;
        existing.dinner += dinner;
        existing.total += lunch + nasta + dinner;
        existing.entries += 1;
      } else {
        map.set(dateKey, {
          date: dateKey,
          lunch,
          nasta,
          dinner,
          total: lunch + nasta + dinner,
          entries: 1,
        });
      }
    });
    return Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((row, idx) => ({ sl: idx + 1, ...row }));
  }, [selectedMonth]);

  const uniqueDateTotals = useMemo(() => {
    return uniqueDateSummary.reduce(
      (acc, r) => {
        acc.lunch += r.lunch;
        acc.nasta += r.nasta;
        acc.dinner += r.dinner;
        acc.total += r.total;
        return acc;
      },
      { lunch: 0, nasta: 0, dinner: 0, total: 0 }
    );
  }, [uniqueDateSummary]);

  const getNextMonthSeq = useCallback(() => {
    return months.length > 0 ? Math.max(...months.map((m) => Number(m.sl) || 0)) + 1 : 1;
  }, [months]);

  const openCreateMonthModal = () => {
    const runningYear = new Date().getFullYear();
    const currentMonthName = MONTH_OPTIONS[new Date().getMonth()];
    setEditingMonth(null);
    setMonthYearInput(runningYear);
    setMonthNameInput(currentMonthName);
    setMonthIdInput(`dailymill${runningYear}${getMonthNumberSuffix(currentMonthName)}`);
    setMonthIdManuallyEdited(false);
    setMonthModalOpen(true);
  };

  const openEditMonthModal = (month: DailyMillMonth, e: React.MouseEvent) => {
    e.stopPropagation();
    const matchYear = String(month.id || '').match(/dailymill(\d{4})/i);
    setEditingMonth(month);
    setMonthYearInput(matchYear ? Number(matchYear[1]) : new Date().getFullYear());
    setMonthNameInput(month.monthName || MONTH_OPTIONS[new Date().getMonth()]);
    setMonthIdInput(month.id || '');
    setMonthIdManuallyEdited(true);
    setMonthModalOpen(true);
  };

  const handleMonthNameChange = (nextMonthName: string) => {
    setMonthNameInput(nextMonthName);
    if (!editingMonth && !monthIdManuallyEdited) {
      const yr =
        monthYearInput >= 2000 && monthYearInput <= 2100 ? monthYearInput : new Date().getFullYear();
      setMonthIdInput(`dailymill${yr}${getMonthNumberSuffix(nextMonthName)}`);
    }
  };

  const handleMonthYearChange = (nextYearVal: number) => {
    setMonthYearInput(nextYearVal);
    if (!editingMonth && !monthIdManuallyEdited && nextYearVal >= 2000 && nextYearVal <= 2100) {
      setMonthIdInput(`dailymill${nextYearVal}${getMonthNumberSuffix(monthNameInput)}`);
    }
  };

  const handleSaveMonth = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = monthNameInput.trim();
    const trimmedId = monthIdInput.trim();
    if (!trimmedName) {
      setFeedback({ type: 'error', message: 'Month Name is required.' });
      return;
    }

    setIsSavingMonth(true);
    setFeedback(null);
    try {
      const nowIso = new Date().toISOString();
      if (editingMonth) {
        const res = await api.updateDailyMillMonth({
          sl: editingMonth.sl,
          id: editingMonth.id,
          monthName: trimmedName,
          updatorDate: nowIso,
          updatorName: user?.fullName || 'System',
          updatorUserId: user?.userId || 'system',
        });
        if (!res.success) {
          setFeedback({ type: 'error', message: res.error || 'Failed to update month.' });
          return;
        }
        setMonths((prev) => {
          const updated = prev.map((m) =>
            String(m.sl) === String(editingMonth.sl)
              ? {
                  ...m,
                  monthName: trimmedName,
                  updatorDate: nowIso,
                  updatorName: user?.fullName || 'System',
                  updatorUserId: user?.userId || 'system',
                }
              : m
          );
          saveCachedDailyMillList(updated);
          return updated;
        });
        setFeedback({ type: 'success', message: `Month "${trimmedName}" updated successfully.` });
        void fetchDailyMillList({ silent: true });
      } else {
        const res = await api.addDailyMillMonth({
          id: trimmedId,
          monthName: trimmedName,
          allMonthData: [],
          creatorDate: nowIso,
          creatorName: user?.fullName || 'System',
          creatorUserId: user?.userId || 'system',
        });
        if (!res.success) {
          setFeedback({ type: 'error', message: res.error || 'Failed to create month.' });
          return;
        }
        const createdSl = res.data?.sl ?? getNextMonthSeq();
        const createdId = res.data?.id || trimmedId;
        const newMonth: DailyMillMonth = {
          sl: createdSl,
          id: createdId,
          monthName: trimmedName,
          allMonthData: [],
          creatorDate: nowIso,
          creatorName: user?.fullName || 'System',
          creatorUserId: user?.userId || 'system',
          updatorDate: nowIso,
          updatorName: user?.fullName || 'System',
          updatorUserId: user?.userId || 'system',
        };
        setMonths((prev) => {
          const updated = [...prev, newMonth];
          saveCachedDailyMillList(updated);
          return updated;
        });
        setSelectedMonthSl(createdSl);
        setFeedback({ type: 'success', message: `Month "${trimmedName}" created in Daily Mill List.` });
        void fetchDailyMillList({ silent: true });
      }
      setMonthModalOpen(false);
    } catch {
      setFeedback({ type: 'error', message: 'Network error while saving month.' });
    } finally {
      setIsSavingMonth(false);
    }
  };

  const handleDeleteMonthConfirm = async () => {
    if (!deletingMonth) return;
    setIsDeletingMonth(true);
    setFeedback(null);
    try {
      const targetSl = deletingMonth.sl;
      const targetName = deletingMonth.monthName;
      const res = await api.deleteDailyMillMonth(targetSl);
      if (res.success) {
        setMonths((prev) => {
          const updated = prev.filter((m) => String(m.sl) !== String(targetSl));
          saveCachedDailyMillList(updated);
          if (String(selectedMonthSl) === String(targetSl)) {
            const nextMonth = findRunningMonth(updated);
            setSelectedMonthSl(nextMonth ? nextMonth.sl : null);
          }
          return updated;
        });
        setDeletingMonth(null);
        setFeedback({ type: 'success', message: `Deleted month "${targetName}".` });
        void fetchDailyMillList({ silent: true });
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to delete month.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error while deleting month.' });
    } finally {
      setIsDeletingMonth(false);
    }
  };

  const openAddItemsModal = (monthOverride?: DailyMillMonth) => {
    const runningMonth = findRunningMonth(months);
    const active = monthOverride || runningMonth || selectedMonth || months[0];
    if (!active) {
      openCreateMonthModal();
      return;
    }
    setTargetMonthSl(String(active.sl));
    setDraftItems([{ Date: getTodayDateString(), Type: TYPE_OPTIONS[0], Lunch: '', Nasta: '', Dinner: '', ID: '' }]);
    setAddItemsModalOpen(true);
  };

  const addDraftRow = () => {
    const lastRow = draftItems[draftItems.length - 1];
    setDraftItems((prev) => [
      ...prev,
      {
        Date: lastRow?.Date || getTodayDateString(),
        Type: lastRow?.Type || TYPE_OPTIONS[0],
        Lunch: '',
        Nasta: '',
        Dinner: '',
        ID: '',
      },
    ]);
  };

  const removeDraftRow = (idx: number) => {
    setDraftItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const updateDraftRow = (idx: number, field: keyof DraftDailyItem, value: string) => {
    setDraftItems((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleSaveNewItems = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetMonthSl) return;

    const validRows = draftItems.filter(
      (r) => r.Date.trim() || r.Type.trim() || r.Lunch.trim() || r.Nasta.trim() || r.Dinner.trim()
    );
    if (validRows.length === 0) {
      setFeedback({ type: 'error', message: 'Please enter at least one daily entry row.' });
      return;
    }

    setIsSavingItems(true);
    setFeedback(null);
    try {
      const nowIso = new Date().toISOString();
      const res = await api.addDailyMillItem({
        monthSl: targetMonthSl,
        items: validRows.map((row) => ({
          Date: row.Date.trim(),
          Type: row.Type.trim() || TYPE_OPTIONS[0],
          Lunch: row.Lunch.trim(),
          Nasta: row.Nasta.trim(),
          Dinner: row.Dinner.trim(),
          ID: row.ID.trim(),
          'Creator Date': nowIso,
          'Creator Name': user?.fullName || 'System',
          'Creator User ID': user?.userId || 'system',
        })),
        updatorDate: nowIso,
        updatorName: user?.fullName || 'System',
        updatorUserId: user?.userId || 'system',
      });

      if (!res.success) {
        setFeedback({ type: 'error', message: res.error || 'Failed to add entries to All Month Data.' });
        return;
      }

      setAddItemsModalOpen(false);
      setSelectedMonthSl(targetMonthSl);
      const serverItems = Array.isArray(res.data) ? res.data : null;
      setMonths((prev) => {
        const updated = prev.map((m) => {
          if (String(m.sl) !== String(targetMonthSl)) return m;
          const nextItems: DailyMillItem[] =
            serverItems ||
            [
              ...(m.allMonthData || []),
              ...validRows.map((row, idx) => ({
                SL: (m.allMonthData?.length || 0) + idx + 1,
                Date: row.Date.trim(),
                Type: row.Type.trim() || TYPE_OPTIONS[0],
                Lunch: row.Lunch.trim(),
                Nasta: row.Nasta.trim(),
                Dinner: row.Dinner.trim(),
                ID: row.ID.trim(),
                'Creator Date': nowIso,
                'Creator Name': user?.fullName || 'System',
                'Creator User ID': user?.userId || 'system',
                'Updator Date': nowIso,
                'Updator Name': user?.fullName || 'System',
                'Updator User ID': user?.userId || 'system',
              })),
            ];
          return {
            ...m,
            allMonthData: nextItems,
            updatorDate: nowIso,
            updatorName: user?.fullName || 'System',
            updatorUserId: user?.userId || 'system',
          };
        });
        saveCachedDailyMillList(updated);
        return updated;
      });
      setFeedback({
        type: 'success',
        message: `Added ${validRows.length} ${validRows.length === 1 ? 'entry' : 'entries'} to All Month Data.`,
      });
      void fetchDailyMillList({ silent: true });
    } catch {
      setFeedback({ type: 'error', message: 'Network error while saving daily entries.' });
    } finally {
      setIsSavingItems(false);
    }
  };

  const openEditItemModal = (item: DailyMillItem) => {
    setEditingItem(item);
    setEditItemForm({
      Date: item.Date || '',
      Type: item.Type || '',
      Lunch: item.Lunch || '',
      Nasta: item.Nasta || '',
      Dinner: item.Dinner || '',
      ID: item.ID || '',
    });
  };

  const handleSaveEditItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMonth || !editingItem) return;

    setIsUpdatingItem(true);
    setFeedback(null);
    try {
      const nowIso = new Date().toISOString();
      const targetMonthSlVal = selectedMonth.sl;
      const targetItemSl = editingItem.SL;
      const res = await api.updateDailyMillItem({
        monthSl: targetMonthSlVal,
        itemSl: targetItemSl,
        item: {
          Date: editItemForm.Date.trim(),
          Type: editItemForm.Type.trim(),
          Lunch: editItemForm.Lunch.trim(),
          Nasta: editItemForm.Nasta.trim(),
          Dinner: editItemForm.Dinner.trim(),
          ID: editingItem.ID || editItemForm.ID.trim(),
        },
        updatorDate: nowIso,
        updatorName: user?.fullName || 'System',
        updatorUserId: user?.userId || 'system',
      });

      if (!res.success) {
        setFeedback({ type: 'error', message: res.error || 'Failed to update daily entry.' });
        return;
      }

      const serverItems = Array.isArray(res.data) ? res.data : null;
      setMonths((prev) => {
        const updated = prev.map((m) => {
          if (String(m.sl) !== String(targetMonthSlVal)) return m;
          const nextItems =
            serverItems ||
            (m.allMonthData || []).map((it) =>
              String(it.SL) === String(targetItemSl)
                ? {
                    ...it,
                    Date: editItemForm.Date.trim(),
                    Type: editItemForm.Type.trim(),
                    Lunch: editItemForm.Lunch.trim(),
                    Nasta: editItemForm.Nasta.trim(),
                    Dinner: editItemForm.Dinner.trim(),
                    'Updator Date': nowIso,
                    'Updator Name': user?.fullName || 'System',
                    'Updator User ID': user?.userId || 'system',
                  }
                : it
            );
          return {
            ...m,
            allMonthData: nextItems,
            updatorDate: nowIso,
            updatorName: user?.fullName || 'System',
            updatorUserId: user?.userId || 'system',
          };
        });
        saveCachedDailyMillList(updated);
        return updated;
      });
      setEditingItem(null);
      setFeedback({ type: 'success', message: `Updated entry SL #${targetItemSl}.` });
      void fetchDailyMillList({ silent: true });
    } catch {
      setFeedback({ type: 'error', message: 'Network error while updating entry.' });
    } finally {
      setIsUpdatingItem(false);
    }
  };

  const handleDeleteItemConfirm = async () => {
    if (!selectedMonth || !deletingItem) return;
    setIsDeletingItem(true);
    setFeedback(null);
    try {
      const nowIso = new Date().toISOString();
      const targetMonthSlVal = selectedMonth.sl;
      const targetItemSl = deletingItem.SL;
      const res = await api.deleteDailyMillItem({
        monthSl: targetMonthSlVal,
        itemSl: targetItemSl,
        updatorDate: nowIso,
        updatorName: user?.fullName || 'System',
        updatorUserId: user?.userId || 'system',
      });

      if (res.success) {
        const serverItems = Array.isArray(res.data) ? res.data : null;
        setMonths((prev) => {
          const updated = prev.map((m) => {
            if (String(m.sl) !== String(targetMonthSlVal)) return m;
            const nextItems =
              serverItems ||
              (m.allMonthData || []).filter((it) => String(it.SL) !== String(targetItemSl));
            return {
              ...m,
              allMonthData: nextItems,
              updatorDate: nowIso,
              updatorName: user?.fullName || 'System',
              updatorUserId: user?.userId || 'system',
            };
          });
          saveCachedDailyMillList(updated);
          return updated;
        });
        setDeletingItem(null);
        setFeedback({ type: 'success', message: `Deleted entry SL #${targetItemSl} from All Month Data.` });
        void fetchDailyMillList({ silent: true });
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to delete entry.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error while deleting entry.' });
    } finally {
      setIsDeletingItem(false);
    }
  };

  const cardSurface = isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]';
  const subSurface = isDarkMode ? 'bg-[#111827] border-[#1f293d]' : 'bg-[#fafbfc] border-[#e1e8ed]';
  const titleColor = isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]';
  const mutedColor = isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]';
  const inputClass = `w-full p-1.5 border rounded-sm text-xs outline-none transition-colors ${
    isDarkMode
      ? 'bg-[#111827] border-[#334155] text-[#f8fafc] focus:border-[#4ade80]'
      : 'bg-white border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'
  }`;

  const showAdminAudit = user?.role === 'Admin' && showAuditColumns;

  return (
    <>
      <motion.div
        key="daily-mill-panel"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-2"
      >
        {/* Top Header Card */}
        <div
          className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2">
            <CalendarDays className="text-cyan-500 shrink-0" size={18} />
            <div>
              <h2 className={`text-sm font-bold ${titleColor}`}>Daily Mill List</h2>
              <p className={`text-[11px] ${mutedColor}`}>
                Create months and append multiple daily Lunch &amp; Dinner records inside each month&apos;s All Month Data cell.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => fetchDailyMillList({ silent: false })}
              disabled={isLoading}
              className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                isDarkMode
                  ? 'bg-[#1a2333] border-[#334155] text-[#e2e8f0] hover:bg-[#222b3b]'
                  : 'bg-white border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
              } disabled:opacity-50`}
            >
              <RefreshCw size={13} className={isLoading ? 'animate-spin' : ''} />
              Refresh
            </button>

            {canCreate && (
              <>
                <button
                  type="button"
                  onClick={openCreateMonthModal}
                  className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    isDarkMode
                      ? 'bg-cyan-950/50 border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/60'
                      : 'bg-cyan-50 border-cyan-200 text-cyan-700 hover:bg-cyan-100'
                  }`}
                >
                  <Plus size={13} />
                  Create Month
                </button>
                <button
                  type="button"
                  onClick={() => openAddItemsModal()}
                  disabled={months.length === 0}
                  className={`px-2.5 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    isDarkMode
                      ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                      : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                  } disabled:opacity-50`}
                >
                  <Plus size={14} />
                  Add Daily Data
                </button>
              </>
            )}
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`p-2 rounded-sm border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
              feedback.type === 'success'
                ? isDarkMode
                  ? 'bg-[#064e3b]/40 border-[#107c10]/50 text-[#4ade80]'
                  : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]'
                : isDarkMode
                  ? 'bg-red-950/50 border-red-800/60 text-red-300'
                  : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            <div className="flex items-start sm:items-center gap-1.5">
              {feedback.type === 'success' ? (
                <CheckCircle2 size={14} className="shrink-0 mt-0.5 sm:mt-0" />
              ) : (
                <AlertCircle size={14} className="shrink-0 mt-0.5 sm:mt-0" />
              )}
              <div className="flex flex-col">
                <span className="font-medium">{feedback.message}</span>
                {needsScriptRedeploy && (
                  <span className="text-[11px] opacity-90">
                    Please copy the updated apps-script.gs from Database Settings and deploy a new version in Extensions &gt; Apps Script.
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-[11px] font-bold opacity-75 hover:opacity-100 px-1 self-end sm:self-center"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Months Strip (Default Hidden) */}
        <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col gap-2`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
                Months ({months.length})
              </span>
              {selectedMonth && (
                <span
                  className={`px-1.5 py-0.5 rounded-sm text-[10px] font-semibold border ${
                    isDarkMode
                      ? 'bg-[#064e3b]/30 border-[#107c10]/50 text-[#4ade80]'
                      : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]'
                  }`}
                >
                  Active View: {selectedMonth.monthName} ({selectedMonth.id})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {isLoading && (
                <span className={`text-[11px] flex items-center gap-1 ${mutedColor}`}>
                  <Loader2 size={12} className="animate-spin" />
                  Loading Daily Mill List...
                </span>
              )}
              <button
                type="button"
                onClick={() => setIsMonthsExpanded((prev) => !prev)}
                className={`px-2 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1 transition-colors ${
                  isDarkMode
                    ? 'bg-[#111827] border-[#334155] text-[#94a3b8] hover:bg-[#1a2333]'
                    : 'bg-[#fafbfc] border-[#e1e8ed] text-[#64748b] hover:bg-[#f4f7f6]'
                }`}
              >
                {isMonthsExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                {isMonthsExpanded ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {!isLoading && months.length === 0 ? (
            <div className={`p-4 rounded-sm border text-center flex flex-col items-center gap-2 ${subSurface}`}>
              <CalendarDays size={22} className="text-cyan-500" />
              <div className={`text-xs font-semibold ${titleColor}`}>No Months Created Yet</div>
              <p className={`text-[11px] ${mutedColor}`}>
                Start by creating a month (e.g., November), then add daily meal entries inside its All Month Data cell.
              </p>
              {canCreate && (
                <button
                  type="button"
                  onClick={openCreateMonthModal}
                  className={`px-3 py-1 rounded-sm text-xs font-bold flex items-center gap-1 ${
                    isDarkMode
                      ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                      : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                  }`}
                >
                  <Plus size={13} />
                  Create First Month
                </button>
              )}
            </div>
          ) : isMonthsExpanded ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
              {months.map((m, idx) => {
                const isSelected = String(m.sl) === String(selectedMonthSl);
                const palette = MONTH_CARD_PALETTES[idx % MONTH_CARD_PALETTES.length];
                const items = Array.isArray(m.allMonthData) ? m.allMonthData : [];
                const lunchSum = items.reduce((sum, it) => sum + toNumeric(it.Lunch), 0);
                const nastaSum = items.reduce((sum, it) => sum + toNumeric(it.Nasta), 0);
                const dinnerSum = items.reduce((sum, it) => sum + toNumeric(it.Dinner), 0);

                return (
                  <div
                    key={m.sl}
                    onClick={() => setSelectedMonthSl(m.sl)}
                    className={`p-2 rounded-sm border cursor-pointer transition-all flex flex-col gap-1.5 shadow-sm ${
                      isDarkMode ? palette.dark : palette.light
                    } ${
                      isSelected ? (isDarkMode ? palette.ringDark : palette.ringLight) : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold shrink-0 ${
                              isDarkMode ? palette.badgeDark : palette.badgeLight
                            }`}
                          >
                            SL #{m.sl}
                          </span>
                          <span className={`text-xs font-bold truncate ${titleColor}`}>{m.monthName}</span>
                        </div>
                        <div className={`text-[10px] font-mono truncate mt-0.5 ${mutedColor}`}>{m.id}</div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={(e) => openEditMonthModal(m, e)}
                            className={`p-1 rounded-sm ${
                              isDarkMode
                                ? 'text-[#3b82f6] hover:bg-[#1e293b]'
                                : 'text-[#3498db] hover:bg-[#ebf5ff]'
                            }`}
                            title="Edit Month"
                          >
                            <Edit2 size={12} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingMonth(m);
                            }}
                            className={`p-1 rounded-sm ${
                              isDarkMode
                                ? 'text-[#f87171] hover:bg-[#450a0a]'
                                : 'text-[#e74c3c] hover:bg-[#fdefed]'
                            }`}
                            title="Delete Month"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1 pt-1 border-t border-gray-200/60 dark:border-[#1a2333] text-[10px]">
                      <div>
                        <span className={`block ${mutedColor}`}>Rows</span>
                        <span className={`font-bold tabular-nums ${titleColor}`}>{items.length}</span>
                      </div>
                      <div>
                        <span className={`block ${mutedColor}`}>Lunch</span>
                        <span className={`font-bold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                          {lunchSum}
                        </span>
                      </div>
                      <div>
                        <span className={`block ${mutedColor}`}>Nasta</span>
                        <span className={`font-bold tabular-nums ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                          {nastaSum}
                        </span>
                      </div>
                      <div>
                        <span className={`block ${mutedColor}`}>Dinner</span>
                        <span className={`font-bold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                          {dinnerSum}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        {/* Selected Month All Month Data Section */}
        {selectedMonth && (
          <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col gap-2`}>
            {/* Selected Month Toolbar & Totals */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-[#1a2333]">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`p-1.5 rounded-sm ${
                    isDarkMode ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-100 text-cyan-700'
                  }`}
                >
                  <Layers size={15} />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
                      {selectedMonth.monthName} — All Month Data
                    </h3>
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-sm border ${subSurface} ${mutedColor}`}>
                      {selectedMonth.id}
                    </span>
                  </div>
                  {showAdminAudit && (
                    <div className={`text-[10px] ${mutedColor}`}>
                      Created: {selectedMonth.creatorName || '-'} ({selectedMonth.creatorUserId || '-'})
                      {selectedMonth.updatorName ? ` • Updated: ${selectedMonth.updatorName}` : ''}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={String(selectedMonth.sl)}
                  onChange={(e) => setSelectedMonthSl(e.target.value)}
                  aria-label="Select Month"
                  className={`px-2 py-1 border rounded-sm text-xs font-semibold outline-none transition-colors ${
                    isDarkMode
                      ? 'bg-[#111827] border-[#334155] text-[#f8fafc] focus:border-[#4ade80]'
                      : 'bg-white border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'
                  }`}
                >
                  {months.map((m) => (
                    <option key={m.sl} value={String(m.sl)}>
                      {m.monthName} ({m.id})
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search size={12} className={`absolute left-2 top-1/2 -translate-y-1/2 ${mutedColor}`} />
                  <input
                    type="text"
                    value={itemSearch}
                    onChange={(e) => setItemSearch(e.target.value)}
                    placeholder="Filter date, type, ID..."
                    className={`pl-6 pr-2 py-1 border rounded-sm text-xs outline-none w-44 ${
                      isDarkMode
                        ? 'bg-[#111827] border-[#334155] text-[#f8fafc] focus:border-[#4ade80]'
                        : 'bg-white border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'
                    }`}
                  />
                </div>
                {canCreate && (
                  <button
                    type="button"
                    onClick={() => openAddItemsModal(selectedMonth)}
                    className={`px-2.5 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      isDarkMode
                        ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                        : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                    }`}
                  >
                    <Plus size={13} />
                    Add to {selectedMonth.monthName}
                  </button>
                )}
              </div>
            </div>

            {/* Selected Month KPI Mini Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div
                className={`p-2 rounded-sm border shadow-sm flex items-center justify-between transition-colors ${
                  isDarkMode
                    ? 'bg-gradient-to-br from-cyan-950/55 via-[#0d121c] to-[#0f172a] border-cyan-500/45'
                    : 'bg-gradient-to-br from-cyan-50 via-white to-cyan-100/75 border-cyan-200'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-bold uppercase ${isDarkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>
                    Total Entries
                  </div>
                  <div className={`text-base font-extrabold tabular-nums ${isDarkMode ? 'text-cyan-400' : 'text-cyan-700'}`}>
                    {monthTotals.count}
                  </div>
                </div>
                <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-cyan-500/25 text-cyan-300' : 'bg-cyan-600 text-white'}`}>
                  <CalendarDays size={15} />
                </span>
              </div>

              <div
                className={`p-2 rounded-sm border shadow-sm flex items-center justify-between transition-colors ${
                  isDarkMode
                    ? 'bg-gradient-to-br from-[#064e3b]/55 via-[#0d121c] to-[#022c22]/60 border-[#107c10]/50'
                    : 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/75 border-[#a7f3d0]'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-bold uppercase ${isDarkMode ? 'text-[#6ee7b7]' : 'text-[#047857]'}`}>
                    Total Lunch
                  </div>
                  <div className={`text-base font-extrabold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                    {monthTotals.lunch}
                  </div>
                </div>
                <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'}`}>
                  <Utensils size={15} />
                </span>
              </div>

              <div
                className={`p-2 rounded-sm border shadow-sm flex items-center justify-between transition-colors ${
                  isDarkMode
                    ? 'bg-gradient-to-br from-orange-950/55 via-[#0d121c] to-[#0f172a] border-orange-500/45'
                    : 'bg-gradient-to-br from-orange-50 via-white to-orange-100/75 border-orange-200'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-bold uppercase ${isDarkMode ? 'text-orange-300' : 'text-orange-700'}`}>
                    Total Nasta
                  </div>
                  <div className={`text-base font-extrabold tabular-nums ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                    {monthTotals.nasta}
                  </div>
                </div>
                <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-orange-500/25 text-orange-300' : 'bg-orange-500 text-white'}`}>
                  <Coffee size={15} />
                </span>
              </div>

              <div
                className={`p-2 rounded-sm border shadow-sm flex items-center justify-between transition-colors ${
                  isDarkMode
                    ? 'bg-gradient-to-br from-sky-950/55 via-[#0d121c] to-[#0f172a] border-sky-500/45'
                    : 'bg-gradient-to-br from-sky-50 via-white to-sky-100/75 border-sky-200'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-bold uppercase ${isDarkMode ? 'text-sky-300' : 'text-sky-700'}`}>
                    Total Dinner
                  </div>
                  <div className={`text-base font-extrabold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                    {monthTotals.dinner}
                  </div>
                </div>
                <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-sky-500/25 text-sky-300' : 'bg-sky-500 text-white'}`}>
                  <DinnerIcon size={15} />
                </span>
              </div>

              <div
                className={`p-2 rounded-sm border shadow-sm flex items-center justify-between col-span-2 sm:col-span-1 transition-colors ${
                  isDarkMode
                    ? 'bg-gradient-to-br from-amber-950/55 via-[#0d121c] to-[#0f172a] border-amber-500/45'
                    : 'bg-gradient-to-br from-amber-50 via-white to-amber-100/75 border-amber-200'
                }`}
              >
                <div>
                  <div className={`text-[10px] font-bold uppercase ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                    Combined Meals
                  </div>
                  <div className={`text-base font-extrabold tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                    {monthTotals.total}
                  </div>
                </div>
                <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-amber-500/25 text-amber-300' : 'bg-amber-500 text-white'}`}>
                  <Layers size={15} />
                </span>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden flex flex-col gap-1.5 max-h-[460px] overflow-y-auto pr-0.5">
              {filteredItems.length === 0 ? (
                <div className={`p-3 text-center text-xs ${mutedColor}`}>
                  No entries found in {selectedMonth.monthName}. Click &ldquo;Add to {selectedMonth.monthName}&rdquo; to append data.
                </div>
              ) : (
                filteredItems.map((item) => (
                  <div key={item.SL} className={`p-2 rounded-sm border shadow-sm flex flex-col gap-1 ${getMobileCardTint(item.Type, isDarkMode)}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold ${mutedColor}`}>#{item.SL}</span>
                        <span className={`text-xs font-bold ${titleColor}`}>{item.Date || '-'}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-sm text-[10px] font-semibold ${
                            isDarkMode ? 'bg-[#1a2333] text-cyan-300' : 'bg-cyan-50 text-cyan-700'
                          }`}
                        >
                          {item.Type || '-'}
                        </span>
                      </div>
                      <span className={`text-[10px] font-mono ${mutedColor}`}>{item.ID || '-'}</span>
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-gray-200/50 dark:border-[#1a2333]">
                      <div className="flex items-center gap-2.5 text-xs">
                        <span>
                          <span className={mutedColor}>Lunch: </span>
                          <strong className={isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}>
                            {item.Lunch || '0'}
                          </strong>
                        </span>
                        <span>
                          <span className={mutedColor}>Nasta: </span>
                          <strong className={isDarkMode ? 'text-orange-400' : 'text-orange-600'}>
                            {item.Nasta || '0'}
                          </strong>
                        </span>
                        <span>
                          <span className={mutedColor}>Dinner: </span>
                          <strong className={isDarkMode ? 'text-sky-400' : 'text-sky-600'}>
                            {item.Dinner || '0'}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditItemModal(item)}
                            className={`p-1 rounded-sm ${
                              isDarkMode ? 'bg-[#1a2333] text-[#3b82f6]' : 'bg-[#ebf5ff] text-[#3498db]'
                            }`}
                          >
                            <Edit2 size={13} />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeletingItem(item)}
                            className={`p-1 rounded-sm ${
                              isDarkMode ? 'bg-[#450a0a] text-[#f87171]' : 'bg-[#fdefed] text-[#e74c3c]'
                            }`}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto max-h-[460px] overflow-y-auto p-1">
              <table className="w-full border-collapse text-xs min-w-max">
                <thead className={`sticky top-0 z-10 ${isDarkMode ? 'bg-[#1a2333]' : 'bg-[#fafbfc]'}`}>
                  <tr
                    className={`${
                      isDarkMode ? 'bg-[#1a2333] border-[#334155]' : 'bg-[#fafbfc] border-[#e1e8ed]'
                    } border-y`}
                  >
                    <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>SL</th>
                    <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>ID</th>
                    <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>Date</th>
                    <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>Type</th>
                    <th className={`text-right p-1 font-semibold ${mutedColor} whitespace-nowrap`}>Lunch</th>
                    <th className={`text-right p-1 font-semibold ${mutedColor} whitespace-nowrap`}>Nasta</th>
                    <th className={`text-right p-1 font-semibold ${mutedColor} whitespace-nowrap`}>Dinner</th>
                    <th className={`text-right p-1 font-semibold ${mutedColor} whitespace-nowrap`}>Actions</th>
                    {showAdminAudit && (
                      <>
                        <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>
                          Creator Date
                        </th>
                        <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>
                          Creator Name
                        </th>
                        <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>
                          Creator User ID
                        </th>
                        <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>
                          Updator Date
                        </th>
                        <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>
                          Updator Name
                        </th>
                        <th className={`text-left p-1 font-semibold ${mutedColor} whitespace-nowrap`}>
                          Updator User ID
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={showAdminAudit ? 14 : 8}
                        className={`p-1 text-center text-xs ${mutedColor}`}
                      >
                        No entries found in {selectedMonth.monthName}. Click &ldquo;Add to {selectedMonth.monthName}&rdquo; to append data to All Month Data.
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => (
                      <tr
                        key={item.SL}
                        className={`${
                          isDarkMode
                            ? 'hover:bg-[#1a2333] border-[#1a2333]'
                            : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'
                        } transition-colors border-b last:border-b-0`}
                      >
                        <td className={`p-1 font-semibold ${mutedColor} whitespace-nowrap`}>{item.SL}</td>
                        <td className={`p-1 font-mono text-[11px] ${mutedColor} whitespace-nowrap`}>
                          {item.ID || '-'}
                        </td>
                        <td className={`p-1 font-medium ${titleColor} whitespace-nowrap`}>{item.Date || '-'}</td>
                        <td className="p-1 whitespace-nowrap">
                          <span
                            className={`px-1.5 py-0.5 rounded-sm text-[10px] font-semibold ${
                              isDarkMode ? 'bg-[#1a2333] text-cyan-300' : 'bg-cyan-50 text-cyan-700'
                            }`}
                          >
                            {item.Type || '-'}
                          </span>
                        </td>
                        <td
                          className={`p-1 text-right font-bold tabular-nums whitespace-nowrap ${
                            isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'
                          }`}
                        >
                          {item.Lunch || '-'}
                        </td>
                        <td
                          className={`p-1 text-right font-bold tabular-nums whitespace-nowrap ${
                            isDarkMode ? 'text-orange-400' : 'text-orange-600'
                          }`}
                        >
                          {item.Nasta || '-'}
                        </td>
                        <td
                          className={`p-1 text-right font-bold tabular-nums whitespace-nowrap ${
                            isDarkMode ? 'text-sky-400' : 'text-sky-600'
                          }`}
                        >
                          {item.Dinner || '-'}
                        </td>
                        <td className="p-1 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openEditItemModal(item)}
                                className={`p-1 rounded-sm transition-colors ${
                                  isDarkMode
                                    ? 'text-[#3b82f6] hover:bg-[#1e293b]'
                                    : 'text-[#3498db] hover:bg-[#ebf5ff]'
                                }`}
                                title="Edit Entry"
                              >
                                <Edit2 size={14} />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => setDeletingItem(item)}
                                className={`p-1 rounded-sm transition-colors ${
                                  isDarkMode
                                    ? 'text-[#f87171] hover:bg-[#450a0a]'
                                    : 'text-[#e74c3c] hover:bg-[#fdefed]'
                                }`}
                                title="Delete Entry"
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                        {showAdminAudit && (
                          <>
                            <td className={`p-1 ${mutedColor} whitespace-nowrap`}>
                              {item['Creator Date'] ? new Date(item['Creator Date']).toLocaleString() : '-'}
                            </td>
                            <td className={`p-1 ${mutedColor} whitespace-nowrap`}>
                              {item['Creator Name'] || '-'}
                            </td>
                            <td className={`p-1 ${mutedColor} whitespace-nowrap`}>
                              {item['Creator User ID'] || '-'}
                            </td>
                            <td className={`p-1 ${mutedColor} whitespace-nowrap`}>
                              {item['Updator Date'] ? new Date(item['Updator Date']).toLocaleString() : '-'}
                            </td>
                            <td className={`p-1 ${mutedColor} whitespace-nowrap`}>
                              {item['Updator Name'] || '-'}
                            </td>
                            <td className={`p-1 ${mutedColor} whitespace-nowrap`}>
                              {item['Updator User ID'] || '-'}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Unique Date Wise Summary Section */}
        {selectedMonth && (
          <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col gap-2`}>
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-[#1a2333]">
              <div className="flex items-center gap-2">
                <span
                  className={`p-1.5 rounded-sm ${
                    isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-[#107c10]'
                  }`}
                >
                  <CalendarDays size={15} />
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
                      {selectedMonth.monthName} — Unique Date Wise Summary
                    </h3>
                    <span
                      className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-sm border tabular-nums ${
                        isDarkMode
                          ? 'bg-[#064e3b]/30 border-[#107c10]/50 text-[#4ade80]'
                          : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]'
                      }`}
                    >
                      {uniqueDateSummary.length} {uniqueDateSummary.length === 1 ? 'Date' : 'Dates'}
                    </span>
                  </div>
                  <p className={`text-[11px] ${mutedColor}`}>
                    Aggregated Lunch, Nasta, Dinner, and Total per unique date for {selectedMonth.monthName}.
                  </p>
                </div>
              </div>
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-sm border ${subSurface} ${mutedColor}`}>
                {selectedMonth.id}
              </span>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden flex flex-col gap-1.5 max-h-[420px] overflow-y-auto pr-0.5">
              {uniqueDateSummary.length === 0 ? (
                <div className={`p-3 text-center text-xs ${mutedColor}`}>
                  No unique dates found in {selectedMonth.monthName}.
                </div>
              ) : (
                uniqueDateSummary.map((row) => (
                  <div
                    key={row.date}
                    className={`p-2 rounded-sm border shadow-sm flex flex-col gap-1 ${
                      isDarkMode
                        ? 'bg-gradient-to-br from-[#064e3b]/30 via-[#0d121c] to-[#0f172a] border-[#1f293d]'
                        : 'bg-gradient-to-br from-[#f0fdf4] via-white to-[#ecfeff]/60 border-[#e1e8ed]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold tabular-nums ${mutedColor}`}>#{row.sl}</span>
                        <span className={`text-xs font-bold ${titleColor}`}>{row.date}</span>
                      </div>
                      <span
                        className={`text-xs font-extrabold tabular-nums px-1.5 py-0.5 rounded-sm ${
                          isDarkMode ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        Total: {row.total}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-center pt-1 border-t border-gray-200/50 dark:border-[#1a2333] text-[11px]">
                      <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 p-1 rounded-sm">
                        <span className="block font-bold text-xs tabular-nums">{row.lunch}</span>
                        <span className="text-[10px]">Lunch</span>
                      </div>
                      <div className="bg-orange-500/10 text-orange-600 dark:text-orange-400 p-1 rounded-sm">
                        <span className="block font-bold text-xs tabular-nums">{row.nasta}</span>
                        <span className="text-[10px]">Nasta</span>
                      </div>
                      <div className="bg-sky-500/10 text-sky-600 dark:text-sky-400 p-1 rounded-sm">
                        <span className="block font-bold text-xs tabular-nums">{row.dinner}</span>
                        <span className="text-[10px]">Dinner</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto max-h-[420px] overflow-y-auto p-1">
              <table className="w-full border-collapse text-xs min-w-max">
                <thead className={`sticky top-0 z-10 ${isDarkMode ? 'bg-[#1a2333]' : 'bg-[#fafbfc]'}`}>
                  <tr
                    className={`${
                      isDarkMode ? 'bg-[#1a2333] border-[#334155]' : 'bg-[#fafbfc] border-[#e1e8ed]'
                    } border-y`}
                  >
                    <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>SL</th>
                    <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>Date</th>
                    <th
                      className={`text-right p-1.5 font-semibold whitespace-nowrap ${
                        isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'
                      }`}
                    >
                      Lunch
                    </th>
                    <th
                      className={`text-right p-1.5 font-semibold whitespace-nowrap ${
                        isDarkMode ? 'text-orange-400' : 'text-orange-600'
                      }`}
                    >
                      Nasta
                    </th>
                    <th
                      className={`text-right p-1.5 font-semibold whitespace-nowrap ${
                        isDarkMode ? 'text-sky-400' : 'text-sky-600'
                      }`}
                    >
                      Dinner
                    </th>
                    <th
                      className={`text-right p-1.5 font-semibold whitespace-nowrap ${
                        isDarkMode ? 'text-amber-400' : 'text-amber-700'
                      }`}
                    >
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {uniqueDateSummary.length === 0 ? (
                    <tr>
                      <td colSpan={6} className={`p-3 text-center text-xs ${mutedColor}`}>
                        No unique dates available for {selectedMonth.monthName}.
                      </td>
                    </tr>
                  ) : (
                    <>
                      {uniqueDateSummary.map((row) => (
                        <tr
                          key={row.date}
                          className={`${
                            isDarkMode
                              ? 'hover:bg-[#1a2333] border-[#1a2333]'
                              : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'
                          } transition-colors border-b`}
                        >
                          <td className={`p-1.5 font-semibold tabular-nums ${mutedColor} whitespace-nowrap`}>
                            {row.sl}
                          </td>
                          <td className={`p-1.5 font-bold ${titleColor} whitespace-nowrap`}>{row.date}</td>
                          <td
                            className={`p-1.5 text-right font-bold tabular-nums whitespace-nowrap ${
                              isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'
                            }`}
                          >
                            {row.lunch}
                          </td>
                          <td
                            className={`p-1.5 text-right font-bold tabular-nums whitespace-nowrap ${
                              isDarkMode ? 'text-orange-400' : 'text-orange-600'
                            }`}
                          >
                            {row.nasta}
                          </td>
                          <td
                            className={`p-1.5 text-right font-bold tabular-nums whitespace-nowrap ${
                              isDarkMode ? 'text-sky-400' : 'text-sky-600'
                            }`}
                          >
                            {row.dinner}
                          </td>
                          <td
                            className={`p-1.5 text-right font-extrabold tabular-nums whitespace-nowrap ${
                              isDarkMode ? 'text-amber-400' : 'text-amber-700'
                            }`}
                          >
                            {row.total}
                          </td>
                        </tr>
                      ))}
                      <tr className={`${isDarkMode ? 'bg-[#111827] font-bold' : 'bg-gray-100 font-bold'}`}>
                        <td colSpan={2} className={`p-1.5 text-right ${titleColor}`}>
                          {selectedMonth.monthName} Total:
                        </td>
                        <td
                          className={`p-1.5 text-right tabular-nums text-sm ${
                            isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'
                          }`}
                        >
                          {uniqueDateTotals.lunch}
                        </td>
                        <td
                          className={`p-1.5 text-right tabular-nums text-sm ${
                            isDarkMode ? 'text-orange-400' : 'text-orange-600'
                          }`}
                        >
                          {uniqueDateTotals.nasta}
                        </td>
                        <td
                          className={`p-1.5 text-right tabular-nums text-sm ${
                            isDarkMode ? 'text-sky-400' : 'text-sky-600'
                          }`}
                        >
                          {uniqueDateTotals.dinner}
                        </td>
                        <td
                          className={`p-1.5 text-right tabular-nums text-sm ${
                            isDarkMode ? 'text-amber-400' : 'text-amber-700'
                          }`}
                        >
                          {uniqueDateTotals.total}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </motion.div>

      {/* Create / Edit Month Modal */}
      <AnimatePresence>
        {monthModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isSavingMonth && setMonthModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className={`relative w-full max-w-sm rounded-sm border shadow-xl overflow-hidden ${cardSurface}`}
            >
              <div
                className={`flex items-center justify-between p-2.5 border-b ${
                  isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'
                }`}
              >
                <h3 className={`text-sm font-bold ${titleColor}`}>
                  {editingMonth ? `Edit Month (SL #${editingMonth.sl})` : 'Create New Month'}
                </h3>
                <button
                  type="button"
                  disabled={isSavingMonth}
                  onClick={() => setMonthModalOpen(false)}
                  className={`p-1 rounded-sm ${mutedColor} hover:opacity-80`}
                >
                  <X size={15} />
                </button>
              </div>
              <form onSubmit={handleSaveMonth} className="p-3 flex flex-col gap-2.5">
                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2 flex flex-col gap-1">
                    <label className={`text-[11px] font-semibold ${mutedColor}`}>Month Name</label>
                    <select
                      value={monthNameInput}
                      onChange={(e) => handleMonthNameChange(e.target.value)}
                      className={inputClass}
                      required
                    >
                      {!MONTH_OPTIONS.includes(monthNameInput) && monthNameInput && (
                        <option value={monthNameInput}>{monthNameInput}</option>
                      )}
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className={`text-[11px] font-semibold ${mutedColor}`}>Year</label>
                    <input
                      type="number"
                      min={2000}
                      max={2100}
                      value={monthYearInput}
                      onChange={(e) => handleMonthYearChange(Number(e.target.value))}
                      className={inputClass}
                      required
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className={`text-[11px] font-semibold ${mutedColor}`}>
                    Month ID {editingMonth ? '(Locked)' : ''}
                  </label>
                  <input
                    type="text"
                    value={monthIdInput}
                    disabled={Boolean(editingMonth)}
                    readOnly={Boolean(editingMonth)}
                    onChange={(e) => {
                      if (editingMonth) return;
                      setMonthIdInput(e.target.value);
                      setMonthIdManuallyEdited(true);
                    }}
                    placeholder={`e.g., dailymill${new Date().getFullYear()}${getMonthNumberSuffix(monthNameInput)}`}
                    className={`${inputClass} font-mono ${
                      editingMonth ? 'opacity-60 cursor-not-allowed' : ''
                    }`}
                    required
                  />
                  <span className={`text-[10px] ${mutedColor}`}>
                    {editingMonth
                      ? 'Month ID is locked during edit.'
                      : `Automatically uses running year (${new Date().getFullYear()}) or selected Year.`}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={isSavingMonth}
                    onClick={() => setMonthModalOpen(false)}
                    className={`px-3 py-1 rounded-sm border text-xs font-medium ${
                      isDarkMode
                        ? 'border-[#334155] text-[#cbd5e1] hover:bg-[#1a2333]'
                        : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingMonth}
                    className={`px-3 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 ${
                      isDarkMode
                        ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                        : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                    } disabled:opacity-50`}
                  >
                    {isSavingMonth ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    {isSavingMonth ? 'Saving...' : 'Save Month'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Multiple Daily Entries Modal (Appends into All Month Data cell) */}
      <AnimatePresence>
        {addItemsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isSavingItems && setAddItemsModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className={`relative w-full max-w-2xl rounded-sm border shadow-xl overflow-hidden flex flex-col max-h-[90vh] ${cardSurface}`}
            >
              <div
                className={`flex items-center justify-between p-2.5 border-b shrink-0 ${
                  isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'
                }`}
              >
                <div>
                  <h3 className={`text-sm font-bold ${titleColor}`}>Add Data to All Month Data</h3>
                  <p className={`text-[10px] ${mutedColor}`}>
                    New entries append alongside existing records inside the selected month&apos;s cell.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSavingItems}
                  onClick={() => setAddItemsModalOpen(false)}
                  className={`p-1 rounded-sm ${mutedColor} hover:opacity-80`}
                >
                  <X size={15} />
                </button>
              </div>

              <form onSubmit={handleSaveNewItems} className="p-3 flex flex-col gap-2.5 overflow-y-auto">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div className="flex flex-col gap-1 flex-1">
                    <label className={`text-[11px] font-semibold ${mutedColor}`}>Select Month</label>
                    <select
                      value={targetMonthSl}
                      onChange={(e) => setTargetMonthSl(e.target.value)}
                      className={inputClass}
                      required
                    >
                      {months.map((m) => (
                        <option key={m.sl} value={String(m.sl)}>
                          SL #{m.sl} — {m.monthName} ({m.id}) [{m.allMonthData?.length || 0} existing]
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={addDraftRow}
                    className={`px-2.5 py-1.5 rounded-sm border text-xs font-semibold flex items-center gap-1 shrink-0 ${
                      isDarkMode
                        ? 'bg-cyan-950/50 border-cyan-500/40 text-cyan-300 hover:bg-cyan-900/60'
                        : 'bg-cyan-50 border-cyan-200 text-cyan-700 hover:bg-cyan-100'
                    }`}
                  >
                    <Plus size={13} />
                    Add Another Row
                  </button>
                </div>

                <div className="flex flex-col gap-2">
                  {draftItems.map((row, idx) => (
                    <div key={idx} className={`p-2 rounded-sm border ${subSurface} flex flex-col gap-1.5`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold uppercase ${mutedColor}`}>
                          New Row #{idx + 1}
                        </span>
                        {draftItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDraftRow(idx)}
                            className="text-[10px] text-red-500 hover:underline font-semibold"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
                        <div className="flex flex-col gap-0.5">
                          <label className={`text-[10px] font-semibold ${mutedColor}`}>Date</label>
                          <input
                            type="date"
                            value={row.Date}
                            onChange={(e) => updateDraftRow(idx, 'Date', e.target.value)}
                            className={inputClass}
                            required
                          />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <label className={`text-[10px] font-semibold ${mutedColor}`}>Type</label>
                          <select
                            value={row.Type}
                            onChange={(e) => updateDraftRow(idx, 'Type', e.target.value)}
                            className={inputClass}
                            required
                          >
                            {TYPE_OPTIONS.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <label className={`text-[10px] font-semibold ${mutedColor}`}>Lunch</label>
                          <input
                            type="text"
                            value={row.Lunch}
                            onChange={(e) => updateDraftRow(idx, 'Lunch', e.target.value)}
                            placeholder="0"
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <label className={`text-[10px] font-semibold ${mutedColor}`}>Nasta</label>
                          <input
                            type="text"
                            value={row.Nasta}
                            onChange={(e) => updateDraftRow(idx, 'Nasta', e.target.value)}
                            placeholder="0"
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <label className={`text-[10px] font-semibold ${mutedColor}`}>Dinner</label>
                          <input
                            type="text"
                            value={row.Dinner}
                            onChange={(e) => updateDraftRow(idx, 'Dinner', e.target.value)}
                            placeholder="0"
                            className={inputClass}
                          />
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <label className={`text-[10px] font-semibold ${mutedColor}`}>ID (Optional)</label>
                          <input
                            type="text"
                            value={row.ID}
                            onChange={(e) => updateDraftRow(idx, 'ID', e.target.value)}
                            placeholder="Auto"
                            className={`${inputClass} font-mono`}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={isSavingItems}
                    onClick={() => setAddItemsModalOpen(false)}
                    className={`px-3 py-1 rounded-sm border text-xs font-medium ${
                      isDarkMode
                        ? 'border-[#334155] text-[#cbd5e1] hover:bg-[#1a2333]'
                        : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingItems}
                    className={`px-3 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 ${
                      isDarkMode
                        ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                        : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                    } disabled:opacity-50`}
                  >
                    {isSavingItems ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    {isSavingItems ? 'Appending...' : `Save ${draftItems.length} ${draftItems.length === 1 ? 'Entry' : 'Entries'}`}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Single Daily Entry Modal */}
      <AnimatePresence>
        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isUpdatingItem && setEditingItem(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className={`relative w-full max-w-md rounded-sm border shadow-xl overflow-hidden ${cardSurface}`}
            >
              <div
                className={`flex items-center justify-between p-2.5 border-b ${
                  isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'
                }`}
              >
                <h3 className={`text-sm font-bold ${titleColor}`}>
                  Edit Entry (SL #{editingItem.SL})
                </h3>
                <button
                  type="button"
                  disabled={isUpdatingItem}
                  onClick={() => setEditingItem(null)}
                  className={`p-1 rounded-sm ${mutedColor} hover:opacity-80`}
                >
                  <X size={15} />
                </button>
              </div>
              <form onSubmit={handleSaveEditItem} className="p-3 flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label className={`text-[11px] font-semibold ${mutedColor}`}>Date</label>
                    <input
                      type="date"
                      value={editItemForm.Date}
                      onChange={(e) => setEditItemForm((p) => ({ ...p, Date: e.target.value }))}
                      className={inputClass}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className={`text-[11px] font-semibold ${mutedColor}`}>Type</label>
                    <select
                      value={editItemForm.Type}
                      onChange={(e) => setEditItemForm((p) => ({ ...p, Type: e.target.value }))}
                      className={inputClass}
                      required
                    >
                      {!TYPE_OPTIONS.includes(editItemForm.Type) && editItemForm.Type && (
                        <option value={editItemForm.Type}>{editItemForm.Type}</option>
                      )}
                      {TYPE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-2 col-span-2">
                    <div className="flex flex-col gap-1">
                      <label className={`text-[11px] font-semibold ${mutedColor}`}>Lunch</label>
                      <input
                        type="text"
                        value={editItemForm.Lunch}
                        onChange={(e) => setEditItemForm((p) => ({ ...p, Lunch: e.target.value }))}
                        placeholder="0"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={`text-[11px] font-semibold ${mutedColor}`}>Nasta</label>
                      <input
                        type="text"
                        value={editItemForm.Nasta}
                        onChange={(e) => setEditItemForm((p) => ({ ...p, Nasta: e.target.value }))}
                        placeholder="0"
                        className={inputClass}
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className={`text-[11px] font-semibold ${mutedColor}`}>Dinner</label>
                      <input
                        type="text"
                        value={editItemForm.Dinner}
                        onChange={(e) => setEditItemForm((p) => ({ ...p, Dinner: e.target.value }))}
                        placeholder="0"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <label className={`text-[11px] font-semibold ${mutedColor}`}>Entry ID (Locked)</label>
                  <input
                    type="text"
                    value={editItemForm.ID}
                    disabled
                    readOnly
                    className={`${inputClass} font-mono opacity-60 cursor-not-allowed`}
                  />
                </div>
                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={isUpdatingItem}
                    onClick={() => setEditingItem(null)}
                    className={`px-3 py-1 rounded-sm border text-xs font-medium ${
                      isDarkMode
                        ? 'border-[#334155] text-[#cbd5e1] hover:bg-[#1a2333]'
                        : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingItem}
                    className={`px-3 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 ${
                      isDarkMode
                        ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                        : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                    } disabled:opacity-50`}
                  >
                    {isUpdatingItem ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    {isUpdatingItem ? 'Updating...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Month Confirmation Modal */}
      <AnimatePresence>
        {deletingMonth && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isDeletingMonth && setDeletingMonth(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-sm rounded-sm border shadow-xl p-3 flex flex-col gap-2.5 ${cardSurface}`}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={18} />
                <div>
                  <h4 className={`text-sm font-bold ${titleColor}`}>Delete Month?</h4>
                  <p className={`text-xs mt-0.5 ${mutedColor}`}>
                    Remove <strong className={titleColor}>{deletingMonth.monthName}</strong> (SL #{deletingMonth.sl}) and all{' '}
                    {deletingMonth.allMonthData?.length || 0} entries stored in its All Month Data cell?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  disabled={isDeletingMonth}
                  onClick={() => setDeletingMonth(null)}
                  className={`px-3 py-1 rounded-sm border text-xs font-medium ${
                    isDarkMode
                      ? 'border-[#334155] text-[#cbd5e1] hover:bg-[#1a2333]'
                      : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingMonth}
                  onClick={handleDeleteMonthConfirm}
                  className="px-3 py-1 rounded-sm bg-red-600 text-white text-xs font-bold hover:bg-red-700 flex items-center gap-1 disabled:opacity-50"
                >
                  {isDeletingMonth && <Loader2 size={12} className="animate-spin" />}
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Daily Item Confirmation Modal */}
      <AnimatePresence>
        {deletingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isDeletingItem && setDeletingItem(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-sm rounded-sm border shadow-xl p-3 flex flex-col gap-2.5 ${cardSurface}`}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={18} />
                <div>
                  <h4 className={`text-sm font-bold ${titleColor}`}>Delete Daily Entry?</h4>
                  <p className={`text-xs mt-0.5 ${mutedColor}`}>
                    Remove entry SL #{deletingItem.SL} ({deletingItem.Date || 'No Date'} — {deletingItem.Type}) from{' '}
                    {selectedMonth?.monthName}?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  disabled={isDeletingItem}
                  onClick={() => setDeletingItem(null)}
                  className={`px-3 py-1 rounded-sm border text-xs font-medium ${
                    isDarkMode
                      ? 'border-[#334155] text-[#cbd5e1] hover:bg-[#1a2333]'
                      : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeletingItem}
                  onClick={handleDeleteItemConfirm}
                  className="px-3 py-1 rounded-sm bg-red-600 text-white text-xs font-bold hover:bg-red-700 flex items-center gap-1 disabled:opacity-50"
                >
                  {isDeletingItem && <Loader2 size={12} className="animate-spin" />}
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
