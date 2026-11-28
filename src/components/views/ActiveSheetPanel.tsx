import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Layers,
  Plus,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Edit2,
  Trash2,
  ExternalLink,
  Loader2,
  X,
  Check,
  FileSpreadsheet,
  Power,
} from 'lucide-react';
import { SettingSheetEntry, User } from '../../types';
import { api } from '../../lib/api';
import { getCachedActiveSheets, saveCachedActiveSheets } from '../../lib/dbSettings';

interface ActiveSheetPanelProps {
  user: User;
  canEditDb: boolean;
  showAuditColumns: boolean;
  examinersCount: number;
  isCacheLoading: boolean;
  syncTimer: number;
  onSyncExaminers: () => Promise<{ success: boolean; count?: number; error?: string } | void>;
  onBack: () => void;
  isDarkMode?: boolean;
}

function toSpreadsheetHref(urlOrId: string): string {
  const trimmed = (urlOrId || '').trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `https://docs.google.com/spreadsheets/d/${encodeURIComponent(trimmed)}/edit`;
}

export default function ActiveSheetPanel({
  user,
  canEditDb,
  showAuditColumns,
  examinersCount,
  isCacheLoading,
  syncTimer,
  onSyncExaminers,
  onBack,
  isDarkMode = false,
}: ActiveSheetPanelProps) {
  const [rows, setRows] = useState<SettingSheetEntry[]>(() => getCachedActiveSheets() ?? []);
  const [isLoading, setIsLoading] = useState<boolean>(() => getCachedActiveSheets() === null);
  const [isSyncingNow, setIsSyncingNow] = useState<boolean>(false);
  const [activatingSl, setActivatingSl] = useState<string | number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [needsScriptRedeploy, setNeedsScriptRedeploy] = useState<boolean>(false);

  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingRow, setEditingRow] = useState<SettingSheetEntry | null>(null);
  const [deletingRow, setDeletingRow] = useState<SettingSheetEntry | null>(null);

  const [formUrl, setFormUrl] = useState<string>('');
  const [formSheetName, setFormSheetName] = useState<string>('Examiner Information');
  const [formStatus, setFormStatus] = useState<'Active' | 'Inactive'>('Inactive');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchSettingsRows = useCallback(async (options?: { silent?: boolean }) => {
    const silent = Boolean(options?.silent);
    if (!silent) {
      setIsLoading(true);
    }
    try {
      const res = await api.getSettingsSheet();
      if (res.success && Array.isArray(res.data)) {
        setRows(res.data);
        saveCachedActiveSheets(res.data);
        setNeedsScriptRedeploy(false);
      } else if (!silent) {
        const errMsg = res.error || 'Failed to load Settings sheet.';
        if (errMsg.toLowerCase().includes('invalid action')) {
          setNeedsScriptRedeploy(true);
        }
        setFeedback({ type: 'error', message: errMsg });
      }
    } catch {
      if (!silent) {
        setFeedback({ type: 'error', message: 'Network error while reading Settings sheet.' });
      }
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (getCachedActiveSheets() === null) {
      fetchSettingsRows({ silent: false });
    } else {
      fetchSettingsRows({ silent: true });
    }
  }, [fetchSettingsRows]);

  const activeRow = useMemo(
    () => rows.find((r) => String(r.status || '').trim().toLowerCase() === 'active') || null,
    [rows]
  );

  const openAddModal = () => {
    setEditingRow(null);
    setFormUrl('');
    setFormSheetName('Examiner Information');
    setFormStatus(rows.length === 0 ? 'Active' : 'Inactive');
    setIsModalOpen(true);
  };

  const openEditModal = (row: SettingSheetEntry) => {
    setEditingRow(row);
    setFormUrl(row.googleSheetUrl || '');
    setFormSheetName(row.sheetName || '');
    setFormStatus(String(row.status || '').trim().toLowerCase() === 'active' ? 'Active' : 'Inactive');
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditDb) return;
    const trimmedUrl = formUrl.trim();
    const trimmedSheetName = formSheetName.trim();
    if (!trimmedUrl || !trimmedSheetName) {
      setFeedback({ type: 'error', message: 'Google Sheet URL / ID and Sheet Name are required.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    try {
      const nowIso = new Date().toISOString();
      if (editingRow) {
        const res = await api.updateSettingSheet({
          ...editingRow,
          googleSheetUrl: trimmedUrl,
          sheetName: trimmedSheetName,
          status: formStatus,
          updatorDate: nowIso,
          updatorName: user?.fullName || 'System',
          updatorUserId: user?.userId || 'system',
        });
        if (!res.success) {
          setFeedback({ type: 'error', message: res.error || 'Failed to update Settings row.' });
          return;
        }
      } else {
        const res = await api.addSettingSheet({
          googleSheetUrl: trimmedUrl,
          sheetName: trimmedSheetName,
          status: formStatus,
          creatorDate: nowIso,
          creatorName: user?.fullName || 'System',
          creatorUserId: user?.userId || 'system',
        });
        if (!res.success) {
          setFeedback({ type: 'error', message: res.error || 'Failed to add Settings row.' });
          return;
        }
      }

      setIsModalOpen(false);
      setRows((prev) => {
        let next: SettingSheetEntry[];
        if (editingRow) {
          next = prev.map((r) => {
            if (String(r.sl) === String(editingRow.sl)) {
              return {
                ...r,
                googleSheetUrl: trimmedUrl,
                sheetName: trimmedSheetName,
                status: formStatus,
                updatorDate: nowIso,
                updatorName: user?.fullName || 'System',
                updatorUserId: user?.userId || 'system',
              };
            }
            if (formStatus === 'Active' && String(r.status || '').trim().toLowerCase() === 'active') {
              return { ...r, status: 'Inactive' };
            }
            return r;
          });
        } else {
          const base =
            formStatus === 'Active'
              ? prev.map((r) =>
                  String(r.status || '').trim().toLowerCase() === 'active'
                    ? { ...r, status: 'Inactive' }
                    : r
                )
              : prev;
          const nextSl = base.reduce((max, r) => Math.max(max, Number(r.sl) || 0), 0) + 1;
          next = [
            ...base,
            {
              sl: nextSl,
              googleSheetUrl: trimmedUrl,
              sheetName: trimmedSheetName,
              status: formStatus,
              creatorDate: nowIso,
              creatorName: user?.fullName || 'System',
              creatorUserId: user?.userId || 'system',
            },
          ];
        }
        saveCachedActiveSheets(next);
        return next;
      });
      void fetchSettingsRows({ silent: true });

      if (formStatus === 'Active') {
        setIsSyncingNow(true);
        const syncRes = await onSyncExaminers();
        setIsSyncingNow(false);
        if (syncRes && syncRes.success === false) {
          const errMsg = syncRes.error || 'Settings saved, but failed to sync active sheet data.';
          if (errMsg.toLowerCase().includes('invalid action')) {
            setNeedsScriptRedeploy(true);
          }
          setFeedback({ type: 'error', message: errMsg });
        } else {
          setNeedsScriptRedeploy(false);
          const countLabel = syncRes && typeof syncRes.count === 'number' ? ` (${syncRes.count.toLocaleString()} rows)` : '';
          setFeedback({
            type: 'success',
            message: `Settings saved and synced from active sheet "${trimmedSheetName}"${countLabel}.`,
          });
        }
      } else {
        setFeedback({
          type: 'success',
          message: editingRow ? 'Settings row updated.' : 'New sheet source added to Settings.',
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error while saving Settings row.' });
    } finally {
      setIsSaving(false);
      setIsSyncingNow(false);
    }
  };

  const handleSetActive = async (row: SettingSheetEntry) => {
    if (!canEditDb) return;
    setActivatingSl(row.sl);
    setFeedback(null);
    try {
      const nowIso = new Date().toISOString();
      const res = await api.setActiveSettingSheet(row.sl, {
        updatorDate: nowIso,
        updatorName: user?.fullName || 'System',
        updatorUserId: user?.userId || 'system',
      });
      if (!res.success) {
        setFeedback({ type: 'error', message: res.error || 'Failed to activate selected sheet.' });
        return;
      }
      setRows((prev) => {
        const next = prev.map((r) => ({
          ...r,
          status: String(r.sl) === String(row.sl) ? 'Active' : 'Inactive',
          ...(String(r.sl) === String(row.sl)
            ? {
                updatorDate: nowIso,
                updatorName: user?.fullName || 'System',
                updatorUserId: user?.userId || 'system',
              }
            : {}),
        }));
        saveCachedActiveSheets(next);
        return next;
      });
      void fetchSettingsRows({ silent: true });
      setIsSyncingNow(true);
      const syncRes = await onSyncExaminers();
      setIsSyncingNow(false);
      if (syncRes && syncRes.success === false) {
        const errMsg = syncRes.error || `Sheet SL #${row.sl} set to Active, but failed to sync rows.`;
        if (errMsg.toLowerCase().includes('invalid action')) {
          setNeedsScriptRedeploy(true);
        }
        setFeedback({ type: 'error', message: errMsg });
      } else {
        setNeedsScriptRedeploy(false);
        const countLabel = syncRes && typeof syncRes.count === 'number' ? ` (${syncRes.count.toLocaleString()} rows)` : '';
        setFeedback({
          type: 'success',
          message: `Sheet SL #${row.sl} (${row.sheetName}) set to Active and data synced${countLabel}.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error while activating sheet.' });
    } finally {
      setActivatingSl(null);
      setIsSyncingNow(false);
    }
  };

  const handleSyncActiveSheet = async () => {
    setIsSyncingNow(true);
    setFeedback(null);
    try {
      await fetchSettingsRows({ silent: true });
      const syncRes = await onSyncExaminers();
      if (syncRes && syncRes.success === false) {
        const errMsg = syncRes.error || 'Failed to sync data from the active sheet.';
        if (errMsg.toLowerCase().includes('invalid action')) {
          setNeedsScriptRedeploy(true);
        }
        setFeedback({ type: 'error', message: errMsg });
      } else {
        setNeedsScriptRedeploy(false);
        const countLabel = syncRes && typeof syncRes.count === 'number' ? ` (${syncRes.count.toLocaleString()} rows)` : '';
        setFeedback({
          type: 'success',
          message: activeRow
            ? `Synced examiner data from Active Sheet "${activeRow.sheetName}" (SL #${activeRow.sl})${countLabel}.`
            : `Synced examiner data from active Google Sheet source${countLabel}.`,
        });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Failed to sync data from the active sheet.' });
    } finally {
      setIsSyncingNow(false);
    }
  };

  const executeDelete = async () => {
    if (!deletingRow || !canEditDb) return;
    setIsDeleting(true);
    setFeedback(null);
    try {
      const targetSl = deletingRow.sl;
      const res = await api.deleteSettingSheet(targetSl);
      if (res.success) {
        setDeletingRow(null);
        setRows((prev) => {
          const next = prev.filter((r) => String(r.sl) !== String(targetSl));
          saveCachedActiveSheets(next);
          return next;
        });
        void fetchSettingsRows({ silent: true });
        setFeedback({ type: 'success', message: `Deleted sheet row SL #${targetSl} from Settings.` });
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to delete Settings row.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error while deleting Settings row.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const cardSurface = isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]';
  const titleColor = isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]';
  const mutedColor = isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]';
  const inputClass = `w-full p-1.5 border rounded-sm text-xs outline-none transition-colors ${
    isDarkMode
      ? 'bg-[#111827] border-[#334155] text-[#f8fafc] focus:border-[#4ade80]'
      : 'bg-white border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'
  }`;

  const showAdminAudit = user?.role === 'Admin' && showAuditColumns;
  const totalCols = showAdminAudit ? 11 : 5;

  return (
    <>
      <motion.div
        key="active-sheet-panel"
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-2"
      >
        {/* Top Header Card */}
        <div
          className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              className={`px-2 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1 transition-colors ${
                isDarkMode
                  ? 'bg-[#111827] border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                  : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
              }`}
            >
              <ArrowLeft size={13} />
              Back
            </button>
            <Layers className="text-sky-500 shrink-0" size={18} />
            <div>
              <h2 className={`text-sm font-bold ${titleColor}`}>Active Sheet Configuration</h2>
              <p className={`text-[11px] ${mutedColor}`}>
                Manage Google Sheet sources in the <span className="font-semibold">Settings</span> sheet. Data syncs from the row marked Active.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => fetchSettingsRows({ silent: false })}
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
            <button
              type="button"
              onClick={handleSyncActiveSheet}
              disabled={isSyncingNow || isCacheLoading}
              className={`px-2.5 py-1 rounded-sm text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                isDarkMode
                  ? 'bg-[#064e3b]/40 border-[#107c10]/50 text-[#4ade80] hover:bg-[#064e3b]/70'
                  : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857] hover:bg-[#d1fae5]'
              } disabled:opacity-50`}
            >
              {isSyncingNow || isCacheLoading ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <RefreshCw size={13} />
              )}
              {isCacheLoading || isSyncingNow ? `Syncing (${syncTimer}s)` : 'Sync Active Sheet'}
            </button>
            {canEditDb && (
              <button
                type="button"
                onClick={openAddModal}
                className={`px-2.5 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  isDarkMode
                    ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                    : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                }`}
              >
                <Plus size={14} />
                Add Sheet
              </button>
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
                    Your deployed Google Apps Script Web App needs the updated code. Go back to Database Settings, copy apps-script.gs, and deploy a new version in Extensions &gt; Apps Script.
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

        {/* Active Sheet Summary Highlight */}
        <div
          className={`p-2.5 rounded-sm border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            isDarkMode
              ? 'bg-gradient-to-r from-[#064e3b]/40 via-[#0d121c] to-[#0c4a6e]/30 border-[#107c10]/40'
              : 'bg-gradient-to-r from-[#ecfdf5] via-white to-[#f0f9ff] border-[#a7f3d0]'
          }`}
        >
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <span
              className={`p-1.5 rounded-sm shrink-0 ${
                isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'
              }`}
            >
              <FileSpreadsheet size={15} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm ${
                    activeRow
                      ? isDarkMode
                        ? 'bg-[#107c10]/30 text-[#4ade80]'
                        : 'bg-[#107c10] text-white'
                      : isDarkMode
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {activeRow ? `Active (SL #${activeRow.sl})` : 'No Active Sheet'}
                </span>
                <span className={`text-xs font-bold truncate ${titleColor}`}>
                  {activeRow ? activeRow.sheetName : 'No Active Source Selected'}
                </span>
              </div>
              <div className={`text-[11px] font-mono truncate mt-0.5 ${mutedColor}`}>
                {activeRow
                  ? activeRow.googleSheetUrl
                  : 'Add or mark a row Active in Settings to sync examiner data.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="text-right">
              <div className={`text-[10px] uppercase font-bold ${mutedColor}`}>Synced Rows</div>
              <div className={`text-xs font-extrabold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                {examinersCount.toLocaleString()}
              </div>
            </div>
            {activeRow?.googleSheetUrl && (
              <a
                href={toSpreadsheetHref(activeRow.googleSheetUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-2 py-1 rounded-sm border text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  isDarkMode
                    ? 'bg-[#111827] border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                    : 'bg-white border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
                }`}
              >
                Open <ExternalLink size={11} />
              </a>
            )}
          </div>
        </div>

        {/* Settings Sheet Table / Mobile Cards */}
        <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
              Settings Sheet Rows ({rows.length})
            </span>
            {isLoading && (
              <span className={`text-[11px] flex items-center gap-1 ${mutedColor}`}>
                <Loader2 size={12} className="animate-spin" />
                Loading Settings sheet...
              </span>
            )}
          </div>

          {/* Mobile Card Layout */}
          <div className="md:hidden flex flex-col gap-1.5">
            {!isLoading && rows.length === 0 ? (
              <div className={`p-3 text-center text-xs ${mutedColor}`}>
                No sheet rows found in Settings. Click &ldquo;Add Sheet&rdquo; to add one.
              </div>
            ) : (
              rows.map((row) => {
                const isActive = String(row.status || '').trim().toLowerCase() === 'active';
                return (
                  <div
                    key={row.sl}
                    className={`p-2 rounded-sm border flex flex-col gap-1.5 ${
                      isActive
                        ? isDarkMode
                          ? 'bg-[#064e3b]/20 border-[#107c10]/50'
                          : 'bg-[#ecfdf5]/60 border-[#a7f3d0]'
                        : isDarkMode
                          ? 'bg-[#111827] border-[#1f293d]'
                          : 'bg-[#fafbfc] border-[#e1e8ed]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`text-[11px] font-bold ${mutedColor}`}>#{row.sl}</span>
                        <span className={`text-xs font-bold truncate ${titleColor}`}>{row.sheetName}</span>
                      </div>
                      <span
                        className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold border ${
                          isActive
                            ? isDarkMode
                              ? 'bg-[#107c10]/30 border-[#107c10]/50 text-[#4ade80]'
                              : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]'
                            : isDarkMode
                              ? 'bg-[#1a2333] border-[#334155] text-[#94a3b8]'
                              : 'bg-gray-100 border-gray-200 text-gray-600'
                        }`}
                      >
                        {isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <a
                      href={toSpreadsheetHref(row.googleSheetUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`text-[11px] font-mono break-all hover:underline flex items-center gap-1 ${
                        isDarkMode ? 'text-sky-400' : 'text-sky-700'
                      }`}
                    >
                      <span className="truncate">{row.googleSheetUrl}</span>
                      <ExternalLink size={10} className="shrink-0" />
                    </a>

                    {canEditDb && (
                      <div className="flex items-center justify-end gap-1 pt-1 border-t border-gray-200/50 dark:border-[#1a2333]">
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => handleSetActive(row)}
                            disabled={activatingSl === row.sl}
                            className={`px-2 py-1 rounded-sm text-[11px] font-semibold flex items-center gap-1 ${
                              isDarkMode
                                ? 'bg-[#064e3b]/60 text-[#4ade80] hover:bg-[#064e3b]'
                                : 'bg-[#ebf5eb] text-[#107c10] hover:bg-[#d8edd8]'
                            }`}
                          >
                            {activatingSl === row.sl ? (
                              <Loader2 size={11} className="animate-spin" />
                            ) : (
                              <Power size={11} />
                            )}
                            Set Active
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(row)}
                          className={`p-1 rounded-sm ${
                            isDarkMode ? 'bg-[#1a2333] text-[#3b82f6]' : 'bg-[#ebf5ff] text-[#3498db]'
                          }`}
                          title="Edit"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingRow(row)}
                          className={`p-1 rounded-sm ${
                            isDarkMode ? 'bg-[#450a0a] text-[#f87171]' : 'bg-[#fdefed] text-[#e74c3c]'
                          }`}
                          title="Delete"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-xs min-w-max">
              <thead>
                <tr
                  className={`${
                    isDarkMode ? 'bg-[#1a2333] border-[#334155]' : 'bg-[#fafbfc] border-[#e1e8ed]'
                  } border-y`}
                >
                  <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>SL</th>
                  <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>
                    Google Sheet URL
                  </th>
                  <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>Sheet Name</th>
                  <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>Status</th>
                  <th className={`text-right p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>Actions</th>
                  {showAdminAudit && (
                    <>
                      <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>
                        Creator Date
                      </th>
                      <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>
                        Creator Name
                      </th>
                      <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>
                        Creator User ID
                      </th>
                      <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>
                        Updator Date
                      </th>
                      <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>
                        Updator Name
                      </th>
                      <th className={`text-left p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>
                        Updator User ID
                      </th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {!isLoading && rows.length === 0 ? (
                  <tr>
                    <td colSpan={totalCols} className={`p-3 text-center text-xs ${mutedColor}`}>
                      No sheet rows found in Settings. Click &ldquo;Add Sheet&rdquo; to add one.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => {
                    const isActive = String(row.status || '').trim().toLowerCase() === 'active';
                    return (
                      <tr
                        key={row.sl}
                        className={`${
                          isActive
                            ? isDarkMode
                              ? 'bg-[#064e3b]/15 hover:bg-[#064e3b]/25 border-[#1a2333]'
                              : 'bg-[#ecfdf5]/50 hover:bg-[#ecfdf5] border-[#e1e8ed]'
                            : isDarkMode
                              ? 'hover:bg-[#1a2333] border-[#1a2333]'
                              : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'
                        } transition-colors border-b last:border-b-0`}
                      >
                        <td className={`p-1.5 font-semibold ${mutedColor} whitespace-nowrap`}>{row.sl}</td>
                        <td className="p-1.5 whitespace-nowrap max-w-[320px]">
                          <a
                            href={toSpreadsheetHref(row.googleSheetUrl)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1 font-mono text-[11px] hover:underline ${
                              isDarkMode ? 'text-sky-400' : 'text-sky-700'
                            }`}
                            title={row.googleSheetUrl}
                          >
                            <span className="truncate max-w-[280px]">{row.googleSheetUrl}</span>
                            <ExternalLink size={11} className="shrink-0" />
                          </a>
                        </td>
                        <td className={`p-1.5 font-medium ${titleColor} whitespace-nowrap`}>
                          {row.sheetName || '-'}
                        </td>
                        <td className="p-1.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-bold border ${
                              isActive
                                ? isDarkMode
                                  ? 'bg-[#107c10]/30 border-[#107c10]/50 text-[#4ade80]'
                                  : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]'
                                : isDarkMode
                                  ? 'bg-[#1a2333] border-[#334155] text-[#94a3b8]'
                                  : 'bg-gray-100 border-gray-200 text-gray-600'
                            }`}
                          >
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="p-1.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {canEditDb && !isActive && (
                              <button
                                type="button"
                                onClick={() => handleSetActive(row)}
                                disabled={activatingSl === row.sl}
                                className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold border flex items-center gap-1 transition-colors ${
                                  isDarkMode
                                    ? 'bg-[#064e3b]/50 border-[#107c10]/50 text-[#4ade80] hover:bg-[#064e3b]'
                                    : 'bg-[#ebf5eb] border-[#c3e6cb] text-[#107c10] hover:bg-[#d8edd8]'
                                } disabled:opacity-50`}
                                title="Set Active & Sync"
                              >
                                {activatingSl === row.sl ? (
                                  <Loader2 size={11} className="animate-spin" />
                                ) : (
                                  <Power size={11} />
                                )}
                                Set Active
                              </button>
                            )}
                            {canEditDb && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(row)}
                                  className={`p-1 rounded-sm transition-colors ${
                                    isDarkMode
                                      ? 'text-[#3b82f6] hover:bg-[#1e293b]'
                                      : 'text-[#3498db] hover:bg-[#ebf5ff]'
                                  }`}
                                  title="Edit"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeletingRow(row)}
                                  className={`p-1 rounded-sm transition-colors ${
                                    isDarkMode
                                      ? 'text-[#f87171] hover:bg-[#450a0a]'
                                      : 'text-[#e74c3c] hover:bg-[#fdefed]'
                                  }`}
                                  title="Delete"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                        {showAdminAudit && (
                          <>
                            <td className={`p-1.5 ${mutedColor} whitespace-nowrap`}>
                              {row.creatorDate ? new Date(row.creatorDate).toLocaleString() : '-'}
                            </td>
                            <td className={`p-1.5 ${mutedColor} whitespace-nowrap`}>
                              {row.creatorName || '-'}
                            </td>
                            <td className={`p-1.5 ${mutedColor} whitespace-nowrap`}>
                              {row.creatorUserId || '-'}
                            </td>
                            <td className={`p-1.5 ${mutedColor} whitespace-nowrap`}>
                              {row.updatorDate ? new Date(row.updatorDate).toLocaleString() : '-'}
                            </td>
                            <td className={`p-1.5 ${mutedColor} whitespace-nowrap`}>
                              {row.updatorName || '-'}
                            </td>
                            <td className={`p-1.5 ${mutedColor} whitespace-nowrap`}>
                              {row.updatorUserId || '-'}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </motion.div>

      {/* Add / Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isSaving && setIsModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              className={`relative w-full max-w-md rounded-sm border shadow-xl overflow-hidden ${
                isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
              }`}
            >
              <div
                className={`flex items-center justify-between p-2.5 border-b ${
                  isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'
                }`}
              >
                <h3 className={`text-sm font-bold ${titleColor}`}>
                  {editingRow ? `Edit Sheet Row (SL #${editingRow.sl})` : 'Add New Sheet Source'}
                </h3>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setIsModalOpen(false)}
                  className={`p-1 rounded-sm ${mutedColor} hover:opacity-80`}
                >
                  <X size={15} />
                </button>
              </div>

              <form onSubmit={handleSaveModal} className="p-3 flex flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                  <label className={`text-[11px] font-semibold ${mutedColor}`}>
                    Google Sheet URL or Spreadsheet ID
                  </label>
                  <input
                    type="text"
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    placeholder="Spreadsheet ID or https://docs.google.com/spreadsheets/d/..."
                    className={`${inputClass} font-mono text-[11px]`}
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className={`text-[11px] font-semibold ${mutedColor}`}>Sheet Name</label>
                  <input
                    type="text"
                    value={formSheetName}
                    onChange={(e) => setFormSheetName(e.target.value)}
                    placeholder="Examiner Information"
                    className={inputClass}
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className={`text-[11px] font-semibold ${mutedColor}`}>Status</label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as 'Active' | 'Inactive')}
                    className={inputClass}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                  <span className={`text-[10px] ${mutedColor}`}>
                    Setting Status to Active automatically marks all other rows Inactive and syncs data from this sheet.
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-1">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => setIsModalOpen(false)}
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
                    disabled={isSaving}
                    className={`px-3 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 ${
                      isDarkMode
                        ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                        : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                    } disabled:opacity-50`}
                  >
                    {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingRow && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isDeleting && setDeletingRow(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative w-full max-w-sm rounded-sm border shadow-xl p-3 flex flex-col gap-2.5 ${
                isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
              }`}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={18} />
                <div>
                  <h4 className={`text-sm font-bold ${titleColor}`}>Delete Settings Row?</h4>
                  <p className={`text-xs mt-0.5 ${mutedColor}`}>
                    Are you sure you want to remove SL #{deletingRow.sl} ({deletingRow.sheetName}) from the Settings sheet?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setDeletingRow(null)}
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
                  disabled={isDeleting}
                  onClick={executeDelete}
                  className="px-3 py-1 rounded-sm bg-red-600 text-white text-xs font-bold hover:bg-red-700 flex items-center gap-1 disabled:opacity-50"
                >
                  {isDeleting && <Loader2 size={12} className="animate-spin" />}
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
