/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  PlusCircle, 
  Table as TableIcon, 
  Users, 
  LogOut, 
  Loader2, 
  AlertCircle,
  Menu,
  PieChart,
  MessageSquare,
  X,
  Database,
  Calculator,
  UserCircle,
  CalendarDays
} from 'lucide-react';
import { Sun, Moon } from 'lucide-react';
import { api } from './lib/api';
import { User, MillEntry, CommentOption, DailyMillMonth } from './types';

import NewEntryForm from './components/views/NewEntryForm';
import MillListTable from './components/views/MillListTable';
import UserAccessPanel from './components/views/UserAccessPanel';
import ReportPanel from './components/views/ReportPanel';
import CommentsPanel from './components/views/CommentsPanel';
import Dashboard from './components/views/Dashboard';
import MatrixMillPanel from './components/views/MatrixMillPanel';
import DatabasePanel from './components/views/DatabasePanel';
import DailyMillListPanel from './components/views/DailyMillListPanel';

import { hasModulePerm } from './lib/permissions';
import {
  DatabaseSettings,
  getDbSettings,
  saveDbSettings,
  getCachedActiveSheets,
  saveCachedActiveSheets,
  clearCachedActiveSheets,
  getCachedDailyMillList,
  saveCachedDailyMillList,
  clearCachedDailyMillList,
} from './lib/dbSettings';

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('sheetSync_user');
    try {
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [loginId, setLoginId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'form' | 'table' | 'matrix' | 'dailyMill' | 'users' | 'report' | 'comments' | 'database'>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return localStorage.getItem('sheetSync_darkMode') === 'true';
  });
  const [dbSettings, setDbSettings] = useState<DatabaseSettings>(() => getDbSettings());
  
  const [millList, setMillList] = useState<MillEntry[]>([]);
  const [dailyMillList, setDailyMillList] = useState<DailyMillMonth[]>(() => getCachedDailyMillList() ?? []);
  const [comments, setComments] = useState<CommentOption[]>([]);
  const [usersList, setUsersList] = useState<User[]>([]);
  const [examinersCache, setExaminersCache] = useState<any[]>(() => {
    const saved = localStorage.getItem('sheetSync_examinersCache');
    try {
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [isCacheLoading, setIsCacheLoading] = useState(false);
  const [syncTimer, setSyncTimer] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');

  // Initial data load if user is already logged in
  useEffect(() => {
    if (user) {
      loadConfig();
      loadMillList();
      
      // Fast Background Load: only sync if enabled and cache is expired or empty
      if (dbSettings.autoSyncOnStartup) {
        const lastSync = localStorage.getItem('sheetSync_lastCacheSync');
        const ttlMs = dbSettings.cacheTtlMinutes > 0 ? dbSettings.cacheTtlMinutes * 60 * 1000 : Infinity;
        if (!lastSync || (Date.now() - Number(lastSync)) > ttlMs || examinersCache.length === 0) {
          loadExaminersCache();
        }
      }
      if (getCachedActiveSheets() === null) {
        loadActiveSheetsCache();
      }
      if (getCachedDailyMillList() === null) {
        loadDailyMillCache();
      }
    }
  }, []);

  // Sync Timer Logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isCacheLoading) {
      setSyncTimer(0);
      interval = setInterval(() => {
        setSyncTimer(prev => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isCacheLoading]);

  // Apply dark mode class to root and save to localStorage
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('sheetSync_darkMode', isDarkMode.toString());
  }, [isDarkMode]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(loginId);
      if (res.success && res.data) {
        setUser(res.data);
        localStorage.setItem('sheetSync_user', JSON.stringify(res.data));
        loadConfig();
        loadMillList();
        if (getCachedActiveSheets() === null) {
          loadActiveSheetsCache();
        }
        if (getCachedDailyMillList() === null) {
          loadDailyMillCache();
        }
        if (dbSettings.autoSyncOnStartup || examinersCache.length === 0) {
          loadExaminersCache();
        }
      } else {
        setError(res.error || 'Login failed');
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('sheetSync_user');
    // We keep darkMode preference
  };

  const loadConfig = async () => {
    // Load from cache first for fast rendering
    const cachedComments = localStorage.getItem('sheetSync_comments');
    if (cachedComments) {
      try {
        setComments(JSON.parse(cachedComments));
      } catch (e) {
        // invalid JSON
      }
    }

    const res = await api.getConfig();
    if (res.success && res.data) {
      // Filter out empty rows from the spreadsheet
      const validComments = res.data.comments.filter(c => c && c.comment && c.comment.toString().trim() !== '');
      setComments(validComments);
      setUsersList(res.data.users);
      // Save valid comments to Cache
      localStorage.setItem('sheetSync_comments', JSON.stringify(validComments));
      if (res.data.sheetUrl && !dbSettings.googleSheetUrl) {
        const nextSettings = { ...dbSettings, googleSheetUrl: res.data.sheetUrl };
        setDbSettings(nextSettings);
        saveDbSettings(nextSettings);
      }
    }
  };

  const loadMillList = async () => {
    const res = await api.getMillList();
    if (res.success && res.data) {
      setMillList(res.data);
    }
  };

  const loadExaminersCache = async (): Promise<{ success: boolean; count?: number; error?: string }> => {
    setIsCacheLoading(true);
    try {
      const res = await api.getAllExaminers();
      if (res.success && Array.isArray(res.data)) {
        // Map 2D array to objects in frontend - much faster than GAS objects
        const mappedData = res.data.map((row: any[]) => ({
          examinerName: row[1] || '',
          tPin: row[3] || '',
          institute: row[4] || '',
          department: row[5] || '',
          phone: row[9] || ''
        }));
        
        setExaminersCache(mappedData);
        localStorage.setItem('sheetSync_lastCacheSync', Date.now().toString());
        
        // Handle localStorage quota gracefully
        try {
          localStorage.setItem('sheetSync_examinersCache', JSON.stringify(mappedData));
        } catch (storageError) {
          console.warn('Storage quota exceeded. Cache will be in-memory only for this session.');
          localStorage.removeItem('sheetSync_examinersCache');
        }
        return { success: true, count: mappedData.length };
      }
      return { success: false, error: res.error || 'Failed to sync active sheet data.' };
    } catch (e) {
      console.error('Failed to load cache:', e);
      return { success: false, error: (e as Error)?.message || 'Network error while syncing active sheet.' };
    } finally {
      setIsCacheLoading(false);
    }
  };

  const loadActiveSheetsCache = async () => {
    try {
      const res = await api.getSettingsSheet();
      if (res.success && Array.isArray(res.data)) {
        saveCachedActiveSheets(res.data);
      }
    } catch {
      // ignore background preload errors
    }
  };

  const loadDailyMillCache = async () => {
    try {
      const res = await api.getDailyMillList();
      if (res.success && Array.isArray(res.data)) {
        setDailyMillList(res.data);
        saveCachedDailyMillList(res.data);
      }
    } catch {
      // ignore background preload errors
    }
  };

  const handleUpdateDbSettings = (next: DatabaseSettings) => {
    setDbSettings(next);
    saveDbSettings(next);
  };

  const handleRefreshAll = async () => {
    const [, , examinerRes] = await Promise.all([
      loadConfig(),
      loadMillList(),
      loadExaminersCache(),
      loadActiveSheetsCache(),
      loadDailyMillCache(),
    ]);
    if (examinerRes && !examinerRes.success) {
      throw new Error(examinerRes.error || 'Failed to sync Examiner Cache from Active Sheet.');
    }
  };

  const handleClearCache = () => {
    localStorage.removeItem('sheetSync_examinersCache');
    localStorage.removeItem('sheetSync_comments');
    localStorage.removeItem('sheetSync_lastCacheSync');
    clearCachedActiveSheets();
    clearCachedDailyMillList();
    setExaminersCache([]);
    setDailyMillList([]);
  };

  if (!user) {
    return (
      <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0e17]' : 'bg-[#f4f7f6]'} ${isDarkMode ? 'text-[#f8fafc]' : 'text-[#2c3e50]'} font-sans flex items-center justify-center p-2 transition-colors duration-300`}>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className={`w-full max-w-md ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} border rounded-sm p-4 shadow-sm`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className={`flex items-center gap-2.5 ${isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'} font-bold text-lg md:text-xl`}>
              <img 
                src="https://media.licdn.com/dms/image/v2/D4E03AQGmsDKBaZo11w/profile-displayphoto-scale_200_200/B4EZenFWidGwAY-/0/1750854889953?e=2147483647&v=beta&t=7-JOvdyIKHjXOUCvcy5JUZYlWdGqcRtvceYthLn0TU8" 
                alt="Logo" 
                className="w-9 h-9 rounded-full border border-current shadow-sm object-cover"
                referrerPolicy="no-referrer"
              />
              <span className="leading-tight">Teachers Lunch Problem</span>
            </div>
            <button 
              className={`p-1.5 ${isDarkMode ? 'bg-[#1a2333]' : 'bg-[#f4f7f6]'} rounded-sm text-[#7f8c8d] hover:bg-[#e1e8ed] transition-colors`}
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1 items-center">
              <label className={`text-xs font-semibold text-center ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>
                User Access Employee Pin
              </label>
              <input 
                type="text" 
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="Enter your Employee Pin"
                className={`w-full p-2 outline-none text-center transition-colors border rounded-sm text-sm ${isDarkMode ? 'bg-[#111827] border-[#334155] text-white focus:border-[#4ade80]' : 'bg-white border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'}`}
                required
              />
            </div>

            {error && (
              <div className={`flex items-center gap-2 text-xs p-2 rounded-sm border ${isDarkMode ? 'bg-red-900/20 border-red-900/50 text-red-400' : 'bg-red-50 border-red-100 text-red-600'}`}>
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            <button 
              type="submit" 
              disabled={loading}
              className={`w-full mt-1 py-2 rounded-sm font-semibold transition-colors flex items-center justify-center gap-2 ${isDarkMode ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]' : 'bg-[#107c10] text-white hover:bg-[#0c610c]'}`}
            >
              {loading ? <Loader2 className="animate-spin" /> : 'Log In'}
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0a0e17]' : 'bg-[#f4f7f6]'} ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'} font-sans flex relative`}>
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden" 
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`w-[228px] ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} border-r p-2.5 flex flex-col fixed h-full z-30 transition-transform duration-300 md:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="text-xl font-bold text-[#107c10] mb-4 flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <img 
              src="https://media.licdn.com/dms/image/v2/D4E03AQGmsDKBaZo11w/profile-displayphoto-scale_200_200/B4EZenFWidGwAY-/0/1750854889953?e=2147483647&v=beta&t=7-JOvdyIKHjXOUCvcy5JUZYlWdGqcRtvceYthLn0TU8" 
              alt="Logo" 
              className="w-7 h-7 rounded-full border border-current object-cover shadow-sm"
              referrerPolicy="no-referrer"
            />
            <span className="text-[13px] leading-tight">Teachers Lunch Problem</span>
          </div>
          <button 
            className={`p-1.5 rounded-sm border transition-colors ${
              isDarkMode
                ? 'bg-amber-500/20 border-amber-500/35 text-amber-400 hover:bg-amber-500/30'
                : 'bg-indigo-100 border-indigo-200 text-indigo-600 hover:bg-indigo-200'
            }`}
            onClick={() => setIsDarkMode(!isDarkMode)}
            title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button className="md:hidden text-[#7f8c8d]" onClick={() => setIsMobileMenuOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1">
          <ul className="list-none flex flex-col gap-0.5">
            {hasModulePerm(user, 'dashboard', 'read') && (
              <li 
                onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'dashboard' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600'}`}>
                  <LayoutDashboard size={14} />
                </span>
                Dashboard
              </li>
            )}
            {hasModulePerm(user, 'entry', 'read') && (
              <li 
                onClick={() => { setActiveTab('form'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'form' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-100 text-sky-600'}`}>
                  <PlusCircle size={14} />
                </span>
                New Entry
              </li>
            )}
            {hasModulePerm(user, 'records', 'read') && (
              <li 
                onClick={() => { setActiveTab('table'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'table' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                  <TableIcon size={14} />
                </span>
                Mill Records
              </li>
            )}
            {hasModulePerm(user, 'matrix', 'read') && (
              <li 
                onClick={() => { setActiveTab('matrix'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'matrix' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-600'}`}>
                  <Calculator size={14} />
                </span>
                Matrix Mill
              </li>
            )}
            {hasModulePerm(user, 'dailyMill', 'read') && (
              <li 
                onClick={() => { setActiveTab('dailyMill'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'dailyMill' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-100 text-cyan-600'}`}>
                  <CalendarDays size={14} />
                </span>
                Daily Mill List
              </li>
            )}
            {hasModulePerm(user, 'report', 'read') && (
              <li 
                onClick={() => { setActiveTab('report'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'report' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-violet-500/20 text-violet-400' : 'bg-violet-100 text-violet-600'}`}>
                  <PieChart size={14} />
                </span>
                Report
              </li>
            )}
            {hasModulePerm(user, 'comments', 'read') && (
              <li 
                onClick={() => { setActiveTab('comments'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'comments' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-600'}`}>
                  <MessageSquare size={14} />
                </span>
                Comments
              </li>
            )}
            {hasModulePerm(user, 'access', 'read') && (
              <li 
                onClick={() => { setActiveTab('users'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'users' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-100 text-rose-600'}`}>
                  <Users size={14} />
                </span>
                User Access
              </li>
            )}
            {hasModulePerm(user, 'database', 'read') && (
              <li 
                onClick={() => { setActiveTab('database'); setIsMobileMenuOpen(false); }}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-sm cursor-pointer text-xs font-medium transition-colors ${activeTab === 'database' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#f4f7f6]')}`}
              >
                <span className={`p-1 rounded-sm flex items-center justify-center ${isDarkMode ? 'bg-teal-500/20 text-teal-400' : 'bg-teal-100 text-teal-600'}`}>
                  <Database size={14} />
                </span>
                Database
              </li>
            )}
          </ul>
        </nav>

        <div className="mt-auto flex flex-col gap-1.5 pt-2 border-t border-gray-100 dark:border-[#1a2333]">
          <div className="flex items-center gap-2 px-1.5 py-0.5">
            <div className={`w-7 h-7 rounded-sm flex items-center justify-center shrink-0 border ${
              isDarkMode
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                : 'bg-[#ebf5eb] border-[#c3e6cb] text-[#107c10]'
            }`}>
              <UserCircle size={17} />
            </div>
            <div className="text-[12px] font-semibold text-inherit min-w-0">
              <span className="block truncate leading-tight">{user.fullName}</span>
              <span className={`block font-normal ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'} text-[11px] leading-tight`}>{user.role}</span>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-sm border font-semibold text-xs transition-colors ${
              isDarkMode
                ? 'bg-red-500/15 border-red-500/35 text-red-400 hover:bg-red-500/25'
                : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'
            }`}
          >
            <span className={`p-1 rounded-sm flex items-center justify-center ${
              isDarkMode ? 'bg-red-500/25 text-red-300' : 'bg-red-500 text-white'
            }`}>
              <LogOut size={13} />
            </span>
            Log out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow md:ml-[228px] px-1.5 py-1.5 pb-[64px] md:p-2 md:pb-2 flex flex-col gap-2 overflow-auto h-screen w-full">
        {/* Header for Desktop and Mobile */}
        <header className={`md:hidden sticky top-0 z-20 flex justify-between items-center px-2.5 py-2 rounded-sm ${isMobileMenuOpen ? 'hidden' : 'flex'} ${isDarkMode ? 'bg-[#0d121c] border border-[#1a2333]' : 'bg-white border border-[#e1e8ed]'}`}>
          <div className="flex items-center gap-2 font-bold text-[#107c10]">
            <div className="relative">
              <img 
                src="https://media.licdn.com/dms/image/v2/D4E03AQGmsDKBaZo11w/profile-displayphoto-scale_200_200/B4EZenFWidGwAY-/0/1750854889953?e=2147483647&v=beta&t=7-JOvdyIKHjXOUCvcy5JUZYlWdGqcRtvceYthLn0TU8" 
                alt="Logo" 
                className="w-6 h-6 rounded-full border border-current object-cover shadow-sm"
                referrerPolicy="no-referrer"
              />
              {isCacheLoading && (
                <div className="absolute -top-1 -right-1">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
                  </span>
                </div>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-[13px] leading-tight">Teachers Lunch Problem</span>
              {isCacheLoading && (
                <span className={`text-[9px] font-medium ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'} flex items-center gap-1`}>
                  <Database size={8} className="animate-pulse" />
                  Syncing {syncTimer}s
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button 
              className={`p-1.5 rounded-sm border transition-colors ${
                isDarkMode
                  ? 'bg-amber-500/20 border-amber-500/35 text-amber-400 hover:bg-amber-500/30'
                  : 'bg-indigo-100 border-indigo-200 text-indigo-600 hover:bg-indigo-200'
              }`}
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            <button 
              onClick={handleLogout}
              className={`p-1.5 rounded-sm border transition-colors ${
                isDarkMode
                  ? 'bg-red-500/20 border-red-500/35 text-red-400 hover:bg-red-500/30'
                  : 'bg-red-100 border-red-200 text-red-600 hover:bg-red-200'
              }`}
              title="Log out"
            >
              <LogOut size={16} />
            </button>
            <button
              className={`p-1 rounded-sm transition-colors ${isDarkMode ? 'text-[#e2e8f0] hover:bg-[#1a2333]' : 'text-[#2c3e50] hover:bg-[#f4f7f6]'}`}
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
          </div>
        </header>

        <header className="hidden md:flex justify-between items-center bg-transparent shrink-0 px-0.5">
          <div className="flex items-center gap-2">
            <span
              className={`p-1.5 rounded-sm flex items-center justify-center shrink-0 ${
                activeTab === 'dashboard'
                  ? isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600'
                  : activeTab === 'form'
                    ? isDarkMode ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-100 text-sky-600'
                    : activeTab === 'table'
                      ? isDarkMode ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'
                      : activeTab === 'matrix'
                        ? isDarkMode ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-600'
                        : activeTab === 'report'
                          ? isDarkMode ? 'bg-violet-500/20 text-violet-400' : 'bg-violet-100 text-violet-600'
                          : activeTab === 'comments'
                            ? isDarkMode ? 'bg-orange-500/20 text-orange-400' : 'bg-orange-100 text-orange-600'
                            : activeTab === 'dailyMill'
                              ? isDarkMode ? 'bg-cyan-500/20 text-cyan-400' : 'bg-cyan-100 text-cyan-600'
                              : activeTab === 'database'
                                ? isDarkMode ? 'bg-teal-500/20 text-teal-400' : 'bg-teal-100 text-teal-600'
                                : isDarkMode ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-100 text-rose-600'
              }`}
            >
              {activeTab === 'dashboard' && <LayoutDashboard size={18} />}
              {activeTab === 'form' && <PlusCircle size={18} />}
              {activeTab === 'table' && <TableIcon size={18} />}
              {activeTab === 'matrix' && <Calculator size={18} />}
              {activeTab === 'dailyMill' && <CalendarDays size={18} />}
              {activeTab === 'report' && <PieChart size={18} />}
              {activeTab === 'comments' && <MessageSquare size={18} />}
              {activeTab === 'database' && <Database size={18} />}
              {activeTab === 'users' && <Users size={18} />}
            </span>
            <div className="flex flex-col">
              <h1 className={`text-[18px] md:text-[20px] font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'} whitespace-nowrap leading-tight`}>
                {activeTab === 'dashboard'
                  ? 'Dashboard Overview'
                  : activeTab === 'form'
                    ? 'Entry Overview'
                    : activeTab === 'table'
                      ? 'Historical Records'
                      : activeTab === 'matrix'
                        ? 'Matrix Mill Summary'
                        : activeTab === 'dailyMill'
                          ? 'Daily Mill List'
                          : activeTab === 'report'
                            ? 'Analytics Report'
                            : activeTab === 'comments'
                              ? 'Comments Rules'
                              : activeTab === 'database'
                                ? 'Database Settings'
                                : 'Access Management'}
              </h1>
              {activeTab === 'report' && (
                <p className={`text-[11px] ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                  Comprehensive breakdown sourced from {millList.length.toLocaleString()} historical records
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 w-full justify-end">
            {activeTab === 'table' && (
              <input 
                type="text" 
                placeholder="Search..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`hidden lg:block w-full max-w-[280px] px-3 py-1.5 border rounded-sm text-xs outline-none focus:border-[#107c10] ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333] text-[#e2e8f0]' : 'bg-white border-[#e1e8ed]'} transition-colors`}
              />
            )}
            <button
              type="button"
              onClick={() => hasModulePerm(user, 'database', 'read') && setActiveTab('database')}
              className={`hidden md:flex text-[12px] ${isDarkMode ? 'text-[#a0aec0] bg-[#0d121c] border-[#1a2333]' : 'text-[#7f8c8d] bg-white border-[#e1e8ed]'} px-3 py-1.5 rounded-sm border items-center gap-2 shadow-sm whitespace-nowrap ${hasModulePerm(user, 'database', 'read') ? 'cursor-pointer hover:border-[#107c10]' : 'cursor-default'} transition-colors`}
            >
              <span className={`w-2 h-2 rounded-full ${isCacheLoading ? 'bg-orange-400 animate-pulse' : 'bg-[#107c10]'}`}></span>
              {isCacheLoading ? `Syncing DB... (${syncTimer}s)` : examinersCache.length > 0 ? `Database: ${examinersCache.length} Records` : 'Active Connection'}
            </button>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <Dashboard 
              millList={millList}
              user={user}
              examinersCache={examinersCache}
              comments={comments}
              onNavigate={(tab) => setActiveTab(tab)}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'form' && (
            <NewEntryForm 
              comments={comments} 
              user={user}
              examinersCache={examinersCache}
              onSuccess={() => {
                loadMillList();
              }} 
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'table' && (
            <MillListTable 
              millList={millList} 
              searchTerm={searchTerm} 
              setSearchTerm={setSearchTerm} 
              user={user}
              onRefresh={loadMillList}
              isDarkMode={isDarkMode}
              examinersCache={examinersCache}
              defaultTab={dbSettings.defaultRecordsTab}
              showAuditColumns={dbSettings.showAuditColumns}
            />
          )}

          {activeTab === 'matrix' && (
            <MatrixMillPanel 
              millList={millList}
              user={user}
              isDarkMode={isDarkMode}
            />
          )}

          {activeTab === 'dailyMill' && (
            <DailyMillListPanel
              user={user}
              isDarkMode={isDarkMode}
              showAuditColumns={dbSettings.showAuditColumns}
              onMonthsChange={setDailyMillList}
            />
          )}

          {activeTab === 'users' && (
            <UserAccessPanel usersList={usersList} user={user} onUpdate={loadConfig} isDarkMode={isDarkMode} showAuditColumns={dbSettings.showAuditColumns} />
          )}

          {activeTab === 'report' && (
            <ReportPanel millList={millList} dailyMillList={dailyMillList} isDarkMode={isDarkMode} />
          )}

          {activeTab === 'comments' && (
            <CommentsPanel comments={comments} onUpdate={loadConfig} user={user} isDarkMode={isDarkMode} showAuditColumns={dbSettings.showAuditColumns} />
          )}

          {activeTab === 'database' && (
            <DatabasePanel
              user={user}
              millList={millList}
              examinersCache={examinersCache}
              comments={comments}
              usersList={usersList}
              isCacheLoading={isCacheLoading}
              syncTimer={syncTimer}
              dbSettings={dbSettings}
              onUpdateDbSettings={handleUpdateDbSettings}
              onSyncExaminers={loadExaminersCache}
              onRefreshAll={handleRefreshAll}
              onClearCache={handleClearCache}
              isDarkMode={isDarkMode}
            />
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav 
        className={`md:hidden fixed bottom-0 left-0 w-full ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} border-t z-40`} 
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="flex items-center justify-around p-1 gap-1">
          <li 
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center p-1 rounded-sm cursor-pointer transition-colors flex-1 ${activeTab === 'dashboard' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]')}`}
          >
            <span className={`p-1 rounded-sm mb-0.5 flex items-center justify-center ${isDarkMode ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600'}`}>
              <LayoutDashboard size={15} />
            </span>
            <span className="text-[10px] text-center leading-none">Home</span>
          </li>
          {hasModulePerm(user, 'entry', 'read') && (
            <li 
              onClick={() => setActiveTab('form')}
              className={`flex flex-col items-center justify-center p-1 rounded-sm cursor-pointer transition-colors flex-1 ${activeTab === 'form' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]')}`}
            >
              <span className={`p-1 rounded-sm mb-0.5 flex items-center justify-center ${isDarkMode ? 'bg-sky-500/20 text-sky-400' : 'bg-sky-100 text-sky-600'}`}>
                <PlusCircle size={15} />
              </span>
              <span className="text-[10px] text-center leading-none">Entry</span>
            </li>
          )}
          {hasModulePerm(user, 'records', 'read') && (
            <li 
              onClick={() => setActiveTab('table')}
              className={`flex flex-col items-center justify-center p-1 rounded-sm cursor-pointer transition-colors flex-1 ${activeTab === 'table' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]')}`}
            >
              <span className={`p-1 rounded-sm mb-0.5 flex items-center justify-center ${isDarkMode ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-100 text-indigo-600'}`}>
                <TableIcon size={15} />
              </span>
              <span className="text-[10px] text-center leading-none">Records</span>
            </li>
          )}
          {hasModulePerm(user, 'report', 'read') && (
            <li 
              onClick={() => setActiveTab('report')}
              className={`flex flex-col items-center justify-center p-1 rounded-sm cursor-pointer transition-colors flex-1 ${activeTab === 'report' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]')}`}
            >
              <span className={`p-1 rounded-sm mb-0.5 flex items-center justify-center ${isDarkMode ? 'bg-violet-500/20 text-violet-400' : 'bg-violet-100 text-violet-600'}`}>
                <PieChart size={15} />
              </span>
              <span className="text-[10px] text-center leading-none">Report</span>
            </li>
          )}
          {hasModulePerm(user, 'access', 'read') && (
            <li 
              onClick={() => setActiveTab('users')}
              className={`flex flex-col items-center justify-center p-1 rounded-sm cursor-pointer transition-colors flex-1 ${activeTab === 'users' ? (isDarkMode ? 'bg-[#1a2333] text-[#4ade80] font-semibold' : 'bg-[#ebf5eb] text-[#107c10] font-semibold') : (isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]')}`}
            >
              <span className={`p-1 rounded-sm mb-0.5 flex items-center justify-center ${isDarkMode ? 'bg-rose-500/20 text-rose-400' : 'bg-rose-100 text-rose-600'}`}>
                <Users size={15} />
              </span>
              <span className="text-[10px] text-center leading-none">Access</span>
            </li>
          )}
        </ul>
      </nav>
    </div>
  );
}
