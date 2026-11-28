import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Edit2, Trash2, X, AlertTriangle, Loader2, Search, UploadCloud, RefreshCw, Calendar } from 'lucide-react';
import { MillEntry, User } from '../../types';
import { api } from '../../lib/api';
import { hasModulePerm } from '../../lib/permissions';

interface MillListTableProps {
  millList: MillEntry[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  user?: User | null;
  onRefresh?: () => void;
  isDarkMode?: boolean;
  examinersCache?: any[];
  defaultTab?: 'all' | 'own';
  showAuditColumns?: boolean;
}

type TabType = 'all' | 'own';

export default function MillListTable({ 
  millList, 
  searchTerm, 
  setSearchTerm, 
  user, 
  onRefresh, 
  isDarkMode,
  examinersCache = [],
  defaultTab = 'own',
  showAuditColumns = true,
}: MillListTableProps) {
  const [activeTableTab, setActiveTableTab] = useState<TabType>(defaultTab);
  const [filterInstitute, setFilterInstitute] = useState('');
  const [filterDepartment, setFilterDepartment] = useState('');
  const [filterComment, setFilterComment] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  
  const [deletingEntry, setDeletingEntry] = useState<MillEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [editingEntry, setEditingEntry] = useState<MillEntry | null>(null);
  const [editFormData, setEditFormData] = useState<MillEntry | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [searchPopupEntry, setSearchPopupEntry] = useState<MillEntry | null>(null);
  const [isSearchingExaminer, setIsSearchingExaminer] = useState(false);
  const [searchResults, setSearchResults] = useState<{ examinerName: string; institute: string; department: string; phone: string; tPin: string } | null>(null);
  const [isUpdatingFromExaminer, setIsUpdatingFromExaminer] = useState(false);

  const [isBatchSyncing, setIsBatchSyncing] = useState(false);
  const [batchSyncProgress, setBatchSyncProgress] = useState({ current: 0, total: 0 });

  const uniqueInstitutes = useMemo(() => Array.from(new Set(millList.map(item => item.institute || '').filter(Boolean))).sort(), [millList]);
  const uniqueDepartments = useMemo(() => Array.from(new Set(millList.map(item => item.department || '').filter(Boolean))).sort(), [millList]);
  const uniqueComments = useMemo(() => Array.from(new Set(millList.map(item => item.comment || '').filter(Boolean))).sort(), [millList]);

  // Determine permissions
  const canEdit = hasModulePerm(user, 'records', 'edit');
  const canDelete = hasModulePerm(user, 'records', 'delete');
  const isAdmin = user?.role === 'Admin';
  const showSearch = isAdmin || (canEdit && activeTableTab === 'own');

  const filteredMillList = useMemo(() => {
    return millList.filter(entry => {
      // First apply Tab filter
      if (activeTableTab === 'own' && user) {
        const creatorId = (entry.creatorUserId || '').toString().trim().toLowerCase();
        const currentUserId = (user.userId || '').toString().trim().toLowerCase();
        
        if (creatorId !== currentUserId) {
          return false;
        }
      }

      const matchesSearch = 
        (entry.date || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.tPin || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.nickName || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.institute || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.department || '').toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
        (entry.comment || '').toString().toLowerCase().includes(searchTerm.toLowerCase());
        
      const matchesInstitute = filterInstitute === '' || (entry.institute || '') === filterInstitute;
      const matchesDepartment = filterDepartment === '' || (entry.department || '') === filterDepartment;
      const matchesComment = filterComment === '' || (entry.comment || '') === filterComment;

      const entryDate = entry.date ? new Date(entry.date).toISOString().split('T')[0] : '';
      const matchesDateFrom = !filterDateFrom || (entryDate && entryDate >= filterDateFrom);
      const matchesDateTo = !filterDateTo || (entryDate && entryDate <= filterDateTo);
      
      return matchesSearch && matchesInstitute && matchesDepartment && matchesComment && matchesDateFrom && matchesDateTo;
    }).sort((a, b) => (Number(b.sl) || 0) - (Number(a.sl) || 0));
  }, [millList, searchTerm, filterInstitute, filterDepartment, filterComment, filterDateFrom, filterDateTo, activeTableTab, user]);

  const formatDateString = (dateStr?: string) => {
    if (!dateStr) return '';
    const dateObj = new Date(dateStr);
    return isNaN(dateObj.getTime()) ? dateStr : dateObj.toDateString();
  };

  const formatPhone = (phone?: string | number) => {
    if (!phone) return '';
    let p = phone.toString().trim();
    if (p.startsWith("'")) p = p.substring(1);
    if (p.length >= 10 && !p.startsWith('0')) return '0' + p;
    return p;
  };

  const executeDelete = async () => {
    if (!deletingEntry) return;
    setIsDeleting(true);
    try {
      const res = await api.deleteMillEntry(deletingEntry.sl);
      if (res.success) {
        if (onRefresh) onRefresh();
        setDeletingEntry(null);
      } else {
        alert('Failed to delete: ' + res.error);
      }
    } catch (err) {
      alert('Network error occurred.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditClick = (entry: MillEntry) => {
    let formattedDate = entry.date;
    if (formattedDate) {
      const d = new Date(formattedDate);
      if (!isNaN(d.getTime())) {
        formattedDate = d.toISOString().split('T')[0];
      }
    }
    setEditingEntry(entry);
    setEditFormData({ ...entry, date: formattedDate });
  };

  const executeEdit = async () => {
    if (!editFormData) return;
    setIsSaving(true);
    try {
      const updateData = {
        ...editFormData,
        updatorDate: new Date().toISOString(),
        updatorName: user?.fullName || 'System',
        updatorUserId: user?.userId || 'system'
      };
      const res = await api.updateMillEntry(updateData);
      if (res.success) {
        if (onRefresh) onRefresh();
        setEditingEntry(null);
      } else {
        alert('Failed to update: ' + res.error);
      }
    } catch (err) {
      alert('Network error occurred.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSearchExaminer = async (entry: MillEntry) => {
    setSearchPopupEntry(entry);
    setIsSearchingExaminer(true);
    setSearchResults(null);
    
    const cached = examinersCache.find(ex => 
      (ex.tPin || '').toString().trim().toLowerCase() === (entry.tPin || '').toString().trim().toLowerCase()
    );

    if (cached) {
      setSearchResults({
        examinerName: cached.examinerName || '',
        institute: cached.institute || '',
        department: cached.department || '',
        phone: cached.phone || '',
        tPin: cached.tPin || ''
      });
      setIsSearchingExaminer(false);
      return;
    }

    try {
      const res = await api.searchExaminer(entry.tPin);
      if (res.success && res.data) {
        setSearchResults({
          ...res.data,
          tPin: entry.tPin
        });
      }
    } catch (err) {
      console.error('Search error', err);
    } finally {
      setIsSearchingExaminer(false);
    }
  };

  const handleUpdateFromExaminer = async () => {
    if (!searchPopupEntry || !searchResults) return;
    setIsUpdatingFromExaminer(true);
    try {
      const updateData: MillEntry = {
        ...searchPopupEntry,
        institute: searchResults.institute,
        department: searchResults.department,
        phone: searchResults.phone,
        updatorDate: new Date().toISOString(),
        updatorName: user?.fullName || 'System',
        updatorUserId: user?.userId || 'system'
      };
      const res = await api.updateMillEntry(updateData);
      if (res.success) {
        if (onRefresh) onRefresh();
        setSearchPopupEntry(null);
      } else {
        alert('Update failed: ' + res.error);
      }
    } catch (err) {
      alert('Network error');
    } finally {
      setIsUpdatingFromExaminer(false);
    }
  };

  // Batch Sync Attributes across all records
  const handleBatchSyncAll = async () => {
    let cacheToUse = examinersCache;
    if (!cacheToUse || cacheToUse.length === 0) {
      try {
        const res = await api.getAllExaminers();
        if (res.success && Array.isArray(res.data)) {
          cacheToUse = res.data.map((row: any[]) => ({
            examinerName: row[1] || '',
            tPin: row[3] || '',
            institute: row[4] || '',
            department: row[5] || '',
            phone: row[9] || ''
          }));
        }
      } catch (e) {
        console.error('Failed to fetch cache on batch sync', e);
      }
    }

    if (!cacheToUse || cacheToUse.length === 0) {
      alert('Examiner database is empty or could not be loaded.');
      return;
    }

    if (!window.confirm('Are you sure you want to batch sync Institute, Department, and Phone for all records matching the Examiner Database?')) {
      return;
    }

    setIsBatchSyncing(true);
    setBatchSyncProgress({ current: 0, total: millList.length });
    let updatedCount = 0;

    try {
      for (let i = 0; i < millList.length; i++) {
        const entry = millList[i];
        setBatchSyncProgress({ current: i + 1, total: millList.length });

        const entryTPin = (entry.tPin || '').toString().replace(/^['"]/, '').trim().toLowerCase();

        const cached = cacheToUse.find(ex => {
          const exTPin = (ex.tPin || '').toString().replace(/^['"]/, '').trim().toLowerCase();
          return exTPin === entryTPin;
        });

        if (cached) {
          const cleanInst = (cached.institute || '').toString().trim();
          const cleanDept = (cached.department || '').toString().trim();
          const cleanPhone = (cached.phone || '').toString().replace(/^['"]/, '').trim();

          const currentInst = (entry.institute || '').toString().trim();
          const currentDept = (entry.department || '').toString().trim();
          const currentPhone = (entry.phone || '').toString().replace(/^['"]/, '').trim();

          const needsUpdate = 
            currentInst !== cleanInst ||
            currentDept !== cleanDept ||
            currentPhone !== cleanPhone ||
            !entry.institute || entry.institute.trim() === '' ||
            !entry.department || entry.department.trim() === '' ||
            !entry.phone || entry.phone.toString().trim() === '';

          if (needsUpdate) {
            const updateData: MillEntry = {
              ...entry,
              institute: cleanInst || entry.institute,
              department: cleanDept || entry.department,
              phone: cleanPhone || entry.phone,
              updatorDate: new Date().toISOString(),
              updatorName: user?.fullName || 'System',
              updatorUserId: user?.userId || 'system'
            };
            const res = await api.updateMillEntry(updateData);
            if (res.success) {
              updatedCount++;
            }
          }
        }
      }
      alert(`Batch Sync Complete! Successfully updated attributes for ${updatedCount} records.`);
      if (onRefresh) onRefresh();
    } catch (err) {
      alert('Error during batch sync operation.');
    } finally {
      setIsBatchSyncing(false);
    }
  };

  return (
    <>
      <motion.div
        key="table"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col flex-grow h-0 gap-2"
      >
        {/* Tabs, Date Filters, and Batch Sync Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-1.5 border-b border-gray-200 dark:border-[#1a2333] pb-1.5 px-0.5">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTableTab('all')}
              className={`px-2.5 py-1 text-xs font-semibold transition-all relative ${
                activeTableTab === 'all'
                  ? (isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]')
                  : (isDarkMode ? 'text-[#94a3b8] hover:text-[#e2e8f0]' : 'text-[#7f8c8d] hover:text-[#2c3e50]')
              }`}
            >
              All Records
              {activeTableTab === 'all' && (
                <motion.div 
                  layoutId="activeTableTab" 
                  className={`absolute bottom-0 left-0 right-0 h-0.5 ${isDarkMode ? 'bg-[#4ade80]' : 'bg-[#107c10]'}`} 
                />
              )}
            </button>
            <button
              onClick={() => setActiveTableTab('own')}
              className={`px-2.5 py-1 text-xs font-semibold transition-all relative ${
                activeTableTab === 'own'
                  ? (isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]')
                  : (isDarkMode ? 'text-[#94a3b8] hover:text-[#e2e8f0]' : 'text-[#7f8c8d] hover:text-[#2c3e50]')
              }`}
            >
              Own Records
              {activeTableTab === 'own' && (
                <motion.div 
                  layoutId="activeTableTab" 
                  className={`absolute bottom-0 left-0 right-0 h-0.5 ${isDarkMode ? 'bg-[#4ade80]' : 'bg-[#107c10]'}`} 
                />
              )}
            </button>
          </div>

          {/* Date Range Filter & Batch Sync */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1">
              <span className={`text-[11px] ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>From:</span>
              <input 
                type="date"
                value={filterDateFrom}
                onChange={(e) => setFilterDateFrom(e.target.value)}
                className={`p-1 border rounded-sm text-xs outline-none ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-white' : 'bg-white border-[#e1e8ed] text-[#2c3e50]'}`}
              />
            </div>
            <div className="flex items-center gap-1">
              <span className={`text-[11px] ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>To:</span>
              <input 
                type="date"
                value={filterDateTo}
                onChange={(e) => setFilterDateTo(e.target.value)}
                className={`p-1 border rounded-sm text-xs outline-none ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-white' : 'bg-white border-[#e1e8ed] text-[#2c3e50]'}`}
              />
            </div>
            {(filterDateFrom || filterDateTo) && (
              <button 
                onClick={() => { setFilterDateFrom(''); setFilterDateTo(''); }}
                className="text-[11px] text-red-500 hover:underline px-1"
              >
                Clear Dates
              </button>
            )}

            {showSearch && (
              <button
                onClick={handleBatchSyncAll}
                disabled={isBatchSyncing}
                className={`px-2.5 py-1 rounded-sm text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                  isDarkMode 
                    ? 'bg-[#1a2333] text-[#4ade80] border border-[#334155] hover:bg-[#222b3b]' 
                    : 'bg-[#ebf5eb] text-[#107c10] border border-[#d1e7d1] hover:bg-[#d8edd8]'
                } disabled:opacity-50`}
                title="Sync All Records with Examiner Database in one click"
              >
                {isBatchSyncing ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                {isBatchSyncing ? `Syncing (${batchSyncProgress.current}/${batchSyncProgress.total})...` : 'Sync Attributes (Batch All)'}
              </button>
            )}
          </div>
        </div>

        <div className={`md:hidden p-2 rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} flex-shrink-0`}>
          <input 
            type="text" 
            placeholder="Search records..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`w-full p-1.5 border rounded-sm text-xs outline-none ${isDarkMode ? 'bg-[#1a2333] border-[#334155] text-[#e2e8f0]' : 'border-[#e1e8ed] bg-white'}`}
          />
        </div>
        
        {/* Card View for Mobile, Table for Desktop */}
         <div className={`md:hidden flex flex-col gap-1.5 flex-grow overflow-auto`}>
             {filteredMillList.map((entry, idx) => (
                <div key={idx} className={`p-2 rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} shadow-sm`}>
                  <div className="flex justify-between items-start mb-1">
                    <span className={`font-bold text-xs ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>{entry.nickName || 'No Name'}</span>
                    <span className={`px-1.5 py-0.5 rounded-sm inline-block text-[10px] font-semibold ${isDarkMode ? 'bg-[#003d29] text-[#34d399]' : 'bg-[#e3fcef] text-[#006644]'}`}>{entry.comment}</span>
                  </div>
                  <div className={`grid grid-cols-2 gap-1.5 text-[11px] mb-1.5 ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <p className="truncate">Date: <span className={`font-medium ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>{formatDateString(entry.date)}</span></p>
                      <p className="truncate">T-Pin: <span className={`font-mono font-medium ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>{entry.tPin}</span></p>
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <p className="break-words">Inst/Dept: <span className={`font-medium ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>{entry.institute || '—'} / {entry.department || '—'}</span></p>
                      <p className="truncate">Phone: <span className={`font-mono font-medium ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>{formatPhone(entry.phone)}</span></p>
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-1 pt-1.5 border-t border-gray-100 dark:border-gray-800">
                    {showSearch && (
                      <button 
                        className={`p-1 rounded-sm ${isDarkMode ? 'bg-[#1a2333] text-[#4ade80]' : 'bg-[#ebf5eb] text-[#107c10]'}`} 
                        onClick={() => handleSearchExaminer(entry)}
                        title="Find Examiner"
                      >
                        <Search size={14} />
                      </button>
                    )}
                    {canEdit && (
                        <button className={`p-1 rounded-sm ${isDarkMode ? 'bg-[#1a2333] text-[#3b82f6]' : 'bg-[#ebf5ff] text-[#3498db]'}`} onClick={() => handleEditClick(entry)}><Edit2 size={14} /></button>
                      )}
                      {canDelete && (
                        <button className={`p-1 rounded-sm ${isDarkMode ? 'bg-[#450a0a] text-[#f87171]' : 'bg-[#fdefed] text-[#e74c3c]'}`} onClick={() => setDeletingEntry(entry)}><Trash2 size={14} /></button>
                      )}
                    </div>
                </div>
             ))}
          </div>

        <div className={`hidden md:block rounded-sm border ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} overflow-x-auto flex-grow shadow-sm p-1`}>
          <table className="w-full border-collapse text-xs min-w-max">
            <thead className={`sticky top-0 ${isDarkMode ? 'bg-[#0d121c]' : 'bg-[#fafbfc]'} z-10`}>
              <tr>
                <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Sl</th>
                <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Date</th>
                <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>T-Pin</th>
                <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Nick Name</th>
                {showSearch && (
                  <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap text-center`}>Search</th>
                )}
                
                <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333]' : 'border-[#e1e8ed]'} font-semibold align-middle min-w-[140px]`}>
                  <select 
                    className={`w-full p-1 border border-transparent hover:border-[#e1e8ed] rounded-sm text-xs font-semibold ${isDarkMode ? 'text-[#a0aec0] bg-[#0d121c]' : 'text-[#7f8c8d] bg-transparent'} outline-none focus:border-[#107c10] focus:bg-white cursor-pointer`}
                    value={filterInstitute}
                    onChange={(e) => setFilterInstitute(e.target.value)}
                  >
                    <option value="">Institute (All)</option>
                    {uniqueInstitutes.map(inst => (
                      <option key={inst} value={inst}>{inst}</option>
                    ))}
                  </select>
                </th>
                
                <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333]' : 'border-[#e1e8ed]'} font-semibold align-middle min-w-[140px]`}>
                  <select 
                    className={`w-full p-1 border border-transparent hover:border-[#e1e8ed] rounded-sm text-xs font-semibold ${isDarkMode ? 'text-[#a0aec0] bg-[#0d121c]' : 'text-[#7f8c8d] bg-transparent'} outline-none focus:border-[#107c10] focus:bg-white cursor-pointer`}
                    value={filterDepartment}
                    onChange={(e) => setFilterDepartment(e.target.value)}
                  >
                    <option value="">Department (All)</option>
                    {uniqueDepartments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </th>
                
                <th className={`text-left p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Phone Number</th>
                
                <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333]' : 'border-[#e1e8ed]'} font-semibold align-middle min-w-[140px]`}>
                  <select 
                    className={`w-full p-1 border border-transparent hover:border-[#e1e8ed] rounded-sm text-xs font-semibold ${isDarkMode ? 'text-[#a0aec0] bg-[#0d121c]' : 'text-[#7f8c8d] bg-transparent'} outline-none focus:border-[#107c10] focus:bg-white cursor-pointer`}
                    value={filterComment}
                    onChange={(e) => setFilterComment(e.target.value)}
                  >
                    <option value="">Comment (All)</option>
                    {uniqueComments.map(comment => (
                      <option key={comment} value={comment}>{comment}</option>
                    ))}
                  </select>
                </th>

                {(canEdit || canDelete) && (
                  <th className={`text-center p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Action</th>
                )}
                {user?.role === 'Admin' && showAuditColumns && (
                  <>
                    <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Creator Date</th>
                    <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Creator</th>
                    <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Creator ID</th>
                    <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Updator Date</th>
                    <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Updator Name</th>
                    <th className={`text-left p-1 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-semibold align-middle whitespace-nowrap`}>Updator ID</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {filteredMillList.map((entry, idx) => (
                <tr key={idx} className={`${isDarkMode ? 'hover:bg-[#1a2333]' : 'hover:bg-[#f4f7f6]'} transition-colors group`}>
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-medium`}>
                    {entry.sl}
                  </td>
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} font-medium whitespace-nowrap`}>
                    {formatDateString(entry.date)}
                  </td>
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#e2e8f0]' : 'border-[#e1e8ed]'} font-medium whitespace-nowrap`}>{entry.tPin}</td>
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#e2e8f0]' : 'border-[#e1e8ed]'} whitespace-nowrap`}>{entry.nickName}</td>
                  {showSearch && (
                    <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#e2e8f0]' : 'border-[#e1e8ed]'} text-center`}>
                      <button 
                        onClick={() => handleSearchExaminer(entry)}
                        className={`p-1 rounded-sm ${isDarkMode ? 'text-[#4ade80] hover:bg-[#4ade80]/10' : 'text-[#107c10] hover:bg-[#107c10]/10'} transition-colors`}
                        title="Find Examiner Information"
                      >
                        <Search size={14} />
                      </button>
                    </td>
                  )}
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#e2e8f0]' : 'border-[#e1e8ed]'} whitespace-nowrap`}>{entry.institute}</td>
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#e2e8f0]' : 'border-[#e1e8ed]'} whitespace-nowrap`}>{entry.department}</td>
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#e2e8f0]' : 'border-[#e1e8ed]'} whitespace-nowrap`}>{formatPhone(entry.phone)}</td>
                  <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333]' : 'border-[#e1e8ed]'} whitespace-nowrap`}>
                    <span className={`px-1.5 py-0.5 ${isDarkMode ? 'bg-[#003d29] text-[#34d399] border-[#34d399]/20' : 'bg-[#e3fcef] text-[#006644] border-[#006644]/20'} rounded-sm text-[11px] font-semibold border inline-block`}>
                      {entry.comment}
                    </span>
                  </td>
                  {(canEdit || canDelete) && (
                    <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333]' : 'border-[#e1e8ed]'} text-center`}>
                      <div className="flex items-center justify-center gap-1 transition-opacity">
                        {canEdit && (
                          <button 
                            className={`p-1 ${isDarkMode ? 'text-[#3b82f6] hover:bg-[#1e293b]' : 'text-[#3498db] hover:bg-[#ebf5ff]'} rounded-sm transition-colors`}
                            onClick={() => handleEditClick(entry)}
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                        )}
                        {canDelete && (
                          <button 
                            className={`p-1 ${isDarkMode ? 'text-[#f87171] hover:bg-[#450a0a]' : 'text-[#e74c3c] hover:bg-[#fdefed]'} rounded-sm transition-colors`}
                            onClick={() => setDeletingEntry(entry)}
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  )}
                  {user?.role === 'Admin' && showAuditColumns && (
                    <>
                      <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} whitespace-nowrap`}>{formatDateString(entry.creatorDate)}</td>
                      <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} whitespace-nowrap`}>{entry.creatorName || '-'}</td>
                      <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} whitespace-nowrap`}>{entry.creatorUserId || '-'}</td>
                      <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} whitespace-nowrap`}>{formatDateString(entry.updatorDate)}</td>
                      <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} whitespace-nowrap`}>{entry.updatorName || '-'}</td>
                      <td className={`p-1.5 border-b ${isDarkMode ? 'border-[#1a2333] text-[#a0aec0]' : 'border-[#e1e8ed] text-[#7f8c8d]'} whitespace-nowrap`}>{entry.updatorUserId || '-'}</td>
                    </>
                  )}
                </tr>
              ))}
              {filteredMillList.length === 0 && (
                <tr>
                  <td colSpan={(canEdit || canDelete) ? 7 : 6} className="p-4 text-center text-xs text-[#7f8c8d]">
                    {(searchTerm || filterInstitute || filterDepartment || filterComment || filterDateFrom || filterDateTo) 
                      ? 'No matching records found for your search and filters.' 
                      : 'No records found.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deletingEntry && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isDeleting && setDeletingEntry(null)}
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-sm rounded-sm shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between p-2.5 border-b border-[#e1e8ed] bg-[#fafbfc]">
                <div className="flex items-center gap-2 text-[#e74c3c]">
                    <AlertTriangle size={18} />
                    <h3 className="text-sm font-bold text-[#2c3e50]">Confirm Delete</h3>
                </div>
                <button 
                  onClick={() => !isDeleting && setDeletingEntry(null)}
                  disabled={isDeleting}
                  className="w-6 h-6 flex items-center justify-center text-[#7f8c8d] hover:bg-[#e1e8ed] rounded-sm transition-colors disabled:opacity-50"
                >
                  <X size={16} />
                </button>
              </div>
              
              <div className="p-2.5">
                <p className="text-xs text-[#2c3e50] mb-1.5">
                  Are you sure you want to permanently delete the entry for <span className="font-bold text-[#e74c3c]">{deletingEntry.nickName || deletingEntry.tPin}</span>?
                </p>
                <p className="text-[11px] text-[#7f8c8d]">
                  This action cannot be undone and will be permanently removed from the Google Sheet.
                </p>
              </div>

              <div className="p-2 border-t border-[#e1e8ed] flex justify-end gap-1.5 bg-[#fafbfc]">
                <button 
                  onClick={() => setDeletingEntry(null)}
                  disabled={isDeleting}
                  className="px-2.5 py-1 border border-[#e1e8ed] text-[#7f8c8d] rounded-sm font-medium text-xs hover:bg-[#f4f7f6] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  onClick={executeDelete}
                  disabled={isDeleting}
                  className="px-3 py-1 bg-[#e74c3c] text-white rounded-sm font-medium text-xs hover:bg-[#c0392b] flex items-center gap-1.5 relative overflow-hidden disabled:bg-[#f5b7b1]"
                >
                  {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Entry Modal */}
      <AnimatePresence>
        {editingEntry && editFormData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isSaving && setEditingEntry(null)}
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-md rounded-sm shadow-xl overflow-hidden"
            >
               <div className={`flex items-center justify-between p-2.5 border-b ${isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'}`}>
                <div className="flex items-center gap-2 text-[#3498db]">
                    <Edit2 size={18} />
                    <h3 className={`text-sm font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>Edit Record</h3>
                </div>
                <button 
                  onClick={() => !isSaving && setEditingEntry(null)}
                  disabled={isSaving}
                  className={`w-6 h-6 flex items-center justify-center ${isDarkMode ? 'text-[#a0aec0] hover:bg-[#1a2333]' : 'text-[#7f8c8d] hover:bg-[#e1e8ed]'} rounded-sm transition-colors disabled:opacity-50`}
                >
                  <X size={16} />
                </button>
              </div>
              
              <div className="p-2.5 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1 col-span-2 md:col-span-1">
                    <label className={`text-[11px] font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Date</label>
                    <input 
                      type="date" 
                      value={editFormData.date || ''}
                      onChange={(e) => setEditFormData({...editFormData, date: e.target.value})}
                      className={`p-1.5 border ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-[#e2e8f0] focus:border-[#107c10]' : 'border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'} rounded-sm text-xs outline-none`}
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-1">
                    <label className={`text-[11px] font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>T-Pin</label>
                    <input 
                      type="text" 
                      value={editFormData.tPin || ''}
                      onChange={(e) => setEditFormData({...editFormData, tPin: e.target.value})}
                      className={`p-1.5 border ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-[#e2e8f0] focus:border-[#107c10]' : 'border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'} rounded-sm text-xs outline-none`}
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-1 md:col-span-2">
                    <label className={`text-[11px] font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Nick Name</label>
                    <input 
                      type="text" 
                      value={editFormData.nickName || ''}
                      onChange={(e) => setEditFormData({...editFormData, nickName: e.target.value})}
                      className={`p-1.5 border ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-[#e2e8f0] focus:border-[#107c10]' : 'border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'} rounded-sm text-xs outline-none`}
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-1">
                    <label className={`text-[11px] font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Institute</label>
                    <input 
                      type="text" 
                      value={editFormData.institute || ''}
                      onChange={(e) => setEditFormData({...editFormData, institute: e.target.value})}
                      className={`p-1.5 border ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-[#e2e8f0] focus:border-[#107c10]' : 'border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'} rounded-sm text-xs outline-none`}
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-1">
                    <label className={`text-[11px] font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Department</label>
                    <input 
                      type="text" 
                      value={editFormData.department || ''}
                      onChange={(e) => setEditFormData({...editFormData, department: e.target.value})}
                      className={`p-1.5 border ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-[#e2e8f0] focus:border-[#107c10]' : 'border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'} rounded-sm text-xs outline-none`}
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-1">
                    <label className={`text-[11px] font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Phone Number</label>
                    <input 
                      type="text" 
                      value={editFormData.phone || ''}
                      onChange={(e) => setEditFormData({...editFormData, phone: e.target.value})}
                      className={`p-1.5 border ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-[#e2e8f0] focus:border-[#107c10]' : 'border-[#e1e8ed] text-[#2c3e50] focus:border-[#107c10]'} rounded-sm text-xs outline-none`}
                    />
                  </div>
                  <div className="flex flex-col gap-1 col-span-2">
                    <label className={`text-[11px] font-semibold ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Comment</label>
                    <select 
                      value={editFormData.comment || ''}
                      onChange={(e) => setEditFormData({...editFormData, comment: e.target.value})}
                      className={`p-1.5 border ${isDarkMode ? 'bg-[#0d121c] border-[#334155] text-[#e2e8f0] focus:border-[#107c10]' : 'border-[#e1e8ed] bg-white text-[#2c3e50] focus:border-[#107c10]'} rounded-sm text-xs outline-none`}
                    >
                      <option value="">Select Status...</option>
                      {uniqueComments.map((c, idx) => (
                        <option key={idx} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className={`p-2 border-t ${isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'} flex justify-end gap-1.5`}>
                <button 
                  onClick={() => setEditingEntry(null)}
                  disabled={isSaving}
                  className={`px-2.5 py-1 border ${isDarkMode ? 'border-[#334155] text-[#a0aec0] hover:bg-[#1a2333]' : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'} rounded-sm font-medium text-xs disabled:opacity-50`}
                >
                  Cancel
                </button>
                <button 
                  onClick={executeEdit}
                  disabled={isSaving}
                  className="px-3 py-1 bg-[#3498db] text-white rounded-sm font-medium text-xs hover:bg-[#2980b9] flex items-center gap-1.5 relative overflow-hidden disabled:opacity-50"
                >
                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Edit2 size={14} />}
                  Save Changes
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Examiner Search Popup */}
      <AnimatePresence>
        {searchPopupEntry && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-2">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !isUpdatingFromExaminer && setSearchPopupEntry(null)}
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`relative ${isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'} w-full max-w-md rounded-sm shadow-xl overflow-hidden border`}
            >
              <div className={`flex items-center justify-between p-2.5 border-b ${isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'}`}>
                <div className="flex items-center gap-2">
                  <Search size={16} className="text-[#107c10]" />
                  <h3 className={`font-bold text-sm ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>Examiner Information</h3>
                </div>
                <button 
                  onClick={() => setSearchPopupEntry(null)}
                  className={`p-1 rounded-sm ${isDarkMode ? 'hover:bg-[#1a2333]' : 'hover:bg-[#e1e8ed]'} transition-colors`}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-2.5">
                {/* Search Context Header */}
                <div className={`mb-2.5 p-2 rounded-sm ${isDarkMode ? 'bg-[#0a0e17] border-[#1a2333]' : 'bg-gray-50 border-gray-100'} border`}>
                  <div className="flex flex-col gap-1">
                    <div className="flex justify-between items-center">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Search Context</span>
                      <span className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold ${isDarkMode ? 'bg-[#4ade80]/10 text-[#4ade80]' : 'bg-[#107c10]/10 text-[#107c10]'}`}>Active Record</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${isDarkMode ? 'text-[#f8fafc]' : 'text-[#1e293b]'}`}>{searchPopupEntry.nickName}</span>
                      <span className={`text-[11px] ${isDarkMode ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>({searchPopupEntry.tPin})</span>
                    </div>
                  </div>
                </div>

                {isSearchingExaminer ? (
                  <div className="flex flex-col items-center justify-center py-6 gap-2">
                    <Loader2 size={22} className="animate-spin text-[#107c10]" />
                    <p className={`text-xs ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>Consulting Examiner Database...</p>
                  </div>
                ) : searchResults ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="space-y-2"
                  >
                    <div className={`p-2 rounded-sm border-2 transition-colors duration-500 ${
                      (searchPopupEntry.nickName || '').trim().toLowerCase() === (searchResults.examinerName || '').trim().toLowerCase()
                        ? (isDarkMode ? 'border-[#4ade80]/30 bg-[#4ade80]/5' : 'border-[#107c10]/30 bg-[#107c10]/5')
                        : (isDarkMode ? 'border-red-500/30 bg-red-500/5' : 'border-red-500/30 bg-red-500/5')
                    }`}>
                      <div className="space-y-2">
                        <div className="flex items-start justify-between">
                           <div className="flex-1">
                              <label className={`text-[10px] block font-bold uppercase ${isDarkMode ? 'text-[#64748b]' : 'text-[#94a3b8]'}`}>Registered Name (Only Display)</label>
                              <div className="flex items-baseline gap-2 flex-wrap">
                                <span className={`text-sm font-bold ${String(searchPopupEntry.nickName || '').trim().toLowerCase() === String(searchResults.examinerName || '').trim().toLowerCase() ? (isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]') : (isDarkMode ? 'text-red-400' : 'text-red-600')}`}>
                                  {searchResults.examinerName}
                                </span>
                                <span className={`text-[11px] font-medium px-1.5 py-0.5 rounded-sm ${isDarkMode ? 'bg-white/5 text-[#94a3b8]' : 'bg-gray-100 text-[#64748b]'}`}>
                                  T-Pin: {searchResults.tPin || searchPopupEntry.tPin}
                                </span>
                              </div>
                           </div>
                           {String(searchPopupEntry.nickName || '').trim().toLowerCase() === String(searchResults.examinerName || '').trim().toLowerCase() ? (
                             <div className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold shrink-0 ${isDarkMode ? 'bg-[#4ade80]/20 text-[#4ade80]' : 'bg-[#107c10]/20 text-[#107c10]'}`}>Matched ✔</div>
                           ) : (
                             <div className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold shrink-0 ${isDarkMode ? 'bg-red-500/20 text-red-400' : 'bg-red-100 text-red-600'}`}>Mismatched ✖</div>
                           )}
                        </div>

                        <div className={`p-1.5 rounded-sm text-[11px] font-bold flex items-center justify-between ${
                          String(searchPopupEntry.tPin || '').trim().toLowerCase() === String(searchResults.tPin || '').trim().toLowerCase()
                            ? (isDarkMode ? 'bg-[#4ade80]/10 text-[#4ade80]' : 'bg-[#107c10]/10 text-[#107c10]')
                            : (isDarkMode ? 'bg-orange-500/10 text-orange-400' : 'bg-orange-50 text-orange-600')
                        }`}>
                          <span>Verify T-Pin Context:</span>
                          <span>{String(searchResults.tPin) === String(searchPopupEntry.tPin) ? 'Identifier Verified' : 'Identifier Mismatch'}</span>
                        </div>

                        <hr className={isDarkMode ? 'border-[#1a2333]' : 'border-gray-200'} />

                        <div className="grid grid-cols-1 gap-1.5">
                          <div className="flex justify-between items-center">
                            <label className={`text-[11px] font-medium ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>Institute</label>
                            <span className={`text-xs font-semibold ${isDarkMode ? 'text-[#f1f5f9]' : 'text-[#334155]'}`}>{searchResults.institute}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <label className={`text-[11px] font-medium ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>Department</label>
                            <span className={`text-xs font-semibold ${isDarkMode ? 'text-[#f1f5f9]' : 'text-[#334155]'}`}>{searchResults.department}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <label className={`text-[11px] font-medium ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>Phone Number</label>
                            <span className={`text-xs font-semibold ${isDarkMode ? 'text-[#f1f5f9]' : 'text-[#334155]'}`}>{formatPhone(searchResults.phone)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <button 
                      onClick={handleUpdateFromExaminer}
                      disabled={isUpdatingFromExaminer}
                      className="w-full mt-1 py-2 bg-[#107c10] hover:bg-[#0c610c] text-white rounded-sm font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-[#107c10]/20 transition-all active:scale-[0.98] disabled:opacity-50"
                    >
                      {isUpdatingFromExaminer ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
                      Sync Attributes to Record
                    </button>
                    <p className={`text-[10px] text-center italic ${isDarkMode ? 'text-[#4b5563]' : 'text-[#94a3b8]'}`}>
                      * Syncing will update Institute, Dept, and Phone only.
                    </p>
                  </motion.div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-4 text-center bg-red-500/5 rounded-sm border border-red-500/20">
                    <p className="text-xs text-red-500 font-medium">No examiner record found for T-Pin: {searchPopupEntry.tPin}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
