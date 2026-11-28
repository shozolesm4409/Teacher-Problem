import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { 
  PlusCircle, 
  Table as TableIcon, 
  PieChart, 
  Users, 
  Database, 
  ArrowUpRight, 
  CheckCircle2, 
  Building2, 
  Calendar,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { MillEntry, User, CommentOption } from '../../types';
import { hasModulePerm } from '../../lib/permissions';

interface DashboardProps {
  millList: MillEntry[];
  user: User | null;
  examinersCache: any[];
  comments: CommentOption[];
  onNavigate: (tab: 'form' | 'table' | 'matrix' | 'users' | 'report' | 'comments' | 'database') => void;
  isDarkMode?: boolean;
}

export default function Dashboard({ 
  millList, 
  user, 
  examinersCache, 
  comments, 
  onNavigate, 
  isDarkMode 
}: DashboardProps) {
  const totalEntries = millList.length;
  
  const todayStr = new Date().toISOString().split('T')[0];
  const todayEntries = useMemo(() => {
    return millList.filter(item => {
      if (!item.date) return false;
      try {
        const d = new Date(item.date).toISOString().split('T')[0];
        return d === todayStr;
      } catch (e) {
        return false;
      }
    }).length;
  }, [millList, todayStr]);

  const uniqueInstitutesCount = useMemo(() => {
    return new Set(millList.map(item => item.institute).filter(Boolean)).size;
  }, [millList]);

  const recentEntries = useMemo(() => {
    return [...millList].sort((a, b) => (Number(b.sl) || 0) - (Number(a.sl) || 0)).slice(0, 5);
  }, [millList]);

  const formatDateString = (dateStr?: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <motion.div
      key="dashboard"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="flex flex-col gap-2"
    >
      {/* Welcome Hero Banner */}
      <div className={`relative overflow-hidden rounded-sm border p-2.5 md:p-3 ${
        isDarkMode 
          ? 'bg-gradient-to-br from-[#0d121c] via-[#111827] to-[#0a0e17] border-[#1a2333]' 
          : 'bg-gradient-to-br from-white via-[#f9fafb] to-[#f4f7f6] border-[#e1e8ed]'
      } shadow-sm`}>
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 rounded-full bg-[#107c10]/10 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <img 
              src="https://media.licdn.com/dms/image/v2/D4E03AQGmsDKBaZo11w/profile-displayphoto-scale_200_200/B4EZenFWidGwAY-/0/1750854889953?e=2147483647&v=beta&t=7-JOvdyIKHjXOUCvcy5JUZYlWdGqcRtvceYthLn0TU8" 
              alt="Profile" 
              className="w-10 h-10 rounded-full border-2 border-[#107c10] shadow-md object-cover"
              referrerPolicy="no-referrer"
            />
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold ${
                  isDarkMode ? 'bg-[#4ade80]/10 text-[#4ade80]' : 'bg-[#107c10]/10 text-[#107c10]'
                }`}>
                  {user?.role || 'User'} Portal
                </span>
                <span className={`text-[11px] flex items-center gap-1 ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>
                  <ShieldCheck size={12} className="text-[#107c10]" /> Verified Session
                </span>
              </div>
              <h1 className={`text-lg md:text-xl font-extrabold tracking-tight ${isDarkMode ? 'text-[#f8fafc]' : 'text-[#1e293b]'}`}>
                Welcome back, {user?.fullName || 'Teacher'}!
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {hasModulePerm(user, 'entry', 'read') && (
              <button
                onClick={() => onNavigate('form')}
                className={`px-3 py-1.5 rounded-sm font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm ${
                  isDarkMode 
                    ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]' 
                    : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                }`}
              >
                <PlusCircle size={15} />
                New Entry
              </button>
            )}
            {hasModulePerm(user, 'records', 'read') && (
              <button
                onClick={() => onNavigate('table')}
                className={`px-3 py-1.5 rounded-sm font-bold text-xs flex items-center gap-1.5 transition-all border ${
                  isDarkMode 
                    ? 'bg-[#1a2333] border-[#334155] text-[#e2e8f0] hover:bg-[#222b3b]' 
                    : 'bg-white border-[#e1e8ed] text-[#2c3e50] hover:bg-gray-50'
                }`}
              >
                <TableIcon size={15} />
                View Records
              </button>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {/* Total Records */}
        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between relative overflow-hidden group transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#064e3b]/45 via-[#0d121c] to-[#022c22]/50 border-[#107c10]/45 hover:border-[#4ade80]/70'
            : 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/70 border-[#a7f3d0] hover:border-[#107c10]/60'
        }`}>
          <div className={`absolute top-2 right-2 p-1 rounded-sm shadow-xs ${
            isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'
          }`}>
            <Database size={14} />
          </div>
          <div className="pr-7">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#6ee7b7]' : 'text-[#047857]'}`}>Total Records</span>
            <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>{totalEntries}</div>
          </div>
          <div className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[10px] ${isDarkMode ? 'border-[#107c10]/25' : 'border-[#a7f3d0]/70'}`}>
            <span className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#475569]'}>Synced from Sheet</span>
            <span className={`font-semibold flex items-center gap-0.5 ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'}`}>Live <ArrowUpRight size={10} /></span>
          </div>
        </div>

        {/* Today's Entries */}
        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between relative overflow-hidden group transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#1e3a8a]/40 via-[#0d121c] to-[#0f172a] border-blue-500/40 hover:border-blue-400/70'
            : 'bg-gradient-to-br from-[#eff6ff] via-white to-[#dbeafe]/70 border-[#bfdbfe] hover:border-blue-500/60'
        }`}>
          <div className={`absolute top-2 right-2 p-1 rounded-sm shadow-xs ${
            isDarkMode ? 'bg-blue-500/25 text-blue-400' : 'bg-blue-600 text-white'
          }`}>
            <Calendar size={14} />
          </div>
          <div className="pr-7">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>Today's Entries</span>
            <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{todayEntries}</div>
          </div>
          <div className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[10px] ${isDarkMode ? 'border-blue-500/25' : 'border-[#bfdbfe]/70'}`}>
            <span className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#475569]'}>Recorded Today</span>
            <span className={`font-semibold flex items-center gap-0.5 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>Active <ArrowUpRight size={10} /></span>
          </div>
        </div>

        {/* Unique Institutes */}
        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between relative overflow-hidden group transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#78350f]/40 via-[#0d121c] to-[#0f172a] border-amber-500/40 hover:border-amber-400/70'
            : 'bg-gradient-to-br from-[#fffbeb] via-white to-[#fef3c7]/75 border-[#fde68a] hover:border-amber-500/60'
        }`}>
          <div className={`absolute top-2 right-2 p-1 rounded-sm shadow-xs ${
            isDarkMode ? 'bg-amber-500/25 text-amber-400' : 'bg-amber-500 text-white'
          }`}>
            <Building2 size={14} />
          </div>
          <div className="pr-7">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>Institutes</span>
            <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>{uniqueInstitutesCount}</div>
          </div>
          <div className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[10px] ${isDarkMode ? 'border-amber-500/25' : 'border-[#fde68a]/70'}`}>
            <span className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#475569]'}>Participating</span>
            <span className={`font-semibold flex items-center gap-0.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>Verified <ArrowUpRight size={10} /></span>
          </div>
        </div>

        {/* Examiner Cache Status */}
        <div className={`p-2.5 rounded-sm border shadow-sm flex flex-col justify-between relative overflow-hidden group transition-colors ${
          isDarkMode
            ? 'bg-gradient-to-br from-[#4c1d95]/40 via-[#0d121c] to-[#0f172a] border-purple-500/40 hover:border-purple-400/70'
            : 'bg-gradient-to-br from-[#faf5ff] via-white to-[#f3e8ff]/75 border-[#e9d5ff] hover:border-purple-500/60'
        }`}>
          <div className={`absolute top-2 right-2 p-1 rounded-sm shadow-xs ${
            isDarkMode ? 'bg-purple-500/25 text-purple-400' : 'bg-purple-600 text-white'
          }`}>
            <Sparkles size={14} />
          </div>
          <div className="pr-7">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-purple-300' : 'text-purple-700'}`}>Examiner Cache</span>
            <div className={`text-xl font-extrabold mt-0.5 tabular-nums ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>{examinersCache.length}</div>
          </div>
          <div className={`mt-2 pt-1.5 border-t flex items-center justify-between text-[10px] ${isDarkMode ? 'border-purple-500/25' : 'border-[#e9d5ff]/70'}`}>
            <span className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#475569]'}>Local Cache Ready</span>
            <span className={`font-semibold flex items-center gap-0.5 ${isDarkMode ? 'text-purple-400' : 'text-purple-600'}`}>Fast <CheckCircle2 size={10} /></span>
          </div>
        </div>
      </div>

      {/* Main Sections Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
        {/* Recent Activity List */}
        <div className={`lg:col-span-2 rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} p-2.5 shadow-sm flex flex-col`}>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className={`text-sm font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>Recent Records Activity</h2>
              <p className={`text-[11px] ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>Latest entries added to the system</p>
            </div>
            {hasModulePerm(user, 'records', 'read') && (
              <button 
                onClick={() => onNavigate('table')}
                className={`text-xs font-bold ${isDarkMode ? 'text-[#4ade80] hover:underline' : 'text-[#107c10] hover:underline'}`}
              >
                View All →
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            {recentEntries.map((entry, idx) => (
              <div 
                key={idx}
                className={`p-2 rounded-sm border transition-all ${
                  isDarkMode 
                    ? 'bg-[#111827] border-[#1f293d] hover:border-[#334155]' 
                    : 'bg-[#fafbfc] border-[#e1e8ed] hover:border-gray-300'
                } flex items-center justify-between gap-2`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-7 h-7 rounded-sm flex items-center justify-center font-bold text-[11px] shrink-0 ${
                    isDarkMode ? 'bg-[#1a2333] text-[#4ade80]' : 'bg-[#ebf5eb] text-[#107c10]'
                  }`}>
                    #{entry.sl || idx + 1}
                  </div>
                  <div className="min-w-0">
                    <h3 className={`font-bold text-xs truncate ${isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]'}`}>
                      {entry.nickName || 'Unnamed'} <span className={`text-[11px] font-normal ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>({entry.tPin})</span>
                    </h3>
                    <p className={`text-[11px] flex items-center gap-1 mt-0.5 truncate ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>
                      <span className="truncate">{entry.institute || 'No Institute'}</span> • <span className="shrink-0">{formatDateString(entry.date)}</span>
                    </p>
                  </div>
                </div>

                <span className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold shrink-0 ${
                  isDarkMode ? 'bg-[#003d29] text-[#34d399]' : 'bg-[#e3fcef] text-[#006644]'
                }`}>
                  {entry.comment || 'Active'}
                </span>
              </div>
            ))}

            {recentEntries.length === 0 && (
              <div className={`p-4 text-center text-xs ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>
                No recent activity found.
              </div>
            )}
          </div>
        </div>

        {/* Quick Shortcuts & System Status */}
        <div className="flex flex-col gap-2">
          <div className={`rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} p-2.5 shadow-sm`}>
            <h2 className={`text-sm font-bold mb-2 ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>Quick Navigation</h2>
            <div className="flex flex-col gap-1.5">
              {hasModulePerm(user, 'entry', 'read') && (
                <button 
                  onClick={() => onNavigate('form')}
                  className={`w-full p-2 rounded-sm font-semibold text-xs flex items-center justify-between transition-colors border ${
                    isDarkMode ? 'bg-[#111827] border-[#1f293d] text-[#e2e8f0] hover:bg-[#1a2333]' : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-gray-100'
                  }`}
                >
                  <span className="flex items-center gap-2"><PlusCircle size={14} className="text-[#107c10]" /> New Entry Form</span>
                  <ArrowUpRight size={14} className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'} />
                </button>
              )}
              {hasModulePerm(user, 'records', 'read') && (
                <button 
                  onClick={() => onNavigate('table')}
                  className={`w-full p-2 rounded-sm font-semibold text-xs flex items-center justify-between transition-colors border ${
                    isDarkMode ? 'bg-[#111827] border-[#1f293d] text-[#e2e8f0] hover:bg-[#1a2333]' : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-gray-100'
                  }`}
                >
                  <span className="flex items-center gap-2"><TableIcon size={14} className="text-blue-500" /> Historical Records</span>
                  <ArrowUpRight size={14} className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'} />
                </button>
              )}
              {hasModulePerm(user, 'report', 'read') && (
                <button 
                  onClick={() => onNavigate('report')}
                  className={`w-full p-2 rounded-sm font-semibold text-xs flex items-center justify-between transition-colors border ${
                    isDarkMode ? 'bg-[#111827] border-[#1f293d] text-[#e2e8f0] hover:bg-[#1a2333]' : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-gray-100'
                  }`}
                >
                  <span className="flex items-center gap-2"><PieChart size={14} className="text-amber-500" /> Analytics Report</span>
                  <ArrowUpRight size={14} className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'} />
                </button>
              )}
              {hasModulePerm(user, 'access', 'read') && (
                <button 
                  onClick={() => onNavigate('users')}
                  className={`w-full p-2 rounded-sm font-semibold text-xs flex items-center justify-between transition-colors border ${
                    isDarkMode ? 'bg-[#111827] border-[#1f293d] text-[#e2e8f0] hover:bg-[#1a2333]' : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-gray-100'
                  }`}
                >
                  <span className="flex items-center gap-2"><Users size={14} className="text-purple-500" /> User Access Control</span>
                  <ArrowUpRight size={14} className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'} />
                </button>
              )}
              {hasModulePerm(user, 'database', 'read') && (
                <button 
                  onClick={() => onNavigate('database')}
                  className={`w-full p-2 rounded-sm font-semibold text-xs flex items-center justify-between transition-colors border ${
                    isDarkMode ? 'bg-[#111827] border-[#1f293d] text-[#e2e8f0] hover:bg-[#1a2333]' : 'bg-[#fafbfc] border-[#e1e8ed] text-[#2c3e50] hover:bg-gray-100'
                  }`}
                >
                  <span className="flex items-center gap-2"><Database size={14} className="text-[#107c10]" /> Database Settings</span>
                  <ArrowUpRight size={14} className={isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'} />
                </button>
              )}
            </div>
          </div>

          <div className={`rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} p-2.5 shadow-sm`}>
            <h2 className={`text-sm font-bold mb-1.5 ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>System Info</h2>
            <div className={`text-xs space-y-1.5 ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
              <div className="flex justify-between items-center py-0.5 border-b border-gray-100 dark:border-[#1a2333]">
                <span>Active User:</span>
                <span className={`font-semibold ${isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]'}`}>{user?.fullName}</span>
              </div>
              <div className="flex justify-between items-center py-0.5 border-b border-gray-100 dark:border-[#1a2333]">
                <span>Role Permission:</span>
                <span className={`font-semibold ${isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]'}`}>{user?.role}</span>
              </div>
              <div className="flex justify-between items-center py-0.5">
                <span>Status:</span>
                <span className="font-semibold text-[#107c10] flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#107c10] animate-pulse"></span> Connected
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
