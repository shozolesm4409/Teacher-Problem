import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  FileText,
  Users,
  Building2,
  AlertCircle,
  Calendar,
  Filter,
  RotateCcw,
  TrendingUp,
  Award,
  UserCheck,
  BarChart3,
  CalendarDays,
  Utensils,
  Coffee,
  Moon as DinnerIcon,
  Layers,
} from 'lucide-react';
import { DailyMillMonth, MillEntry } from '../../types';
import { api } from '../../lib/api';
import { getCachedDailyMillList, saveCachedDailyMillList } from '../../lib/dbSettings';

interface ReportPanelProps {
  millList: MillEntry[];
  dailyMillList?: DailyMillMonth[];
  isDarkMode?: boolean;
}

type DatePreset = 'all' | '7d' | '30d' | 'month';
type ReportSection = 'all' | 'examiner' | 'dailyMill';

const CHART_COLORS = [
  '#107c10',
  '#0ea5e9',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#14b8a6',
  '#ec4899',
  '#6366f1',
  '#84cc16',
  '#64748b',
];

function parseEntryDate(raw?: string): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Handle YYYY-MM-DD cleanly in local time
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) return d;
  }

  // Handle DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]) - 1;
    const year = Number(dmyMatch[3]);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) return d;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toISODateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatShortDate(isoKey: string): string {
  const d = parseEntryDate(isoKey);
  if (!d) return isoKey;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function truncateLabel(text: string, maxLen = 22): string {
  if (text.length <= maxLen) return text;
  return `${text.slice(0, maxLen - 1)}…`;
}

function toNumeric(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

export default function ReportPanel({
  millList,
  dailyMillList = [],
  isDarkMode = false,
}: ReportPanelProps) {
  const [reportSection, setReportSection] = useState<ReportSection>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  const [selectedInstitute, setSelectedInstitute] = useState<string>('all');
  const [selectedMillMonthSl, setSelectedMillMonthSl] = useState<string>('all');
  const [localDailyMillMonths, setLocalDailyMillMonths] = useState<DailyMillMonth[]>(() => {
    if (dailyMillList.length > 0) return dailyMillList;
    return getCachedDailyMillList() ?? [];
  });

  useEffect(() => {
    if (dailyMillList.length > 0) {
      setLocalDailyMillMonths(dailyMillList);
    }
  }, [dailyMillList]);

  useEffect(() => {
    if (dailyMillList.length === 0 && getCachedDailyMillList() === null) {
      api
        .getDailyMillList()
        .then((res) => {
          if (res.success && Array.isArray(res.data)) {
            setLocalDailyMillMonths(res.data);
            saveCachedDailyMillList(res.data);
          }
        })
        .catch(() => {
          // ignore background load failure
        });
    }
  }, [dailyMillList.length]);

  const institutesList = useMemo(() => {
    const set = new Set<string>();
    millList.forEach((entry) => {
      const inst = entry.institute?.trim();
      if (inst) set.add(inst);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [millList]);

  const handlePresetChange = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset === 'all') {
      setFromDate('');
      setToDate('');
      return;
    }

    const now = new Date();
    const todayKey = toISODateKey(now);
    let start = new Date(now);

    if (preset === '7d') {
      start.setDate(now.getDate() - 6);
    } else if (preset === '30d') {
      start.setDate(now.getDate() - 29);
    } else if (preset === 'month') {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    setFromDate(toISODateKey(start));
    setToDate(todayKey);
  };

  const resetFilters = () => {
    setDatePreset('all');
    setFromDate('');
    setToDate('');
    setSelectedInstitute('all');
    setSelectedMillMonthSl('all');
  };

  const hasActiveFilters =
    fromDate !== '' || toDate !== '' || selectedInstitute !== 'all' || selectedMillMonthSl !== 'all';

  const filteredEntries = useMemo(() => {
    const fromTime = fromDate ? parseEntryDate(fromDate)?.setHours(0, 0, 0, 0) : null;
    const toTime = toDate ? parseEntryDate(toDate)?.setHours(23, 59, 59, 999) : null;

    return millList.filter((entry) => {
      if (selectedInstitute !== 'all') {
        const inst = entry.institute?.trim() || '';
        if (inst !== selectedInstitute) return false;
      }

      if (fromTime !== null || toTime !== null) {
        const parsed = parseEntryDate(entry.date || entry.creatorDate);
        if (!parsed) return false;
        const t = parsed.getTime();
        if (fromTime !== null && t < fromTime) return false;
        if (toTime !== null && t > toTime) return false;
      }

      return true;
    });
  }, [millList, fromDate, toDate, selectedInstitute]);

  const analytics = useMemo(() => {
    const total = filteredEntries.length;
    const commentCounts: Record<string, number> = {};
    const instituteCounts: Record<string, number> = {};
    const departmentCounts: Record<string, number> = {};
    const creatorCounts: Record<string, number> = {};
    const dailyCounts: Record<string, { dateKey: string; total: number; didNotCome: number; leftWithoutNotice: number; other: number }> = {};
    const tPinMap: Record<
      string,
      {
        tPin: string;
        nickName: string;
        institute: string;
        department: string;
        total: number;
        didNotCome: number;
        leftWithoutNotice: number;
      }
    > = {};
    const uniqueDepartments = new Set<string>();
    const uniqueInstitutes = new Set<string>();

    filteredEntries.forEach((entry) => {
      const comment = entry.comment && entry.comment.trim() !== '' ? entry.comment.trim() : 'No Comment';
      commentCounts[comment] = (commentCounts[comment] || 0) + 1;

      const institute = entry.institute && entry.institute.trim() !== '' ? entry.institute.trim() : 'Unspecified';
      instituteCounts[institute] = (instituteCounts[institute] || 0) + 1;
      if (institute !== 'Unspecified') uniqueInstitutes.add(institute);

      const department = entry.department && entry.department.trim() !== '' ? entry.department.trim() : 'Unspecified';
      departmentCounts[department] = (departmentCounts[department] || 0) + 1;
      if (department !== 'Unspecified') uniqueDepartments.add(department);

      const creator = entry.creatorName && entry.creatorName.trim() !== '' ? entry.creatorName.trim() : 'System / Unknown';
      creatorCounts[creator] = (creatorCounts[creator] || 0) + 1;

      // Daily trend grouping
      const parsedDate = parseEntryDate(entry.date || entry.creatorDate);
      if (parsedDate) {
        const dateKey = toISODateKey(parsedDate);
        if (!dailyCounts[dateKey]) {
          dailyCounts[dateKey] = {
            dateKey,
            total: 0,
            didNotCome: 0,
            leftWithoutNotice: 0,
            other: 0,
          };
        }
        dailyCounts[dateKey].total += 1;
        if (comment.includes('আসবে বলে আসেনি')) {
          dailyCounts[dateKey].didNotCome += 1;
        } else if (comment.includes('না বলে চলে এসেছে')) {
          dailyCounts[dateKey].leftWithoutNotice += 1;
        } else {
          dailyCounts[dateKey].other += 1;
        }
      }

      // Unique T-Pin aggregation
      const rawPin = entry.tPin ? String(entry.tPin).trim() : '';
      const pinKey = rawPin || `NO_PIN_${entry.nickName || entry.sl}`;
      if (!tPinMap[pinKey]) {
        tPinMap[pinKey] = {
          tPin: rawPin || 'N/A',
          nickName: entry.nickName?.trim() || 'Unknown',
          institute: institute === 'Unspecified' ? '—' : institute,
          department: department === 'Unspecified' ? '—' : department,
          total: 0,
          didNotCome: 0,
          leftWithoutNotice: 0,
        };
      } else {
        // Fill missing metadata from subsequent records if earlier record lacked them
        if (tPinMap[pinKey].institute === '—' && institute !== 'Unspecified') {
          tPinMap[pinKey].institute = institute;
        }
        if (tPinMap[pinKey].department === '—' && department !== 'Unspecified') {
          tPinMap[pinKey].department = department;
        }
      }
      tPinMap[pinKey].total += 1;
      if (comment.includes('আসবে বলে আসেনি')) {
        tPinMap[pinKey].didNotCome += 1;
      } else if (comment.includes('না বলে চলে এসেছে')) {
        tPinMap[pinKey].leftWithoutNotice += 1;
      }
    });

    const commentBreakdown = Object.entries(commentCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({
        name,
        value,
        percentage: total > 0 ? Number(((value / total) * 100).toFixed(1)) : 0,
      }));

    const topInstitutes = Object.entries(instituteCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({
        name,
        shortName: truncateLabel(name, 20),
        count,
        percentage: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0,
      }));

    const topDepartments = Object.entries(departmentCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({
        name,
        shortName: truncateLabel(name, 16),
        count,
        percentage: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0,
      }));

    const topCreators = Object.entries(creatorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({
        name,
        shortName: truncateLabel(name, 16),
        count,
      }));

    const dailyTrend = Object.values(dailyCounts)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .map((item) => ({
        ...item,
        label: formatShortDate(item.dateKey),
      }));

    const uniqueExaminerList = Object.values(tPinMap).sort((a, b) => b.total - a.total);
    const uniqueTeachersCount = uniqueExaminerList.length;
    const avgPerTeacher = uniqueTeachersCount > 0 ? (total / uniqueTeachersCount).toFixed(2) : '0.00';
    const topCategory = commentBreakdown[0] || null;
    const peakDay =
      dailyTrend.length > 0
        ? dailyTrend.reduce((max, cur) => (cur.total > max.total ? cur : max), dailyTrend[0])
        : null;

    return {
      total,
      uniqueTeachersCount,
      avgPerTeacher,
      uniqueInstitutesCount: uniqueInstitutes.size,
      uniqueDepartmentsCount: uniqueDepartments.size,
      topCategory,
      peakDay,
      commentBreakdown,
      topInstitutes,
      topDepartments,
      topCreators,
      dailyTrend,
      topExaminers: uniqueExaminerList.slice(0, 10),
    };
  }, [filteredEntries]);

  const dailyMillAnalytics = useMemo(() => {
    const fromTime = fromDate ? parseEntryDate(fromDate)?.setHours(0, 0, 0, 0) : null;
    const toTime = toDate ? parseEntryDate(toDate)?.setHours(23, 59, 59, 999) : null;

    const targetMonths =
      selectedMillMonthSl === 'all'
        ? localDailyMillMonths
        : localDailyMillMonths.filter((m) => String(m.sl) === String(selectedMillMonthSl));

    let totalEntries = 0;
    let totalLunch = 0;
    let totalNasta = 0;
    let totalDinner = 0;

    const dateMap: Record<
      string,
      { dateKey: string; lunch: number; nasta: number; dinner: number; total: number; entries: number }
    > = {};
    const typeMap: Record<
      string,
      { name: string; entries: number; lunch: number; nasta: number; dinner: number; total: number }
    > = {};

    const monthlySummary = targetMonths.map((m) => {
      const items = (Array.isArray(m.allMonthData) ? m.allMonthData : []).filter((it) => {
        if (fromTime === null && toTime === null) return true;
        const parsed = parseEntryDate(it.Date);
        if (!parsed) return false;
        const t = parsed.getTime();
        if (fromTime !== null && t < fromTime) return false;
        if (toTime !== null && t > toTime) return false;
        return true;
      });

      let mLunch = 0;
      let mNasta = 0;
      let mDinner = 0;

      items.forEach((it) => {
        const lunch = toNumeric(it.Lunch);
        const nasta = toNumeric(it.Nasta);
        const dinner = toNumeric(it.Dinner);
        const itemTotal = lunch + nasta + dinner;

        mLunch += lunch;
        mNasta += nasta;
        mDinner += dinner;

        const parsedDate = parseEntryDate(it.Date);
        if (parsedDate) {
          const dateKey = toISODateKey(parsedDate);
          if (!dateMap[dateKey]) {
            dateMap[dateKey] = { dateKey, lunch: 0, nasta: 0, dinner: 0, total: 0, entries: 0 };
          }
          dateMap[dateKey].lunch += lunch;
          dateMap[dateKey].nasta += nasta;
          dateMap[dateKey].dinner += dinner;
          dateMap[dateKey].total += itemTotal;
          dateMap[dateKey].entries += 1;
        }

        const typeKey = it.Type?.trim() || 'Other';
        if (!typeMap[typeKey]) {
          typeMap[typeKey] = { name: typeKey, entries: 0, lunch: 0, nasta: 0, dinner: 0, total: 0 };
        }
        typeMap[typeKey].entries += 1;
        typeMap[typeKey].lunch += lunch;
        typeMap[typeKey].nasta += nasta;
        typeMap[typeKey].dinner += dinner;
        typeMap[typeKey].total += itemTotal;
      });

      const mTotal = mLunch + mNasta + mDinner;
      totalEntries += items.length;
      totalLunch += mLunch;
      totalNasta += mNasta;
      totalDinner += mDinner;

      return {
        sl: m.sl,
        id: m.id,
        monthName: m.monthName,
        shortName: truncateLabel(m.monthName || `SL #${m.sl}`, 12),
        entries: items.length,
        lunch: mLunch,
        nasta: mNasta,
        dinner: mDinner,
        total: mTotal,
        avgPerEntry: items.length > 0 ? (mTotal / items.length).toFixed(1) : '0.0',
      };
    });

    const combinedMeals = totalLunch + totalNasta + totalDinner;
    const dailyTrend = Object.values(dateMap)
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .map((item) => ({
        ...item,
        label: formatShortDate(item.dateKey),
      }));

    const mealComposition = [
      {
        name: 'Lunch',
        value: totalLunch,
        percentage: combinedMeals > 0 ? Number(((totalLunch / combinedMeals) * 100).toFixed(1)) : 0,
        color: '#107c10',
      },
      {
        name: 'Nasta',
        value: totalNasta,
        percentage: combinedMeals > 0 ? Number(((totalNasta / combinedMeals) * 100).toFixed(1)) : 0,
        color: '#f97316',
      },
      {
        name: 'Dinner',
        value: totalDinner,
        percentage: combinedMeals > 0 ? Number(((totalDinner / combinedMeals) * 100).toFixed(1)) : 0,
        color: '#0ea5e9',
      },
    ].filter((seg) => seg.value > 0);

    const typeBreakdown = Object.values(typeMap)
      .sort((a, b) => b.total - a.total)
      .map((t) => ({
        ...t,
        percentage: combinedMeals > 0 ? Number(((t.total / combinedMeals) * 100).toFixed(1)) : 0,
      }));

    const peakMealDay =
      dailyTrend.length > 0
        ? dailyTrend.reduce((max, cur) => (cur.total > max.total ? cur : max), dailyTrend[0])
        : null;

    return {
      totalMonths: targetMonths.length,
      totalEntries,
      totalLunch,
      totalNasta,
      totalDinner,
      combinedMeals,
      avgMealsPerEntry: totalEntries > 0 ? (combinedMeals / totalEntries).toFixed(1) : '0.0',
      peakMealDay,
      monthlySummary,
      dailyTrend,
      mealComposition,
      typeBreakdown,
    };
  }, [localDailyMillMonths, selectedMillMonthSl, fromDate, toDate]);

  const cardSurface = isDarkMode
    ? 'bg-[#0d121c] border-[#1a2333]'
    : 'bg-white border-[#e1e8ed]';
  const subHeaderSurface = isDarkMode
    ? 'bg-[#0a0e17] border-[#1a2333]'
    : 'bg-[#fafbfc] border-[#e1e8ed]';
  const titleColor = isDarkMode ? 'text-[#f8fafc]' : 'text-[#1e293b]';
  const mutedColor = isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]';
  const axisTickColor = isDarkMode ? '#94a3b8' : '#64748b';
  const gridStroke = isDarkMode ? '#1a2333' : '#e2e8f0';
  const tooltipStyle = {
    borderRadius: '2px',
    border: isDarkMode ? '1px solid #1e293b' : '1px solid #e1e8ed',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)',
    backgroundColor: isDarkMode ? '#0d121c' : '#ffffff',
    color: isDarkMode ? '#f8fafc' : '#1e293b',
    fontSize: '12px',
  };

  return (
    <motion.div
      key="report"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col gap-2"
    >
      {/* Header & Interactive Filter Bar */}
      <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-2`}>
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 size={16} className="text-[#107c10]" />
            <h1 className={`text-base font-extrabold tracking-tight ${titleColor}`}>
              Analytics & Insights Report
            </h1>
          </div>
          <p className={`text-[11px] mt-0.5 ${mutedColor}`}>
            Sourced from {millList.length.toLocaleString()} historical logs &amp; {localDailyMillMonths.length} Daily Mill months
            {hasActiveFilters && (
              <span>
                {' '}· Showing <strong className={titleColor}>{analytics.total.toLocaleString()}</strong> filtered logs
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Report Section Tabs */}
          <div className={`inline-flex items-center p-0.5 rounded-sm border ${isDarkMode ? 'bg-[#0a0e17] border-[#1a2333]' : 'bg-[#f4f7f6] border-[#e1e8ed]'}`}>
            {(
              [
                { id: 'all', label: 'All Reports' },
                { id: 'examiner', label: 'Examiner Logs' },
                { id: 'dailyMill', label: 'Daily Mill List' },
              ] as { id: ReportSection; label: string }[]
            ).map((sec) => {
              const active = reportSection === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setReportSection(sec.id)}
                  className={`px-2 py-0.5 rounded-sm text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#0ea5e9] text-white shadow-xs'
                      : isDarkMode
                        ? 'text-[#94a3b8] hover:text-[#f8fafc]'
                        : 'text-[#64748b] hover:text-[#1e293b]'
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          {/* Quick Date Presets */}
          <div className={`inline-flex items-center p-0.5 rounded-sm border ${isDarkMode ? 'bg-[#0a0e17] border-[#1a2333]' : 'bg-[#f4f7f6] border-[#e1e8ed]'}`}>
            {(
              [
                { id: 'all', label: 'All Time' },
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: 'month', label: 'This Month' },
              ] as { id: DatePreset; label: string }[]
            ).map((preset) => {
              const active = datePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetChange(preset.id)}
                  className={`px-2 py-0.5 rounded-sm text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? isDarkMode
                        ? 'bg-[#107c10] text-white'
                        : 'bg-[#107c10] text-white shadow-xs'
                      : isDarkMode
                        ? 'text-[#94a3b8] hover:text-[#f8fafc]'
                        : 'text-[#64748b] hover:text-[#1e293b]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Custom Date Range */}
          <div className="flex items-center gap-1">
            <div className="relative flex items-center">
              <Calendar size={12} className={`absolute left-2 pointer-events-none ${mutedColor}`} />
              <input
                type="date"
                value={fromDate}
                aria-label="From date"
                onChange={(e) => {
                  setDatePreset('all');
                  setFromDate(e.target.value);
                }}
                className={`pl-6 pr-1.5 py-1 rounded-sm border text-xs font-medium ${
                  isDarkMode
                    ? 'bg-[#111827] border-[#1e293b] text-[#f8fafc]'
                    : 'bg-white border-[#e1e8ed] text-[#1e293b]'
                }`}
              />
            </div>
            <span className={`text-xs ${mutedColor}`}>to</span>
            <input
              type="date"
              value={toDate}
              aria-label="To date"
              onChange={(e) => {
                setDatePreset('all');
                setToDate(e.target.value);
              }}
              className={`px-1.5 py-1 rounded-sm border text-xs font-medium ${
                isDarkMode
                  ? 'bg-[#111827] border-[#1e293b] text-[#f8fafc]'
                  : 'bg-white border-[#e1e8ed] text-[#1e293b]'
              }`}
            />
          </div>

          {/* Institute Filter */}
          <div className="relative flex items-center">
            <Filter size={12} className={`absolute left-2 pointer-events-none ${mutedColor}`} />
            <select
              value={selectedInstitute}
              aria-label="Filter by Institute"
              onChange={(e) => setSelectedInstitute(e.target.value)}
              className={`pl-6 pr-5 py-1 rounded-sm border text-xs font-medium max-w-[170px] ${
                isDarkMode
                  ? 'bg-[#111827] border-[#1e293b] text-[#f8fafc]'
                  : 'bg-white border-[#e1e8ed] text-[#1e293b]'
              }`}
            >
              <option value="all">All Institutes ({institutesList.length})</option>
              {institutesList.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className={`px-2 py-1 rounded-sm border text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                isDarkMode
                  ? 'border-[#334155] text-[#e2e8f0] hover:bg-[#1a2333]'
                  : 'border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6]'
              }`}
            >
              <RotateCcw size={12} />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Examiner Problems Section */}
      {(reportSection === 'all' || reportSection === 'examiner') && (
        <>
          {/* KPI Strip (4 Columns) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1.5 transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#064e3b]/45 via-[#0d121c] to-[#022c22]/50 border-[#107c10]/45'
            : 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/70 border-[#a7f3d0]'
        }`}>
          <div className="flex items-center justify-between gap-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#6ee7b7]' : 'text-[#047857]'}`}>
              Total Records
            </span>
            <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'}`}>
              <FileText size={13} />
            </span>
          </div>
          <div>
            <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
              {analytics.total.toLocaleString()}
            </div>
            <div className={`text-[10px] mt-0.5 ${mutedColor}`}>
              {analytics.peakDay
                ? `Peak: ${analytics.peakDay.label} (${analytics.peakDay.total})`
                : 'No dated entries'}
            </div>
          </div>
        </div>

        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1.5 transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#0c4a6e]/45 via-[#0d121c] to-[#0f172a] border-sky-500/45'
            : 'bg-gradient-to-br from-[#f0f9ff] via-white to-[#e0f2fe]/75 border-sky-200'
        }`}>
          <div className="flex items-center justify-between gap-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-sky-300' : 'text-sky-700'}`}>
              Unique Teachers
            </span>
            <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-sky-500/25 text-sky-400' : 'bg-sky-500 text-white'}`}>
              <Users size={13} />
            </span>
          </div>
          <div>
            <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
              {analytics.uniqueTeachersCount.toLocaleString()}
            </div>
            <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
              Avg {analytics.avgPerTeacher} records / teacher
            </div>
          </div>
        </div>

        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1.5 transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#4c1d95]/40 via-[#0d121c] to-[#0f172a] border-violet-500/45'
            : 'bg-gradient-to-br from-[#f5f3ff] via-white to-[#ede9fe]/75 border-violet-200'
        }`}>
          <div className="flex items-center justify-between gap-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-violet-300' : 'text-violet-700'}`}>
              Institutes & Depts
            </span>
            <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-violet-500/25 text-violet-400' : 'bg-violet-600 text-white'}`}>
              <Building2 size={13} />
            </span>
          </div>
          <div>
            <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-violet-400' : 'text-violet-600'}`}>
              {analytics.uniqueInstitutesCount.toLocaleString()}
            </div>
            <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
              Across {analytics.uniqueDepartmentsCount} active departments
            </div>
          </div>
        </div>

        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1.5 transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#78350f]/40 via-[#0d121c] to-[#0f172a] border-amber-500/45'
            : 'bg-gradient-to-br from-[#fffbeb] via-white to-[#fef3c7]/75 border-amber-200'
        }`}>
          <div className="flex items-center justify-between gap-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
              Primary Category
            </span>
            <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-amber-500/25 text-amber-400' : 'bg-amber-500 text-white'}`}>
              <AlertCircle size={13} />
            </span>
          </div>
          <div>
            <div className={`text-sm font-bold truncate ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`} title={analytics.topCategory?.name || 'N/A'}>
              {analytics.topCategory ? analytics.topCategory.name : 'No Data'}
            </div>
            <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
              {analytics.topCategory
                ? `${analytics.topCategory.value.toLocaleString()} records · ${analytics.topCategory.percentage}% share`
                : '0 records matched'}
            </div>
          </div>
        </div>
      </div>

      {analytics.total === 0 ? (
        <div className={`p-6 rounded-sm border ${cardSurface} shadow-sm flex flex-col items-center justify-center text-center gap-2`}>
          <BarChart3 size={28} className={mutedColor} />
          <h3 className={`text-sm font-bold ${titleColor}`}>No Matching Records Found</h3>
          <p className={`text-xs max-w-md ${mutedColor}`}>
            There are no historical records matching the selected date range or institute filter.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-1 px-2.5 py-1 rounded-sm bg-[#107c10] text-white text-xs font-semibold hover:bg-[#0c610c] transition-colors"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Row 1: Daily Trend AreaChart + Comment Distribution Donut PieChart */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
            <div className={`lg:col-span-2 p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className={`text-sm font-bold flex items-center gap-1.5 ${titleColor}`}>
                    <TrendingUp size={14} className="text-[#107c10]" />
                    Daily Entry Trend
                  </h2>
                  <p className={`text-[11px] ${mutedColor}`}>
                    Chronological volume of recorded entries by date
                  </p>
                </div>
                <span className={`text-[11px] font-semibold tabular-nums ${mutedColor}`}>
                  {analytics.dailyTrend.length} active days
                </span>
              </div>
              <div className="w-full h-[260px]">
                {analytics.dailyTrend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics.dailyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <defs>
                        <linearGradient id="reportAreaFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#107c10" stopOpacity={0.32} />
                          <stop offset="95%" stopColor="#107c10" stopOpacity={0.02} />
                        </linearGradient>
                        <linearGradient id="reportAreaDidNotCome" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: axisTickColor }}
                        axisLine={{ stroke: gridStroke }}
                        tickLine={false}
                        minTickGap={20}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: axisTickColor }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                      <Area
                        type="monotone"
                        dataKey="total"
                        name="Total Entries"
                        stroke="#107c10"
                        strokeWidth={2}
                        fill="url(#reportAreaFill)"
                        activeDot={{ r: 5 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="didNotCome"
                        name="আসবে বলে আসেনি"
                        stroke="#f59e0b"
                        strokeWidth={1.75}
                        fill="url(#reportAreaDidNotCome)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className={`flex items-center justify-center h-full text-xs ${mutedColor}`}>
                    No dated records available for trend timeline
                  </div>
                )}
              </div>
            </div>

            <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
              <div className="mb-1.5">
                <h2 className={`text-sm font-bold ${titleColor}`}>Comment Distribution</h2>
                <p className={`text-[11px] ${mutedColor}`}>Share by reported issue category</p>
              </div>
              <div className="w-full h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RechartsPieChart>
                    <Pie
                      data={analytics.commentBreakdown}
                      cx="50%"
                      cy="45%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {analytics.commentBreakdown.map((_, index) => (
                        <Cell key={`pie-cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: unknown, name: unknown, props: any) => [
                        `${value} (${props?.payload?.percentage ?? 0}%)`,
                        String(name),
                      ]}
                      contentStyle={tooltipStyle}
                    />
                    <Legend
                      layout="horizontal"
                      verticalAlign="bottom"
                      align="center"
                      wrapperStyle={{ fontSize: '11px', color: axisTickColor }}
                    />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 2: Top Institutes + Top Departments + Entries by Staff/Creator */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
            {/* Top Institutes Horizontal BarChart */}
            <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className={`text-sm font-bold flex items-center gap-1.5 ${titleColor}`}>
                    <Building2 size={14} className="text-[#0ea5e9]" />
                    Top Institutes
                  </h2>
                  <p className={`text-[11px] ${mutedColor}`}>Highest volume by institution</p>
                </div>
                <span className={`text-[11px] tabular-nums ${mutedColor}`}>Top {analytics.topInstitutes.length}</span>
              </div>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.topInstitutes}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: axisTickColor }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={110}
                      tick={{ fontSize: 11, fill: axisTickColor }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value: unknown, _name: unknown, props: any) => [
                        `${value} records (${props?.payload?.percentage ?? 0}%)`,
                        props?.payload?.name || 'Institute',
                      ]}
                      contentStyle={tooltipStyle}
                    />
                    <Bar dataKey="count" name="Records" fill="#0ea5e9" radius={[0, 2, 2, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Department Breakdown BarChart */}
            <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className={`text-sm font-bold flex items-center gap-1.5 ${titleColor}`}>
                    <Award size={14} className="text-[#8b5cf6]" />
                    Department Breakdown
                  </h2>
                  <p className={`text-[11px] ${mutedColor}`}>Record volume across departments</p>
                </div>
                <span className={`text-[11px] tabular-nums ${mutedColor}`}>Top {analytics.topDepartments.length}</span>
              </div>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.topDepartments}
                    margin={{ top: 8, right: 8, left: -18, bottom: 24 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                    <XAxis
                      dataKey="shortName"
                      tick={{ fontSize: 10, fill: axisTickColor }}
                      axisLine={{ stroke: gridStroke }}
                      tickLine={false}
                      interval={0}
                      angle={-25}
                      textAnchor="end"
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: axisTickColor }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value: unknown, _name: unknown, props: any) => [
                        `${value} records (${props?.payload?.percentage ?? 0}%)`,
                        props?.payload?.name || 'Department',
                      ]}
                      contentStyle={tooltipStyle}
                    />
                    <Bar dataKey="count" name="Records" fill="#8b5cf6" radius={[2, 2, 0, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Staff / Creator Activity BarChart */}
            <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h2 className={`text-sm font-bold flex items-center gap-1.5 ${titleColor}`}>
                    <UserCheck size={14} className="text-[#14b8a6]" />
                    Entries by Staff
                  </h2>
                  <p className={`text-[11px] ${mutedColor}`}>Logging activity by creator name</p>
                </div>
                <span className={`text-[11px] tabular-nums ${mutedColor}`}>Top {analytics.topCreators.length}</span>
              </div>
              <div className="w-full h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.topCreators}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: axisTickColor }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortName"
                      width={100}
                      tick={{ fontSize: 11, fill: axisTickColor }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(value: unknown, _name: unknown, props: any) => [
                        `${value} entries`,
                        props?.payload?.name || 'Creator',
                      ]}
                      contentStyle={tooltipStyle}
                    />
                    <Bar dataKey="count" name="Entries Logged" fill="#14b8a6" radius={[0, 2, 2, 0]} barSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 3: Detailed Category Breakdown & Most Frequent Examiners Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
            {/* Category Breakdown Table */}
            <div className={`rounded-sm border ${cardSurface} overflow-hidden shadow-sm flex flex-col`}>
              <div className={`px-2.5 py-2 border-b ${subHeaderSurface} flex items-center justify-between`}>
                <h2 className={`text-sm font-bold ${titleColor}`}>Records by Category (Comment)</h2>
                <span className={`text-[11px] font-semibold tabular-nums ${mutedColor}`}>
                  {analytics.commentBreakdown.length} categories
                </span>
              </div>
              <div className="overflow-x-auto flex-grow p-1">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr>
                      <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                        Category / Comment
                      </th>
                      <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold w-24`}>
                        Distribution
                      </th>
                      <th className={`text-right p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                        Count
                      </th>
                      <th className={`text-right p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                        Share
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.commentBreakdown.map((item, idx) => (
                      <tr
                        key={item.name}
                        className={`${isDarkMode ? 'hover:bg-[#1a2333]/60 border-[#1a2333]' : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'} transition-colors border-b last:border-b-0`}
                      >
                        <td className={`p-1.5 font-medium ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full flex-shrink-0"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                            />
                            <span className="truncate max-w-[200px]" title={item.name}>
                              {item.name}
                            </span>
                          </div>
                        </td>
                        <td className="p-1.5">
                          <div className={`w-full h-1.5 rounded-sm overflow-hidden ${isDarkMode ? 'bg-[#1a2333]' : 'bg-[#e2e8f0]'}`}>
                            <div
                              className="h-full rounded-sm"
                              style={{
                                width: `${Math.min(100, item.percentage)}%`,
                                backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                              }}
                            />
                          </div>
                        </td>
                        <td className={`p-1.5 text-right font-bold tabular-nums ${titleColor}`}>
                          {item.value.toLocaleString()}
                        </td>
                        <td className={`p-1.5 text-right font-medium tabular-nums ${mutedColor}`}>
                          {item.percentage.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Most Frequent Examiners (Unique T-Pin) Table */}
            <div className={`rounded-sm border ${cardSurface} overflow-hidden shadow-sm flex flex-col`}>
              <div className={`px-2.5 py-2 border-b ${subHeaderSurface} flex items-center justify-between`}>
                <h2 className={`text-sm font-bold ${titleColor}`}>Top Frequent Examiners (Unique T-Pin)</h2>
                <span className={`text-[11px] font-semibold tabular-nums ${mutedColor}`}>
                  Top {analytics.topExaminers.length} of {analytics.uniqueTeachersCount}
                </span>
              </div>
              <div className="overflow-x-auto flex-grow p-1">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr>
                      <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                        SL
                      </th>
                      <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                        Examiner & T-Pin
                      </th>
                      <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                        Institute
                      </th>
                      <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.topExaminers.map((person, idx) => (
                      <tr
                        key={`${person.tPin}-${idx}`}
                        className={`${isDarkMode ? 'hover:bg-[#1a2333]/60 border-[#1a2333]' : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'} transition-colors border-b last:border-b-0`}
                      >
                        <td className={`p-1 font-mono tabular-nums ${mutedColor}`}>
                          {idx + 1}
                        </td>
                        <td className="p-1">
                          <div className={`font-semibold ${titleColor}`}>{person.nickName}</div>
                          <div className={`text-[11px] font-mono tabular-nums ${mutedColor}`}>
                            T-Pin: {person.tPin} · {person.department}
                          </div>
                        </td>
                        <td className={`p-1 max-w-[150px] truncate ${mutedColor}`} title={person.institute}>
                          {person.institute}
                        </td>
                        <td className="p-1 text-right">
                          <span className={`font-bold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                            {person.total}
                          </span>
                          {(person.didNotCome > 0 || person.leftWithoutNotice > 0) && (
                            <div className={`text-[10px] tabular-nums ${mutedColor}`}>
                              {person.didNotCome}/{person.leftWithoutNotice}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
        </>
      )}

      {/* Daily Mill List Report & Charts Section */}
      {(reportSection === 'all' || reportSection === 'dailyMill') && (
        <div className="flex flex-col gap-2 pt-1">
          {/* Daily Mill Section Header & Month Selector */}
          <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2`}>
            <div className="flex items-center gap-2">
              <span className={`p-1.5 rounded-sm ${isDarkMode ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-100 text-cyan-700'}`}>
                <CalendarDays size={16} />
              </span>
              <div>
                <h2 className={`text-sm font-extrabold tracking-tight ${titleColor}`}>
                  Daily Mill List Report &amp; Charts
                </h2>
                <p className={`text-[11px] ${mutedColor}`}>
                  Lunch, Nasta &amp; Dinner volume across {dailyMillAnalytics.totalMonths} month(s) and {dailyMillAnalytics.totalEntries.toLocaleString()} daily entries
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                value={selectedMillMonthSl}
                onChange={(e) => setSelectedMillMonthSl(e.target.value)}
                aria-label="Filter Daily Mill Month"
                className={`px-2 py-1 rounded-sm border text-xs font-semibold outline-none ${
                  isDarkMode
                    ? 'bg-[#111827] border-[#1e293b] text-[#f8fafc]'
                    : 'bg-white border-[#e1e8ed] text-[#1e293b]'
                }`}
              >
                <option value="all">All Months ({localDailyMillMonths.length})</option>
                {localDailyMillMonths.map((m) => (
                  <option key={m.sl} value={String(m.sl)}>
                    {m.monthName} ({m.id})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Daily Mill 5-Column Colorful KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            <div
              className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1 transition-colors ${
                isDarkMode
                  ? 'bg-gradient-to-br from-cyan-950/50 via-[#0d121c] to-[#0f172a] border-cyan-500/45'
                  : 'bg-gradient-to-br from-cyan-50 via-white to-cyan-100/75 border-cyan-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-cyan-300' : 'text-cyan-700'}`}>
                  Daily Entries
                </span>
                <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-cyan-500/25 text-cyan-300' : 'bg-cyan-600 text-white'}`}>
                  <CalendarDays size={13} />
                </span>
              </div>
              <div>
                <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-cyan-400' : 'text-cyan-700'}`}>
                  {dailyMillAnalytics.totalEntries.toLocaleString()}
                </div>
                <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
                  Across {dailyMillAnalytics.totalMonths} month(s)
                </div>
              </div>
            </div>

            <div
              className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1 transition-colors ${
                isDarkMode
                  ? 'bg-gradient-to-br from-[#064e3b]/50 via-[#0d121c] to-[#022c22]/55 border-[#107c10]/50'
                  : 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/75 border-[#a7f3d0]'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#6ee7b7]' : 'text-[#047857]'}`}>
                  Total Lunch
                </span>
                <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'}`}>
                  <Utensils size={13} />
                </span>
              </div>
              <div>
                <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                  {dailyMillAnalytics.totalLunch.toLocaleString()}
                </div>
                <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
                  {dailyMillAnalytics.combinedMeals > 0
                    ? `${((dailyMillAnalytics.totalLunch / dailyMillAnalytics.combinedMeals) * 100).toFixed(1)}% of meals`
                    : '0% of meals'}
                </div>
              </div>
            </div>

            <div
              className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1 transition-colors ${
                isDarkMode
                  ? 'bg-gradient-to-br from-orange-950/50 via-[#0d121c] to-[#0f172a] border-orange-500/45'
                  : 'bg-gradient-to-br from-orange-50 via-white to-orange-100/75 border-orange-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-orange-300' : 'text-orange-700'}`}>
                  Total Nasta
                </span>
                <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-orange-500/25 text-orange-300' : 'bg-orange-500 text-white'}`}>
                  <Coffee size={13} />
                </span>
              </div>
              <div>
                <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                  {dailyMillAnalytics.totalNasta.toLocaleString()}
                </div>
                <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
                  {dailyMillAnalytics.combinedMeals > 0
                    ? `${((dailyMillAnalytics.totalNasta / dailyMillAnalytics.combinedMeals) * 100).toFixed(1)}% of meals`
                    : '0% of meals'}
                </div>
              </div>
            </div>

            <div
              className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1 transition-colors ${
                isDarkMode
                  ? 'bg-gradient-to-br from-sky-950/50 via-[#0d121c] to-[#0f172a] border-sky-500/45'
                  : 'bg-gradient-to-br from-sky-50 via-white to-sky-100/75 border-sky-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-sky-300' : 'text-sky-700'}`}>
                  Total Dinner
                </span>
                <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-sky-500/25 text-sky-300' : 'bg-sky-500 text-white'}`}>
                  <DinnerIcon size={13} />
                </span>
              </div>
              <div>
                <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                  {dailyMillAnalytics.totalDinner.toLocaleString()}
                </div>
                <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
                  {dailyMillAnalytics.combinedMeals > 0
                    ? `${((dailyMillAnalytics.totalDinner / dailyMillAnalytics.combinedMeals) * 100).toFixed(1)}% of meals`
                    : '0% of meals'}
                </div>
              </div>
            </div>

            <div
              className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between gap-1 col-span-2 sm:col-span-1 transition-colors ${
                isDarkMode
                  ? 'bg-gradient-to-br from-amber-950/50 via-[#0d121c] to-[#0f172a] border-amber-500/45'
                  : 'bg-gradient-to-br from-amber-50 via-white to-amber-100/75 border-amber-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
                  Combined Meals
                </span>
                <span className={`p-1 rounded-sm ${isDarkMode ? 'bg-amber-500/25 text-amber-300' : 'bg-amber-500 text-white'}`}>
                  <Layers size={13} />
                </span>
              </div>
              <div>
                <div className={`text-xl font-extrabold tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                  {dailyMillAnalytics.combinedMeals.toLocaleString()}
                </div>
                <div className={`text-[10px] mt-0.5 tabular-nums ${mutedColor}`}>
                  {dailyMillAnalytics.peakMealDay
                    ? `Peak: ${dailyMillAnalytics.peakMealDay.label} (${dailyMillAnalytics.peakMealDay.total})`
                    : `Avg ${dailyMillAnalytics.avgMealsPerEntry} / entry`}
                </div>
              </div>
            </div>
          </div>

          {dailyMillAnalytics.totalEntries === 0 ? (
            <div className={`p-6 rounded-sm border ${cardSurface} shadow-sm flex flex-col items-center justify-center text-center gap-2`}>
              <CalendarDays size={26} className="text-cyan-500" />
              <h3 className={`text-sm font-bold ${titleColor}`}>No Daily Mill Entries Found</h3>
              <p className={`text-xs max-w-md ${mutedColor}`}>
                Add months and daily Lunch, Nasta, and Dinner entries in Daily Mill List to view trend charts and meal reports here.
              </p>
            </div>
          ) : (
            <>
              {/* Daily Mill Charts Row 1: Daily Meal Trend AreaChart + Meal Composition Donut */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
                <div className={`lg:col-span-2 p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className={`text-sm font-bold flex items-center gap-1.5 ${titleColor}`}>
                        <TrendingUp size={14} className="text-cyan-500" />
                        Daily Meal Trend (Lunch, Nasta &amp; Dinner)
                      </h3>
                      <p className={`text-[11px] ${mutedColor}`}>
                        Day-by-day meal distribution across recorded dates
                      </p>
                    </div>
                    <span className={`text-[11px] font-semibold tabular-nums ${mutedColor}`}>
                      {dailyMillAnalytics.dailyTrend.length} dates
                    </span>
                  </div>
                  <div className="w-full h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyMillAnalytics.dailyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                        <defs>
                          <linearGradient id="dmLunchFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#107c10" stopOpacity={0.32} />
                            <stop offset="95%" stopColor="#107c10" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="dmNastaFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f97316" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="dmDinnerFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.28} />
                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: axisTickColor }}
                          axisLine={{ stroke: gridStroke }}
                          tickLine={false}
                          minTickGap={18}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: axisTickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                        <Area
                          type="monotone"
                          dataKey="lunch"
                          name="Lunch"
                          stroke="#107c10"
                          strokeWidth={2}
                          fill="url(#dmLunchFill)"
                        />
                        <Area
                          type="monotone"
                          dataKey="nasta"
                          name="Nasta"
                          stroke="#f97316"
                          strokeWidth={2}
                          fill="url(#dmNastaFill)"
                        />
                        <Area
                          type="monotone"
                          dataKey="dinner"
                          name="Dinner"
                          stroke="#0ea5e9"
                          strokeWidth={2}
                          fill="url(#dmDinnerFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
                  <div className="mb-1.5">
                    <h3 className={`text-sm font-bold ${titleColor}`}>Meal Composition</h3>
                    <p className={`text-[11px] ${mutedColor}`}>Share of Lunch, Nasta &amp; Dinner</p>
                  </div>
                  <div className="w-full h-[250px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RechartsPieChart>
                        <Pie
                          data={dailyMillAnalytics.mealComposition}
                          cx="50%"
                          cy="45%"
                          innerRadius={48}
                          outerRadius={78}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {dailyMillAnalytics.mealComposition.map((seg) => (
                            <Cell key={`meal-pie-${seg.name}`} fill={seg.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value: unknown, name: unknown, props: any) => [
                            `${Number(value).toLocaleString()} (${props?.payload?.percentage ?? 0}%)`,
                            String(name),
                          ]}
                          contentStyle={tooltipStyle}
                        />
                        <Legend
                          layout="horizontal"
                          verticalAlign="bottom"
                          align="center"
                          wrapperStyle={{ fontSize: '11px', color: axisTickColor }}
                        />
                      </RechartsPieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Daily Mill Charts Row 2: Monthly Comparison BarChart + Meals by Type BarChart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className={`text-sm font-bold flex items-center gap-1.5 ${titleColor}`}>
                        <CalendarDays size={14} className="text-cyan-500" />
                        Monthly Meal Comparison
                      </h3>
                      <p className={`text-[11px] ${mutedColor}`}>Lunch, Nasta &amp; Dinner totals per month</p>
                    </div>
                    <span className={`text-[11px] tabular-nums ${mutedColor}`}>
                      {dailyMillAnalytics.monthlySummary.length} months
                    </span>
                  </div>
                  <div className="w-full h-[240px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dailyMillAnalytics.monthlySummary}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis
                          dataKey="shortName"
                          tick={{ fontSize: 11, fill: axisTickColor }}
                          axisLine={{ stroke: gridStroke }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: axisTickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                        <Bar dataKey="lunch" name="Lunch" fill="#107c10" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="nasta" name="Nasta" fill="#f97316" radius={[2, 2, 0, 0]} />
                        <Bar dataKey="dinner" name="Dinner" fill="#0ea5e9" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className={`p-2.5 rounded-sm border ${cardSurface} shadow-sm flex flex-col`}>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className={`text-sm font-bold flex items-center gap-1.5 ${titleColor}`}>
                        <Layers size={14} className="text-violet-500" />
                        Meals by Program Type
                      </h3>
                      <p className={`text-[11px] ${mutedColor}`}>Model Test, Academic, EAP, VAP &amp; Other</p>
                    </div>
                    <span className={`text-[11px] tabular-nums ${mutedColor}`}>
                      {dailyMillAnalytics.typeBreakdown.length} types
                    </span>
                  </div>
                  <div className="w-full h-[240px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dailyMillAnalytics.typeBreakdown}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11, fill: axisTickColor }}
                          axisLine={{ stroke: gridStroke }}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: axisTickColor }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                        <Bar dataKey="lunch" name="Lunch" stackId="meals" fill="#107c10" />
                        <Bar dataKey="nasta" name="Nasta" stackId="meals" fill="#f97316" />
                        <Bar dataKey="dinner" name="Dinner" stackId="meals" fill="#0ea5e9" radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Daily Mill Tables Row 3: Monthly Summary Report + Type Breakdown Report */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                <div className={`rounded-sm border ${cardSurface} overflow-hidden shadow-sm flex flex-col`}>
                  <div className={`px-2.5 py-2 border-b ${subHeaderSurface} flex items-center justify-between`}>
                    <h3 className={`text-sm font-bold ${titleColor}`}>Monthly Meal Summary Report</h3>
                    <span className={`text-[11px] font-semibold tabular-nums ${mutedColor}`}>
                      {dailyMillAnalytics.monthlySummary.length} months
                    </span>
                  </div>
                  <div className="overflow-x-auto flex-grow p-1">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr>
                          <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Month
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Rows
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Lunch
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Nasta
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Dinner
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Total
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyMillAnalytics.monthlySummary.map((row) => (
                          <tr
                            key={row.sl}
                            className={`${isDarkMode ? 'hover:bg-[#1a2333]/60 border-[#1a2333]' : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'} transition-colors border-b`}
                          >
                            <td className="p-1">
                              <div className={`font-semibold ${titleColor}`}>{row.monthName}</div>
                              <div className={`text-[10px] font-mono ${mutedColor}`}>{row.id}</div>
                            </td>
                            <td className={`p-1 text-right tabular-nums ${mutedColor}`}>{row.entries}</td>
                            <td className={`p-1 text-right font-bold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                              {row.lunch.toLocaleString()}
                            </td>
                            <td className={`p-1 text-right font-bold tabular-nums ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                              {row.nasta.toLocaleString()}
                            </td>
                            <td className={`p-1 text-right font-bold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                              {row.dinner.toLocaleString()}
                            </td>
                            <td className={`p-1 text-right font-extrabold tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                              {row.total.toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className={`${isDarkMode ? 'bg-[#1a2333]/80 border-t border-[#334155]' : 'bg-[#fafbfc] border-t border-[#e1e8ed]'} font-bold`}>
                          <td className={`p-1 ${titleColor}`}>Total</td>
                          <td className={`p-1 text-right tabular-nums ${titleColor}`}>{dailyMillAnalytics.totalEntries}</td>
                          <td className={`p-1 text-right tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                            {dailyMillAnalytics.totalLunch.toLocaleString()}
                          </td>
                          <td className={`p-1 text-right tabular-nums ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                            {dailyMillAnalytics.totalNasta.toLocaleString()}
                          </td>
                          <td className={`p-1 text-right tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                            {dailyMillAnalytics.totalDinner.toLocaleString()}
                          </td>
                          <td className={`p-1 text-right tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                            {dailyMillAnalytics.combinedMeals.toLocaleString()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>

                <div className={`rounded-sm border ${cardSurface} overflow-hidden shadow-sm flex flex-col`}>
                  <div className={`px-2.5 py-2 border-b ${subHeaderSurface} flex items-center justify-between`}>
                    <h3 className={`text-sm font-bold ${titleColor}`}>Daily Mill Breakdown by Type</h3>
                    <span className={`text-[11px] font-semibold tabular-nums ${mutedColor}`}>
                      {dailyMillAnalytics.typeBreakdown.length} categories
                    </span>
                  </div>
                  <div className="overflow-x-auto flex-grow p-1">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr>
                          <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Type
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Entries
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Lunch
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Nasta
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Dinner
                          </th>
                          <th className={`text-right p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#94a3b8]' : 'border-[#e1e8ed] text-[#64748b]'} font-semibold`}>
                            Share
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {dailyMillAnalytics.typeBreakdown.map((item, idx) => (
                          <tr
                            key={item.name}
                            className={`${isDarkMode ? 'hover:bg-[#1a2333]/60 border-[#1a2333]' : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'} transition-colors border-b last:border-b-0`}
                          >
                            <td className={`p-1 font-semibold ${titleColor}`}>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="w-2 h-2 rounded-full flex-shrink-0"
                                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                                />
                                <span>{item.name}</span>
                              </div>
                            </td>
                            <td className={`p-1 text-right tabular-nums ${mutedColor}`}>{item.entries}</td>
                            <td className={`p-1 text-right font-bold tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>
                              {item.lunch.toLocaleString()}
                            </td>
                            <td className={`p-1 text-right font-bold tabular-nums ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                              {item.nasta.toLocaleString()}
                            </td>
                            <td className={`p-1 text-right font-bold tabular-nums ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                              {item.dinner.toLocaleString()}
                            </td>
                            <td className={`p-1 text-right font-semibold tabular-nums ${mutedColor}`}>
                              {item.total.toLocaleString()} ({item.percentage.toFixed(1)}%)
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </motion.div>
  );
}
