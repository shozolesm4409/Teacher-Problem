import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Loader2,
  Save,
  PlusCircle,
  Plus,
  Trash2,
  Copy,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../lib/api';
import { CommentOption, User as AppUser } from '../../types';

interface NewEntryFormProps {
  comments: CommentOption[];
  user: AppUser | null;
  onSuccess: () => void;
  isDarkMode?: boolean;
  examinersCache?: Array<{
    examinerName?: string;
    tPin?: string | number;
    institute?: string;
    department?: string;
    phone?: string;
  }>;
}

interface EntryDraftRow {
  id: string;
  date: string;
  tPin: string;
  nickName: string;
  phone: string;
  institute: string;
  department: string;
  comment: string;
}

function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

function createEmptyRow(defaults?: Partial<EntryDraftRow>): EntryDraftRow {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: defaults?.date || getTodayDateString(),
    tPin: '',
    nickName: '',
    phone: '',
    institute: '',
    department: '',
    comment: defaults?.comment || '',
  };
}

export default function NewEntryForm({
  comments,
  user,
  onSuccess,
  isDarkMode,
  examinersCache = [],
}: NewEntryFormProps) {
  const [rows, setRows] = useState<EntryDraftRow[]>(() => [createEmptyRow()]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const updateRow = (idx: number, field: keyof EntryDraftRow, value: string) => {
    setRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const nextRow = { ...row, [field]: value };
        if (field === 'tPin' && value.trim() && examinersCache.length > 0) {
          const match = examinersCache.find(
            (ex) => String(ex.tPin || '').trim().toLowerCase() === value.trim().toLowerCase()
          );
          if (match) {
            nextRow.institute = match.institute || nextRow.institute;
            nextRow.department = match.department || nextRow.department;
            nextRow.phone = match.phone ? String(match.phone) : nextRow.phone;
          }
        }
        return nextRow;
      })
    );
  };

  const addRow = () => {
    const lastRow = rows[rows.length - 1];
    setRows((prev) => [
      ...prev,
      createEmptyRow({
        date: lastRow?.date || getTodayDateString(),
        comment: lastRow?.comment || '',
      }),
    ]);
  };

  const duplicateRow = (idx: number) => {
    const target = rows[idx];
    if (!target) return;
    setRows((prev) => {
      const copy: EntryDraftRow = {
        ...target,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    });
  };

  const removeRow = (idx: number) => {
    setRows((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev));
  };

  const clearRows = () => {
    setRows([createEmptyRow()]);
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const trimmedRows = rows.map((r) => ({
      ...r,
      date: r.date.trim(),
      tPin: r.tPin.trim(),
      nickName: r.nickName.trim(),
      comment: r.comment.trim(),
    }));

    const incompleteIdx = trimmedRows.findIndex(
      (r) => !r.date || !r.tPin || !r.nickName || !r.comment
    );
    if (incompleteIdx !== -1) {
      setFeedback({
        type: 'error',
        message: `Row #${incompleteIdx + 1} is incomplete. Please fill Date, T-Pin, Nick Name, and Comment.`,
      });
      return;
    }

    setLoading(true);
    try {
      const nowIso = new Date().toISOString();
      const entriesPayload = trimmedRows.map((r) => ({
        date: r.date,
        tPin: r.tPin,
        nickName: r.nickName,
        phone: r.phone,
        institute: r.institute,
        department: r.department,
        comment: r.comment,
        creatorDate: nowIso,
        creatorName: user?.fullName || 'System',
        creatorUserId: user?.userId || 'system',
      }));

      const res = await api.addMillEntries(entriesPayload);
      if (res.success) {
        const count = res.data?.count ?? entriesPayload.length;
        setRows([createEmptyRow({ date: trimmedRows[trimmedRows.length - 1]?.date })]);
        onSuccess();
        setFeedback({
          type: 'success',
          message:
            count === 1
              ? '1 entry added to Google Sheet successfully.'
              : `${count} entries pushed to Google Sheet successfully.`,
        });
      } else {
        setFeedback({ type: 'error', message: res.error || 'Failed to save entries.' });
      }
    } catch {
      setFeedback({ type: 'error', message: 'Network error while saving entries.' });
    } finally {
      setLoading(false);
    }
  };

  const labelClass = `text-[11px] font-semibold ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`;
  const inputClass = `w-full p-1.5 border rounded-sm text-[13px] outline-none transition-all duration-200 ${
    isDarkMode
      ? 'bg-[#111827] border-[#334155] text-white focus:border-[#4ade80] placeholder:text-[#4b5563]'
      : 'bg-white border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'
  }`;

  return (
    <motion.div
      key="form"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      className={`${
        isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
      } p-2.5 rounded-sm border flex-shrink-0 transition-colors duration-300 shadow-sm`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <PlusCircle size={17} className="text-sky-500 shrink-0" />
          <div>
            <h2 className={`text-[15px] font-bold leading-tight ${isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]'}`}>
              New Entry ({rows.length} {rows.length === 1 ? 'Row' : 'Rows'})
            </h2>
            <p className={`text-[11px] ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>
              Add single or multiple entries together and push them all at once.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {rows.length > 1 && (
            <button
              type="button"
              onClick={clearRows}
              disabled={loading}
              className={`px-2 py-1 rounded-sm border text-xs font-semibold transition-colors ${
                isDarkMode
                  ? 'bg-[#1a2333] border-[#334155] text-[#cbd5e1] hover:bg-[#222b3b]'
                  : 'bg-[#fafbfc] border-[#e1e8ed] text-[#64748b] hover:bg-[#f4f7f6]'
              } disabled:opacity-50`}
            >
              Reset Rows
            </button>
          )}
          <button
            type="button"
            onClick={addRow}
            disabled={loading}
            className={`px-2.5 py-1 rounded-sm border text-xs font-bold flex items-center gap-1 transition-colors ${
              isDarkMode
                ? 'bg-sky-950/50 border-sky-500/40 text-sky-300 hover:bg-sky-900/60'
                : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'
            } disabled:opacity-50`}
          >
            <Plus size={13} />
            Add Row
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`mb-2.5 p-2 rounded-sm border text-xs flex items-center justify-between gap-2 ${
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
            {feedback.type === 'success' ? (
              <CheckCircle2 size={14} className="shrink-0" />
            ) : (
              <AlertCircle size={14} className="shrink-0" />
            )}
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

      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        {rows.map((row, idx) => (
          <div
            key={row.id}
            className={`p-2 rounded-sm border ${
              isDarkMode ? 'bg-[#111827]/70 border-[#1f293d]' : 'bg-[#fafbfc] border-[#e1e8ed]'
            }`}
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold tabular-nums ${
                    isDarkMode ? 'bg-sky-500/20 text-sky-300' : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  Entry #{idx + 1}
                </span>
                {row.institute && (
                  <span className={`text-[10px] truncate max-w-[220px] ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                    {row.institute}{row.department ? ` · ${row.department}` : ''}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => duplicateRow(idx)}
                  disabled={loading}
                  className={`p-1 rounded-sm transition-colors ${
                    isDarkMode
                      ? 'text-sky-400 hover:bg-[#1e293b]'
                      : 'text-sky-600 hover:bg-sky-50'
                  } disabled:opacity-50`}
                  title="Duplicate Row"
                >
                  <Copy size={13} />
                </button>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRow(idx)}
                    disabled={loading}
                    className={`p-1 rounded-sm transition-colors ${
                      isDarkMode
                        ? 'text-red-400 hover:bg-[#450a0a]'
                        : 'text-red-600 hover:bg-red-50'
                    } disabled:opacity-50`}
                    title="Remove Row"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <div className="flex flex-col gap-1 col-span-2 md:col-span-1">
                <label className={labelClass}>Date</label>
                <input
                  required
                  type="date"
                  value={row.date}
                  onChange={(e) => updateRow(idx, 'date', e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1 col-span-1">
                <label className={labelClass}>T-Pin Identifier</label>
                <input
                  required
                  type="text"
                  value={row.tPin}
                  onChange={(e) => updateRow(idx, 'tPin', e.target.value)}
                  placeholder="Enter T-Pin"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1 col-span-1">
                <label className={labelClass}>Subject Alias (Nick Name)</label>
                <input
                  required
                  type="text"
                  value={row.nickName}
                  onChange={(e) => updateRow(idx, 'nickName', e.target.value)}
                  placeholder="Enter Nick Name"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col gap-1 col-span-2 md:col-span-1">
                <label className={labelClass}>Categorical Comment</label>
                <select
                  required
                  value={row.comment}
                  onChange={(e) => updateRow(idx, 'comment', e.target.value)}
                  className={inputClass}
                >
                  <option value="">Select Status...</option>
                  {comments.map((c, cIdx) => (
                    <option key={cIdx} value={c.comment}>
                      {c.comment}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        ))}

        <div className="flex flex-row items-center gap-2 mt-0.5">
          <button
            type="button"
            onClick={addRow}
            disabled={loading}
            className={`shrink-0 whitespace-nowrap px-2.5 sm:px-3 py-2 rounded-sm border font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 ${
              isDarkMode
                ? 'bg-[#1a2333] border-[#334155] text-sky-300 hover:bg-[#222b3b]'
                : 'bg-[#f0f9ff] border-sky-200 text-sky-700 hover:bg-sky-100'
            } disabled:opacity-50`}
          >
            <Plus size={14} />
            Add Another Entry
          </button>

          <button
            type="submit"
            disabled={loading}
            className={`flex-1 whitespace-nowrap py-2 px-3 sm:px-4 rounded-sm font-semibold text-xs transition-all duration-200 flex items-center justify-center gap-1.5 sm:gap-2 ${
              isDarkMode
                ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
            } disabled:opacity-50`}
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
            {rows.length === 1 ? 'Submit' : `Submit (${rows.length})`}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
