import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Database,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Download,
  RotateCcw,
  Link2,
  Clock,
  HardDrive,
  FileSpreadsheet,
  Users,
  MessageSquare,
  Sliders,
  Loader2,
  Save,
  Wifi,
  Code2,
  Copy,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Layers,
} from 'lucide-react';
import { APPS_SCRIPT_CODE as appsScriptCode } from '../../lib/appsScriptSource';
import ActiveSheetPanel from './ActiveSheetPanel';
import { MillEntry, User, CommentOption } from '../../types';
import {
  api,
  DEFAULT_SCRIPT_URL,
  getActiveScriptUrl,
  resetActiveScriptUrl,
  setActiveScriptUrl,
} from '../../lib/api';
import { DatabaseSettings } from '../../lib/dbSettings';
import { hasModulePerm } from '../../lib/permissions';

interface DatabasePanelProps {
  user: User;
  millList: MillEntry[];
  examinersCache: any[];
  comments: CommentOption[];
  usersList: User[];
  isCacheLoading: boolean;
  syncTimer: number;
  dbSettings: DatabaseSettings;
  onUpdateDbSettings: (next: DatabaseSettings) => void;
  onSyncExaminers: () => Promise<{ success: boolean; count?: number; error?: string } | void>;
  onRefreshAll: () => Promise<void>;
  onClearCache: () => void;
  isDarkMode?: boolean;
}

function escapeCsvField(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadBlob(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function DatabasePanel({
  user,
  millList,
  examinersCache,
  comments,
  usersList,
  isCacheLoading,
  syncTimer,
  dbSettings,
  onUpdateDbSettings,
  onSyncExaminers,
  onRefreshAll,
  onClearCache,
  isDarkMode = false,
}: DatabasePanelProps) {
  const canEditDb = hasModulePerm(user, 'database', 'edit');

  const [scriptUrlInput, setScriptUrlInput] = useState<string>(() => getActiveScriptUrl());
  const [sheetUrlInput, setSheetUrlInput] = useState<string>(() => dbSettings.googleSheetUrl || '');
  const [testingConn, setTestingConn] = useState(false);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [lastTestInfo, setLastTestInfo] = useState<{ latencyMs: number; testedAt: string } | null>(null);
  const [isScriptExpanded, setIsScriptExpanded] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);
  const [activeSubView, setActiveSubView] = useState<'settings' | 'activeSheet'>('settings');

  const DEFAULT_EXAMINER_SHEET_URL =
    'https://docs.google.com/spreadsheets/d/1vCwbGbSOQorofEOj5BN7oNGUNQy3u6Gr-vh-aYkECXo/edit';
  const effectiveSheetUrl = useMemo(() => {
    const candidate = (sheetUrlInput || dbSettings.googleSheetUrl || '').trim();
    if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
      return candidate;
    }
    return DEFAULT_EXAMINER_SHEET_URL;
  }, [sheetUrlInput, dbSettings.googleSheetUrl]);

  const scriptLinesCount = useMemo(() => appsScriptCode.split('\n').length, []);

  const isCustomUrl = useMemo(() => {
    try {
      const saved = localStorage.getItem('sheetSync_scriptUrl');
      return Boolean(saved && saved.trim() && saved.trim() !== DEFAULT_SCRIPT_URL);
    } catch {
      return false;
    }
  }, [scriptUrlInput, feedback]);

  const lastSyncFormatted = useMemo(() => {
    try {
      const ts = localStorage.getItem('sheetSync_lastCacheSync');
      if (!ts) return 'Never synced';
      const d = new Date(Number(ts));
      if (Number.isNaN(d.getTime())) return 'Never synced';
      return d.toLocaleString();
    } catch {
      return 'Unknown';
    }
  }, [examinersCache.length, isCacheLoading, feedback]);

  const cacheFootprintKb = useMemo(() => {
    try {
      const keys = [
        'sheetSync_examinersCache',
        'sheetSync_comments',
        'sheetSync_dbSettings',
        'sheetSync_scriptUrl',
        'sheetSync_activeSheetsCache',
        'sheetSync_dailyMillCache',
      ];
      let bytes = 0;
      keys.forEach((k) => {
        const val = localStorage.getItem(k);
        if (val) bytes += val.length * 2;
      });
      return (bytes / 1024).toFixed(1);
    } catch {
      return '0.0';
    }
  }, [examinersCache.length, comments.length, dbSettings, feedback]);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  };

  const handleSaveEndpoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditDb) return;
    const trimmed = scriptUrlInput.trim();
    if (!trimmed.startsWith('https://') && !trimmed.startsWith('http://')) {
      showNotice('error', 'Please enter a valid Apps Script Web App URL starting with https://');
      return;
    }
    const trimmedSheet = sheetUrlInput.trim();
    if (trimmedSheet && !trimmedSheet.startsWith('https://') && !trimmedSheet.startsWith('http://')) {
      showNotice('error', 'Please enter a valid Google Sheet URL starting with https://');
      return;
    }
    setActiveScriptUrl(trimmed);
    setScriptUrlInput(getActiveScriptUrl());
    onUpdateDbSettings({
      ...dbSettings,
      googleSheetUrl: trimmedSheet,
    });
    showNotice('success', 'Database endpoint and Google Sheet settings saved successfully.');
  };

  const handleResetEndpoint = () => {
    if (!canEditDb) return;
    resetActiveScriptUrl();
    setScriptUrlInput(DEFAULT_SCRIPT_URL);
    showNotice('success', 'Database endpoint restored to default Web App URL.');
  };

  const handleTestConnection = async () => {
    setTestingConn(true);
    setFeedback(null);
    try {
      const res = await api.testConnection();
      if (res.success && res.data) {
        setLastTestInfo({
          latencyMs: res.data.latencyMs,
          testedAt: new Date().toLocaleTimeString(),
        });
        showNotice(
          'success',
          `Connected successfully in ${res.data.latencyMs}ms (${res.data.commentsCount} comments, ${res.data.usersCount} users verified).`
        );
      } else {
        showNotice('error', res.error || 'Unable to reach the configured Google Apps Script endpoint.');
      }
    } catch {
      showNotice('error', 'Network error while testing endpoint connectivity.');
    } finally {
      setTestingConn(false);
    }
  };

  const handleRefreshAllClick = async () => {
    setRefreshingAll(true);
    setFeedback(null);
    try {
      await onRefreshAll();
      showNotice('success', 'All sheets (Records, Comments, Users, and Examiner Cache) synchronized.');
    } catch (err) {
      showNotice('error', (err as Error)?.message || 'Failed to refresh all database records.');
    } finally {
      setRefreshingAll(false);
    }
  };

  const handleSyncExaminersClick = async () => {
    setFeedback(null);
    const res = await onSyncExaminers();
    if (res && res.success === false) {
      showNotice('error', res.error || 'Failed to sync Examiner DB Cache.');
    } else {
      const countLabel = res && typeof res.count === 'number' ? ` (${res.count.toLocaleString()} rows)` : '';
      showNotice('success', `Examiner DB Cache synced successfully${countLabel}.`);
    }
  };

  const handleClearCacheConfirm = () => {
    onClearCache();
    setConfirmClear(false);
    showNotice('success', 'Local browser database cache cleared. Sync whenever ready.');
  };

  const handleExportMillCsv = () => {
    const headers = [
      'SL',
      'Date',
      'T-Pin',
      'Nick Name',
      'Institute',
      'Department',
      'Phone',
      'Comment',
      'Creator Date',
      'Creator Name',
      'Creator ID',
      'Updator Date',
      'Updator Name',
      'Updator ID',
    ];
    const rows = millList.map((row) =>
      [
        row.sl,
        row.date || '',
        row.tPin || '',
        row.nickName || '',
        row.institute || '',
        row.department || '',
        row.phone || '',
        row.comment || '',
        row.creatorDate || '',
        row.creatorName || '',
        row.creatorUserId || '',
        row.updatorDate || '',
        row.updatorName || '',
        row.updatorUserId || '',
      ]
        .map(escapeCsvField)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const dateStamp = new Date().toISOString().split('T')[0];
    downloadBlob(csv, `historical-records-${dateStamp}.csv`, 'text/csv;charset=utf-8;');
    showNotice('success', `Exported ${millList.length} historical records to CSV.`);
  };

  const handleExportExaminersCsv = () => {
    const headers = ['Examiner Name', 'T-Pin', 'Institute', 'Department', 'Phone'];
    const rows = examinersCache.map((ex) =>
      [ex.examinerName || '', ex.tPin || '', ex.institute || '', ex.department || '', ex.phone || '']
        .map(escapeCsvField)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const dateStamp = new Date().toISOString().split('T')[0];
    downloadBlob(csv, `examiner-directory-${dateStamp}.csv`, 'text/csv;charset=utf-8;');
    showNotice('success', `Exported ${examinersCache.length} examiner records to CSV.`);
  };

  const handleExportJsonSnapshot = () => {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      exportedBy: user?.userId || 'unknown',
      endpoint: getActiveScriptUrl(),
      counts: {
        historicalRecords: millList.length,
        examinersCache: examinersCache.length,
        comments: comments.length,
        users: usersList.length,
      },
      data: {
        millList,
        comments,
        users: usersList,
      },
    };
    const dateStamp = new Date().toISOString().split('T')[0];
    downloadBlob(
      JSON.stringify(snapshot, null, 2),
      `database-snapshot-${dateStamp}.json`,
      'application/json;charset=utf-8;'
    );
    showNotice('success', 'Full database JSON snapshot downloaded.');
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(appsScriptCode);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      showNotice('error', 'Failed to copy code to clipboard.');
    }
  };

  const handleDownloadScript = () => {
    downloadBlob(appsScriptCode, 'apps-script.gs', 'text/plain;charset=utf-8;');
    showNotice('success', 'apps-script.gs downloaded.');
  };

  const cardSurface = isDarkMode
    ? 'bg-[#0d121c] border-[#1a2333]'
    : 'bg-white border-[#e1e8ed]';
  const subSurface = isDarkMode
    ? 'bg-[#111827] border-[#1f293d]'
    : 'bg-[#fafbfc] border-[#e1e8ed]';
  const titleColor = isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]';
  const mutedColor = isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]';
  const inputClass = `w-full p-1.5 border rounded-sm text-xs outline-none transition-colors ${
    isDarkMode
      ? 'bg-[#111827] border-[#334155] text-[#f8fafc] focus:border-[#4ade80]'
      : 'bg-white border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'
  }`;

  if (activeSubView === 'activeSheet') {
    return (
      <ActiveSheetPanel
        user={user}
        canEditDb={canEditDb}
        showAuditColumns={dbSettings.showAuditColumns}
        examinersCount={examinersCache.length}
        isCacheLoading={isCacheLoading}
        syncTimer={syncTimer}
        onSyncExaminers={onSyncExaminers}
        onBack={() => setActiveSubView('settings')}
        isDarkMode={isDarkMode}
      />
    );
  }

  return (
    <motion.div
      key="database-panel"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-2"
    >
      {/* Top Header Card */}
      <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
        <div className="flex items-center gap-2">
          <Database className="text-[#107c10]" size={18} />
          <div>
            <h2 className={`text-sm font-bold ${titleColor}`}>Database Settings & Controls</h2>
            <p className={`text-[11px] ${mutedColor}`}>
              Configure Google Sheet Web App endpoint, local cache sync rules, table defaults, and data exports.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveSubView('activeSheet')}
            className={`px-2.5 py-1 rounded-sm text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              isDarkMode
                ? 'bg-sky-950/50 border-sky-500/40 text-sky-300 hover:bg-sky-900/60'
                : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
            }`}
            title="Manage Active Sheet in Settings"
          >
            <Layers size={13} />
            Active Sheet
          </button>
          <a
            href={effectiveSheetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`px-2.5 py-1 rounded-sm text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              isDarkMode
                ? 'bg-[#064e3b]/40 border-[#107c10]/50 text-[#4ade80] hover:bg-[#064e3b]/70'
                : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857] hover:bg-[#d1fae5]'
            }`}
            title="Open Google Sheet in new tab"
          >
            <FileSpreadsheet size={13} />
            Open Sheet
            <ExternalLink size={11} />
          </a>
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testingConn}
            className={`px-2.5 py-1 rounded-sm text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
              isDarkMode
                ? 'bg-[#1a2333] border-[#334155] text-[#e2e8f0] hover:bg-[#222b3b]'
                : 'bg-white border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
            } disabled:opacity-50`}
          >
            {testingConn ? <Loader2 size={13} className="animate-spin" /> : <Wifi size={13} className="text-[#107c10]" />}
            {testingConn ? 'Testing...' : 'Test Connection'}
          </button>
          <button
            type="button"
            onClick={handleRefreshAllClick}
            disabled={refreshingAll || isCacheLoading}
            className={`px-2.5 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 transition-colors ${
              isDarkMode
                ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
            } disabled:opacity-50`}
          >
            {refreshingAll || isCacheLoading ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <RefreshCw size={13} />
            )}
            {isCacheLoading ? `Syncing (${syncTimer}s)` : 'Sync All Data'}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-2 rounded-sm border text-xs flex items-center justify-between gap-2 ${
            feedback.type === 'success'
              ? isDarkMode
                ? 'bg-[#064e3b]/40 border-[#107c10]/50 text-[#4ade80]'
                : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]'
              : isDarkMode
                ? 'bg-red-950/50 border-red-800/60 text-red-300'
                : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {feedback.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-[11px] font-bold opacity-75 hover:opacity-100 px-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Database Collections Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div
          className={`p-2.5 rounded-sm border shadow-sm flex items-center justify-between ${
            isDarkMode
              ? 'bg-gradient-to-br from-[#064e3b]/40 via-[#0d121c] to-[#022c22]/40 border-[#107c10]/40'
              : 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/60 border-[#a7f3d0]'
          }`}
        >
          <div>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#6ee7b7]' : 'text-[#047857]'}`}>
              Mill List Sheet
            </span>
            <div className={`text-lg font-extrabold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
              {millList.length.toLocaleString()}
            </div>
            <div className={`text-[10px] ${mutedColor}`}>Historical rows</div>
          </div>
          <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'}`}>
            <FileSpreadsheet size={14} />
          </span>
        </div>

        <div
          className={`p-2.5 rounded-sm border shadow-sm flex items-center justify-between ${
            isDarkMode
              ? 'bg-gradient-to-br from-[#0c4a6e]/40 via-[#0d121c] to-[#0f172a] border-sky-500/40'
              : 'bg-gradient-to-br from-[#f0f9ff] via-white to-[#e0f2fe]/60 border-sky-200'
          }`}
        >
          <div>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-sky-300' : 'text-sky-700'}`}>
              Examiner DB Cache
            </span>
            <div className={`text-lg font-extrabold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
              {examinersCache.length.toLocaleString()}
            </div>
            <div className={`text-[10px] ${mutedColor}`}>{cacheFootprintKb} KB cached</div>
          </div>
          <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-sky-500/25 text-sky-400' : 'bg-sky-500 text-white'}`}>
            <HardDrive size={14} />
          </span>
        </div>

        <div
          className={`p-2.5 rounded-sm border shadow-sm flex items-center justify-between ${
            isDarkMode
              ? 'bg-gradient-to-br from-[#78350f]/40 via-[#0d121c] to-[#0f172a] border-amber-500/40'
              : 'bg-gradient-to-br from-[#fffbeb] via-white to-[#fef3c7]/60 border-amber-200'
          }`}
        >
          <div>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
              Comment Sheet
            </span>
            <div className={`text-lg font-extrabold tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
              {comments.length.toLocaleString()}
            </div>
            <div className={`text-[10px] ${mutedColor}`}>Active rules</div>
          </div>
          <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-amber-500/25 text-amber-400' : 'bg-amber-500 text-white'}`}>
            <MessageSquare size={14} />
          </span>
        </div>

        <div
          className={`p-2.5 rounded-sm border shadow-sm flex items-center justify-between ${
            isDarkMode
              ? 'bg-gradient-to-br from-[#4c1d95]/40 via-[#0d121c] to-[#0f172a] border-violet-500/40'
              : 'bg-gradient-to-br from-[#f5f3ff] via-white to-[#ede9fe]/60 border-violet-200'
          }`}
        >
          <div>
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-violet-300' : 'text-violet-700'}`}>
              Users Sheet
            </span>
            <div className={`text-lg font-extrabold tabular-nums ${isDarkMode ? 'text-violet-400' : 'text-violet-600'}`}>
              {usersList.length.toLocaleString()}
            </div>
            <div className={`text-[10px] ${mutedColor}`}>Registered accounts</div>
          </div>
          <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-violet-500/25 text-violet-400' : 'bg-violet-600 text-white'}`}>
            <Users size={14} />
          </span>
        </div>
      </div>

      {/* Main Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {/* Endpoint & Sheet Connection Card */}
        <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col gap-2.5`}>
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#1a2333] pb-1.5">
            <div className="flex items-center gap-1.5">
              <Link2 size={15} className="text-[#107c10]" />
              <h3 className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
                Connection & Endpoint Settings
              </h3>
            </div>
            <span
              className={`px-1.5 py-0.5 rounded-sm text-[10px] font-semibold border ${
                isCustomUrl
                  ? isDarkMode
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                  : isDarkMode
                    ? 'bg-[#064e3b]/40 border-[#107c10]/40 text-[#4ade80]'
                    : 'bg-[#ebf5eb] border-[#c3e6cb] text-[#107c10]'
              }`}
            >
              {isCustomUrl ? 'Custom Endpoint' : 'Default Endpoint'}
            </span>
          </div>

          <form onSubmit={handleSaveEndpoint} className="flex flex-col gap-2">
            <div className="flex flex-col gap-1">
              <label className={`text-[11px] font-semibold ${mutedColor}`}>
                Google Apps Script Web App URL
              </label>
              <input
                type="url"
                value={scriptUrlInput}
                onChange={(e) => setScriptUrlInput(e.target.value)}
                disabled={!canEditDb}
                placeholder="https://script.google.com/macros/s/.../exec"
                className={`${inputClass} font-mono text-[11px] ${!canEditDb ? 'opacity-70 cursor-not-allowed' : ''}`}
                required
              />
              <span className={`text-[10px] ${mutedColor}`}>
                {canEditDb
                  ? 'All read/write operations for Mill List, Comments, Users, and Examiners route through this endpoint.'
                  : 'You have read-only access. Contact an Admin to modify the database endpoint.'}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label className={`text-[11px] font-semibold ${mutedColor}`}>
                  Google Sheet URL
                </label>
                <a
                  href={effectiveSheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1 text-[10px] font-bold hover:underline ${
                    isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'
                  }`}
                >
                  Open Sheet <ExternalLink size={10} />
                </a>
              </div>
              <input
                type="url"
                value={sheetUrlInput}
                onChange={(e) => setSheetUrlInput(e.target.value)}
                disabled={!canEditDb}
                placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                className={`${inputClass} font-mono text-[11px] ${!canEditDb ? 'opacity-70 cursor-not-allowed' : ''}`}
              />
              <span className={`text-[10px] ${mutedColor}`}>
                Paste your Google Sheet link (auto-detected if supported, or defaults to the linked Examiner Sheet).
              </span>
            </div>

            <div className={`p-2 rounded-sm border ${subSurface} grid grid-cols-2 gap-2 text-[11px]`}>
              <div>
                <span className={`block text-[10px] uppercase font-bold ${mutedColor}`}>Connected Sheets</span>
                <span className={`font-semibold ${titleColor}`}>Mill List, Comment, Users</span>
              </div>
              <div>
                <span className={`block text-[10px] uppercase font-bold ${mutedColor}`}>Last Latency Check</span>
                <span className={`font-semibold ${titleColor}`}>
                  {lastTestInfo ? `${lastTestInfo.latencyMs} ms (${lastTestInfo.testedAt})` : 'Not tested yet'}
                </span>
              </div>
            </div>

            {canEditDb && (
              <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                {isCustomUrl && (
                  <button
                    type="button"
                    onClick={handleResetEndpoint}
                    className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1 transition-colors ${
                      isDarkMode
                        ? 'border-[#334155] text-[#cbd5e1] hover:bg-[#1a2333]'
                        : 'border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
                    }`}
                  >
                    <RotateCcw size={12} />
                    Reset Default
                  </button>
                )}
                <button
                  type="submit"
                  className="px-3 py-1 rounded-sm bg-[#107c10] text-white text-xs font-semibold hover:bg-[#0c610c] flex items-center gap-1.5 transition-colors"
                >
                  <Save size={13} />
                  Save Endpoint
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Sync & Behavior Controls Card */}
        <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col gap-2.5`}>
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-[#1a2333] pb-1.5">
            <div className="flex items-center gap-1.5">
              <Sliders size={15} className="text-sky-500" />
              <h3 className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
                Sync, Cache & Table Preferences
              </h3>
            </div>
            <span className={`text-[10px] flex items-center gap-1 ${mutedColor}`}>
              <Clock size={11} />
              {lastSyncFormatted}
            </span>
          </div>

          <div className="flex flex-col gap-2">
            {/* Auto Sync Toggle */}
            <div className={`p-2 rounded-sm border ${subSurface} flex items-center justify-between gap-2`}>
              <div>
                <div className={`text-xs font-semibold ${titleColor}`}>Auto-Sync Examiner Cache on Startup</div>
                <div className={`text-[10px] ${mutedColor}`}>
                  Automatically refreshes local examiner lookup cache when cache expires.
                </div>
              </div>
              <button
                type="button"
                disabled={!canEditDb}
                onClick={() =>
                  onUpdateDbSettings({
                    ...dbSettings,
                    autoSyncOnStartup: !dbSettings.autoSyncOnStartup,
                  })
                }
                className={`px-2.5 py-1 rounded-sm text-[11px] font-bold border transition-colors ${
                  dbSettings.autoSyncOnStartup
                    ? 'bg-[#107c10] border-[#107c10] text-white'
                    : isDarkMode
                      ? 'bg-[#1a2333] border-[#334155] text-[#94a3b8]'
                      : 'bg-white border-[#e1e8ed] text-[#7f8c8d]'
                } disabled:opacity-50`}
              >
                {dbSettings.autoSyncOnStartup ? 'Enabled' : 'Disabled'}
              </button>
            </div>

            {/* Show Audit Columns Toggle */}
            <div className={`p-2 rounded-sm border ${subSurface} flex items-center justify-between gap-2`}>
              <div>
                <div className={`text-xs font-semibold ${titleColor}`}>Show Creator / Updator Audit Columns</div>
                <div className={`text-[10px] ${mutedColor}`}>
                  Displays audit metadata columns in Historical Records, Comments, and User tables for Admins.
                </div>
              </div>
              <button
                type="button"
                disabled={!canEditDb}
                onClick={() =>
                  onUpdateDbSettings({
                    ...dbSettings,
                    showAuditColumns: !dbSettings.showAuditColumns,
                  })
                }
                className={`px-2.5 py-1 rounded-sm text-[11px] font-bold border transition-colors ${
                  dbSettings.showAuditColumns
                    ? 'bg-[#107c10] border-[#107c10] text-white'
                    : isDarkMode
                      ? 'bg-[#1a2333] border-[#334155] text-[#94a3b8]'
                      : 'bg-white border-[#e1e8ed] text-[#7f8c8d]'
                } disabled:opacity-50`}
              >
                {dbSettings.showAuditColumns ? 'Visible' : 'Hidden'}
              </button>
            </div>

            {/* Cache TTL & Default Records Tab */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex flex-col gap-1">
                <label className={`text-[11px] font-semibold ${mutedColor}`}>Cache Expiry Interval</label>
                <select
                  value={dbSettings.cacheTtlMinutes}
                  disabled={!canEditDb}
                  onChange={(e) =>
                    onUpdateDbSettings({
                      ...dbSettings,
                      cacheTtlMinutes: Number(e.target.value),
                    })
                  }
                  className={inputClass}
                >
                  <option value={5}>Every 5 Minutes</option>
                  <option value={15}>Every 15 Minutes</option>
                  <option value={30}>Every 30 Minutes</option>
                  <option value={60}>Every 1 Hour</option>
                  <option value={0}>Manual Sync Only</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className={`text-[11px] font-semibold ${mutedColor}`}>Default Records View</label>
                <select
                  value={dbSettings.defaultRecordsTab}
                  disabled={!canEditDb}
                  onChange={(e) =>
                    onUpdateDbSettings({
                      ...dbSettings,
                      defaultRecordsTab: e.target.value as 'all' | 'own',
                    })
                  }
                  className={inputClass}
                >
                  <option value="own">Own Records</option>
                  <option value="all">All Records</option>
                </select>
              </div>
            </div>

            {/* Cache Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
              <button
                type="button"
                onClick={handleSyncExaminersClick}
                disabled={isCacheLoading}
                className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  isDarkMode
                    ? 'bg-[#1a2333] border-[#334155] text-[#4ade80] hover:bg-[#222b3b]'
                    : 'bg-[#ebf5eb] border-[#c3e6cb] text-[#107c10] hover:bg-[#d8edd8]'
                } disabled:opacity-50`}
              >
                {isCacheLoading ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                {isCacheLoading ? `Syncing Examiner DB (${syncTimer}s)` : 'Sync Examiner Cache Now'}
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                    isDarkMode
                      ? 'border-red-900/60 text-red-400 hover:bg-red-950/40'
                      : 'border-red-200 text-red-600 hover:bg-red-50'
                  }`}
                >
                  <Trash2 size={13} />
                  Clear Local Cache
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleClearCacheConfirm}
                    className="px-2 py-1 rounded-sm bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className={`px-2 py-1 rounded-sm border text-xs font-medium ${
                      isDarkMode ? 'border-[#334155] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#7f8c8d]'
                    }`}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Data Backup & Export Card */}
      <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
        <div>
          <h3 className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>Database Export & Backup</h3>
          <p className={`text-[11px] ${mutedColor}`}>
            Download local CSV spreadsheets (Excel UTF-8 compatible) or a complete JSON backup snapshot.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleExportMillCsv}
            disabled={millList.length === 0}
            className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
            } disabled:opacity-50`}
          >
            <Download size={13} className="text-[#107c10]" />
            Records CSV ({millList.length})
          </button>
          <button
            type="button"
            onClick={handleExportExaminersCsv}
            disabled={examinersCache.length === 0}
            className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
            } disabled:opacity-50`}
          >
            <Download size={13} className="text-sky-500" />
            Examiners CSV ({examinersCache.length})
          </button>
          <button
            type="button"
            onClick={handleExportJsonSnapshot}
            className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              isDarkMode
                ? 'bg-[#111827] border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
            }`}
          >
            <Download size={13} className="text-violet-500" />
            JSON Snapshot
          </button>
        </div>
      </div>

      {/* apps-script.gs Source Code Card */}
      <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col gap-2`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Code2 size={16} className="text-[#107c10]" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className={`text-xs font-bold uppercase tracking-wide ${titleColor}`}>
                  apps-script.gs
                </h3>
                <span
                  className={`px-1.5 py-0.5 rounded-sm text-[10px] font-mono font-semibold border ${
                    isDarkMode
                      ? 'bg-[#111827] border-[#334155] text-[#94a3b8]'
                      : 'bg-[#fafbfc] border-[#e1e8ed] text-[#64748b]'
                  }`}
                >
                  {scriptLinesCount} lines
                </span>
              </div>
              <p className={`text-[11px] ${mutedColor}`}>
                Google Apps Script backend code for Extensions &gt; Apps Script in your Google Spreadsheet.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyScript}
              className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                copiedScript
                  ? 'bg-[#107c10] border-[#107c10] text-white'
                  : isDarkMode
                    ? 'bg-[#111827] border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                    : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
              }`}
            >
              {copiedScript ? <CheckCircle2 size={13} /> : <Copy size={13} />}
              {copiedScript ? 'Copied!' : 'Copy Code'}
            </button>
            <button
              type="button"
              onClick={handleDownloadScript}
              className={`px-2.5 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                isDarkMode
                  ? 'bg-[#111827] border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                  : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
              }`}
            >
              <Download size={13} className="text-[#107c10]" />
              Download .gs
            </button>
            <button
              type="button"
              onClick={() => setIsScriptExpanded((prev) => !prev)}
              className={`px-2 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1 transition-colors ${
                isDarkMode
                  ? 'bg-[#111827] border-[#334155] text-[#94a3b8] hover:bg-[#1a2333]'
                  : 'bg-[#fafbfc] border-[#e1e8ed] text-[#64748b] hover:bg-[#f4f7f6]'
              }`}
            >
              {isScriptExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              {isScriptExpanded ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        {isScriptExpanded && (
          <div
            className={`rounded-sm border overflow-hidden ${
              isDarkMode ? 'bg-[#070a11] border-[#1a2333]' : 'bg-[#0f172a] border-[#1e293b]'
            }`}
          >
            <pre className="max-h-[420px] overflow-auto p-2.5 text-[11px] leading-relaxed font-mono text-slate-200 whitespace-pre">
              <code>{appsScriptCode}</code>
            </pre>
          </div>
        )}
      </div>
    </motion.div>
  );
}
