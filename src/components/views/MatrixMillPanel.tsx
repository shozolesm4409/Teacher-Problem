import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Calculator, Users, AlertCircle, UserX, Layers } from 'lucide-react';
import { MillEntry, User } from '../../types';

interface MatrixMillPanelProps {
  millList: MillEntry[];
  user: User | null;
  isDarkMode?: boolean;
}

type MatrixFilter = 'all' | 'asbe' | 'naBole';

export default function MatrixMillPanel({ millList, user, isDarkMode }: MatrixMillPanelProps) {
  const [filterMode, setFilterMode] = useState<MatrixFilter>('all');

  // Aggregate data strictly by Unique T-Pin, ensuring single Nick Name per T-Pin
  const matrixData = useMemo(() => {
    const map = new Map<string, { nickName: string; tPin: string; asbeBoleAseni: number; naBoleCholeAsese: number; total: number }>();

    millList.forEach(entry => {
      const tPin = (entry.tPin || '').toString().trim();
      if (!tPin) return;

      const tPinKey = tPin.toLowerCase();
      const nickName = (entry.nickName || '').toString().trim();
      const comment = (entry.comment || '').toString().trim();

      if (!map.has(tPinKey)) {
        map.set(tPinKey, {
          nickName: nickName || 'Unknown',
          tPin: tPin,
          asbeBoleAseni: 0,
          naBoleCholeAsese: 0,
          total: 0
        });
      }

      const record = map.get(tPinKey)!;
      // Keep the first non-empty nickName encountered for this unique T-Pin
      if (nickName && (record.nickName === 'Unknown' || !record.nickName)) {
        record.nickName = nickName;
      }

      const isAsbe = comment.toLowerCase().includes('আসবে বলে আসেনি');
      const isNaBole = comment.toLowerCase().includes('না বলে চলে এসেছে');

      if (isAsbe) {
        record.asbeBoleAseni += 1;
      }
      if (isNaBole) {
        record.naBoleCholeAsese += 1;
      }
      record.total += 1;
    });

    return Array.from(map.values())
      .sort((a, b) => b.total - a.total || a.nickName.localeCompare(b.nickName))
      .map((item, idx) => ({
        sl: idx + 1,
        ...item
      }));
  }, [millList]);

  // Grand totals
  const grandTotals = useMemo(() => {
    return matrixData.reduce((acc, curr) => {
      acc.asbeBoleAseni += curr.asbeBoleAseni;
      acc.naBoleCholeAsese += curr.naBoleCholeAsese;
      acc.total += curr.total;
      return acc;
    }, { asbeBoleAseni: 0, naBoleCholeAsese: 0, total: 0 });
  }, [matrixData]);

  const filteredRows = useMemo(() => {
    if (filterMode === 'asbe') {
      return matrixData.filter((r) => r.asbeBoleAseni > 0);
    }
    if (filterMode === 'naBole') {
      return matrixData.filter((r) => r.naBoleCholeAsese > 0);
    }
    return matrixData;
  }, [matrixData, filterMode]);

  const visibleTotals = useMemo(() => {
    return filteredRows.reduce(
      (acc, curr) => {
        acc.asbeBoleAseni += curr.asbeBoleAseni;
        acc.naBoleCholeAsese += curr.naBoleCholeAsese;
        acc.total += curr.total;
        return acc;
      },
      { asbeBoleAseni: 0, naBoleCholeAsese: 0, total: 0 }
    );
  }, [filteredRows]);

  const asbeShare =
    grandTotals.total > 0 ? ((grandTotals.asbeBoleAseni / grandTotals.total) * 100).toFixed(1) : '0.0';
  const naBoleShare =
    grandTotals.total > 0 ? ((grandTotals.naBoleCholeAsese / grandTotals.total) * 100).toFixed(1) : '0.0';
  const avgPerExaminer =
    matrixData.length > 0 ? (grandTotals.total / matrixData.length).toFixed(1) : '0.0';

  return (
    <motion.div
      key="matrix-mill"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col gap-2 p-0.5"
    >
      <div className={`p-2.5 rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} shadow-sm`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <Calculator className="text-[#107c10]" size={18} />
            <div>
              <h2 className={`text-sm font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>Matrix Mill Summary (Unique T-Pin)</h2>
              <p className={`text-[11px] ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Unique teacher/examiner attendance tracking aggregated by T-Pin.</p>
            </div>
          </div>
          {filterMode !== 'all' && (
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`px-2 py-1 rounded-sm border text-xs font-semibold transition-colors self-start sm:self-center ${
                isDarkMode
                  ? 'bg-[#1a2333] border-[#334155] text-[#e2e8f0] hover:bg-[#222b3b]'
                  : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
              }`}
            >
              Show All ({matrixData.length})
            </button>
          )}
        </div>

        {/* Counting Cards Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-2.5">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`p-2.5 rounded-sm border text-left flex items-center justify-between transition-all shadow-sm ${
              isDarkMode
                ? 'bg-gradient-to-br from-sky-950/50 via-[#0d121c] to-[#0f172a] border-sky-500/45'
                : 'bg-gradient-to-br from-sky-50 via-white to-sky-100/75 border-sky-200'
            } ${
              filterMode === 'all'
                ? isDarkMode
                  ? 'ring-2 ring-sky-400'
                  : 'ring-2 ring-sky-600'
                : 'opacity-85 hover:opacity-100'
            }`}
          >
            <div className="min-w-0">
              <div className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDarkMode ? 'text-sky-300' : 'text-sky-700'}`}>
                Unique T-Pins
              </div>
              <div className={`text-xl font-extrabold tabular-nums mt-0.5 ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                {matrixData.length.toLocaleString()}
              </div>
              <div className={`text-[10px] truncate ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                Total examiners
              </div>
            </div>
            <span className={`p-2 rounded-sm shrink-0 ${isDarkMode ? 'bg-sky-500/25 text-sky-300' : 'bg-sky-600 text-white'}`}>
              <Users size={16} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode((prev) => (prev === 'asbe' ? 'all' : 'asbe'))}
            className={`p-2.5 rounded-sm border text-left flex items-center justify-between transition-all shadow-sm ${
              isDarkMode
                ? 'bg-gradient-to-br from-orange-950/50 via-[#0d121c] to-[#0f172a] border-orange-500/45'
                : 'bg-gradient-to-br from-orange-50 via-white to-orange-100/75 border-orange-200'
            } ${
              filterMode === 'asbe'
                ? isDarkMode
                  ? 'ring-2 ring-orange-400'
                  : 'ring-2 ring-orange-500'
                : 'opacity-85 hover:opacity-100'
            }`}
          >
            <div className="min-w-0">
              <div className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDarkMode ? 'text-orange-300' : 'text-orange-700'}`}>
                আসবে বলে আসেনি
              </div>
              <div className={`text-xl font-extrabold tabular-nums mt-0.5 ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                {grandTotals.asbeBoleAseni.toLocaleString()}
              </div>
              <div className={`text-[10px] tabular-nums truncate ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                {asbeShare}% of total
              </div>
            </div>
            <span className={`p-2 rounded-sm shrink-0 ${isDarkMode ? 'bg-orange-500/25 text-orange-300' : 'bg-orange-500 text-white'}`}>
              <AlertCircle size={16} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode((prev) => (prev === 'naBole' ? 'all' : 'naBole'))}
            className={`p-2.5 rounded-sm border text-left flex items-center justify-between transition-all shadow-sm ${
              isDarkMode
                ? 'bg-gradient-to-br from-rose-950/50 via-[#0d121c] to-[#0f172a] border-rose-500/45'
                : 'bg-gradient-to-br from-rose-50 via-white to-rose-100/75 border-rose-200'
            } ${
              filterMode === 'naBole'
                ? isDarkMode
                  ? 'ring-2 ring-rose-400'
                  : 'ring-2 ring-rose-600'
                : 'opacity-85 hover:opacity-100'
            }`}
          >
            <div className="min-w-0">
              <div className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDarkMode ? 'text-rose-300' : 'text-rose-700'}`}>
                না বলে চলে এসেছে
              </div>
              <div className={`text-xl font-extrabold tabular-nums mt-0.5 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`}>
                {grandTotals.naBoleCholeAsese.toLocaleString()}
              </div>
              <div className={`text-[10px] tabular-nums truncate ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                {naBoleShare}% of total
              </div>
            </div>
            <span className={`p-2 rounded-sm shrink-0 ${isDarkMode ? 'bg-rose-500/25 text-rose-300' : 'bg-rose-600 text-white'}`}>
              <UserX size={16} />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`p-2.5 rounded-sm border text-left flex items-center justify-between transition-all shadow-sm ${
              isDarkMode
                ? 'bg-gradient-to-br from-[#064e3b]/50 via-[#0d121c] to-[#022c22]/60 border-[#107c10]/50'
                : 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/75 border-[#a7f3d0]'
            } hover:opacity-100`}
          >
            <div className="min-w-0">
              <div className={`text-[10px] font-bold uppercase tracking-wider truncate ${isDarkMode ? 'text-[#6ee7b7]' : 'text-[#047857]'}`}>
                Grand Total
              </div>
              <div className={`text-xl font-extrabold tabular-nums mt-0.5 ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                {grandTotals.total.toLocaleString()}
              </div>
              <div className={`text-[10px] tabular-nums truncate ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                Avg {avgPerExaminer} / T-Pin
              </div>
            </div>
            <span className={`p-2 rounded-sm shrink-0 ${isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'}`}>
              <Layers size={16} />
            </span>
          </button>
        </div>

        {/* Mobile View */}
        <div className="md:hidden flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto pr-0.5">
          {filteredRows.map((row, idx) => (
            <div key={idx} className={`p-2 rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} shadow-sm flex flex-col gap-1`}>
              <div className="flex justify-between items-center">
                <span className={`font-bold text-xs ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>{row.nickName}</span>
                <span className={`text-[11px] font-mono ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>T-Pin: {row.tPin}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-center pt-1.5 border-t border-gray-100 dark:border-gray-800 text-[11px]">
                <div className="bg-orange-500/10 text-orange-500 p-1 rounded-sm">
                  <span className="block font-bold text-xs tabular-nums">{row.asbeBoleAseni}</span>
                  <span className="text-[10px]">আসবে বলে আসেনি</span>
                </div>
                <div className="bg-red-500/10 text-red-500 p-1 rounded-sm">
                  <span className="block font-bold text-xs tabular-nums">{row.naBoleCholeAsese}</span>
                  <span className="text-[10px]">না বলে চলে এসেছে</span>
                </div>
                <div className="bg-green-500/10 text-green-500 p-1 rounded-sm">
                  <span className="block font-bold text-xs tabular-nums">{row.total}</span>
                  <span className="text-[10px]">Total</span>
                </div>
              </div>
            </div>
          ))}
          {filteredRows.length === 0 && (
            <div className={`p-4 text-center text-xs ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>No records available for Matrix Mill.</div>
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto max-h-[480px] overflow-y-auto p-1">
          <table className="w-full border-collapse text-xs min-w-max">
            <thead className={`sticky top-0 z-10 ${isDarkMode ? 'bg-[#1a2333]' : 'bg-[#fafbfc]'}`}>
              <tr className={`${isDarkMode ? 'bg-[#1a2333] border-[#334155]' : 'bg-[#fafbfc] border-[#e1e8ed]'} border-y`}>
                <th className={`text-left p-1.5 font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>SL</th>
                <th className={`text-left p-1.5 font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Nick Name</th>
                <th className={`text-left p-1.5 font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>T-Pin</th>
                <th className={`text-center p-1.5 font-semibold ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>আসবে বলে আসেনি</th>
                <th className={`text-center p-1.5 font-semibold ${isDarkMode ? 'text-red-400' : 'text-red-600'}`}>না বলে চলে এসেছে</th>
                <th className={`text-right p-1.5 font-semibold ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>Total</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row, idx) => (
                <tr key={idx} className={`${isDarkMode ? 'hover:bg-[#1a2333] border-[#1a2333]' : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'} transition-colors border-b last:border-b-0`}>
                  <td className={`p-1.5 tabular-nums ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>{row.sl}</td>
                  <td className={`p-1.5 font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>{row.nickName}</td>
                  <td className={`p-1.5 font-mono ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>{row.tPin}</td>
                  <td className="p-1.5 text-center font-bold tabular-nums text-orange-500">{row.asbeBoleAseni}</td>
                  <td className="p-1.5 text-center font-bold tabular-nums text-red-500">{row.naBoleCholeAsese}</td>
                  <td className={`p-1.5 text-right font-extrabold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>{row.total}</td>
                </tr>
              ))}
              {filteredRows.length > 0 && (
                <tr className={`${isDarkMode ? 'bg-[#111827] font-bold' : 'bg-gray-100 font-bold'}`}>
                  <td colSpan={3} className="p-1.5 text-right">
                    {filterMode === 'all' ? 'Grand Total:' : 'Filtered Total:'}
                  </td>
                  <td className="p-1.5 text-center text-orange-500 text-sm tabular-nums">{visibleTotals.asbeBoleAseni}</td>
                  <td className="p-1.5 text-center text-red-500 text-sm tabular-nums">{visibleTotals.naBoleCholeAsese}</td>
                  <td className="p-1.5 text-right text-[#107c10] text-sm tabular-nums">{visibleTotals.total}</td>
                </tr>
              )}
              {filteredRows.length === 0 && (
                <tr>
                  <td colSpan={6} className={`p-4 text-center text-xs ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>No records available to aggregate.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
