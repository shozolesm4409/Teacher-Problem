import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  User as UserIcon,
  Shield,
  Check,
  Loader2,
  ArrowLeft,
  PlusCircle,
  Table as TableIcon,
  PieChart,
  MessageSquare,
  Activity,
  Settings2,
  Plus,
  Trash2,
  Edit2,
  AlertTriangle,
  X,
  LayoutDashboard,
  Calculator,
  Database,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Sliders,
  CalendarDays,
  Users,
} from 'lucide-react';
import { User } from '../../types';
import { api } from '../../lib/api';
import {
  PermsObj,
  PermsMap,
  RoleName,
  RolePermsStore,
  clonePermsMap,
  getRolePermissionsMap,
  saveRolePermissionsMap,
  permsMapToString,
  userToPermsMap,
} from '../../lib/rolePermissions';

interface UserAccessPanelProps {
  usersList: User[];
  onUpdate?: () => void;
  user: User;
  isDarkMode?: boolean;
  showAuditColumns?: boolean;
}

const ColoredToggle = ({
  checked,
  onChange,
  color,
  isDarkMode,
}: {
  checked: boolean;
  onChange: () => void;
  color: 'blue' | 'green' | 'orange' | 'red';
  isDarkMode?: boolean;
}) => {
  const colors = {
    blue: {
      bg: isDarkMode ? 'bg-[#191d30]' : 'bg-[#f0f4ff]',
      border: isDarkMode ? 'border-[#262c43]' : 'border-[#dbeafe]',
      activeBg: isDarkMode ? 'bg-[#1e233d]' : 'bg-[#3b82f6]',
      activeBorder: isDarkMode ? 'border-[#2e3656]' : 'border-[#2563eb]',
      handle: isDarkMode ? 'bg-[#2b314d]' : 'bg-white',
      activeHandle: isDarkMode ? 'bg-[#404ba1]' : 'bg-white',
      dot: isDarkMode ? 'bg-[#5e6cf6]' : 'bg-[#3b82f6]',
      activeDot: isDarkMode ? 'bg-[#7384fa]' : 'bg-[#2563eb]',
    },
    green: {
      bg: isDarkMode ? 'bg-[#182a25]' : 'bg-[#f0fff4]',
      border: isDarkMode ? 'border-[#1e342f]' : 'border-[#dcfce7]',
      activeBg: isDarkMode ? 'bg-[#1b342e]' : 'bg-[#22c55e]',
      activeBorder: isDarkMode ? 'border-[#23423a]' : 'border-[#16a34a]',
      handle: isDarkMode ? 'bg-[#203a33]' : 'bg-white',
      activeHandle: isDarkMode ? 'bg-[#0b644b]' : 'bg-white',
      dot: isDarkMode ? 'bg-[#139873]' : 'bg-[#22c55e]',
      activeDot: isDarkMode ? 'bg-[#31cf9e]' : 'bg-[#16a34a]',
    },
    orange: {
      bg: isDarkMode ? 'bg-[#2b2216]' : 'bg-[#fffaf0]',
      border: isDarkMode ? 'border-[#382d1f]' : 'border-[#ffedd5]',
      activeBg: isDarkMode ? 'bg-[#3b2d1c]' : 'bg-[#f59e0b]',
      activeBorder: isDarkMode ? 'border-[#4a3a25]' : 'border-[#d97706]',
      handle: isDarkMode ? 'bg-[#41311b]' : 'bg-white',
      activeHandle: isDarkMode ? 'bg-[#a37016]' : 'bg-white',
      dot: isDarkMode ? 'bg-[#c98e21]' : 'bg-[#f59e0b]',
      activeDot: isDarkMode ? 'bg-[#f7b945]' : 'bg-[#d97706]',
    },
    red: {
      bg: isDarkMode ? 'bg-[#2e1c20]' : 'bg-[#fff5f5]',
      border: isDarkMode ? 'border-[#3f262c]' : 'border-[#fee2e2]',
      activeBg: isDarkMode ? 'bg-[#391e25]' : 'bg-[#ef4444]',
      activeBorder: isDarkMode ? 'border-[#4d2932]' : 'border-[#dc2626]',
      handle: isDarkMode ? 'bg-[#4a242d]' : 'bg-white',
      activeHandle: isDarkMode ? 'bg-[#a12a45]' : 'bg-white',
      dot: isDarkMode ? 'bg-[#c73d5c]' : 'bg-[#ef4444]',
      activeDot: isDarkMode ? 'bg-[#f85c7c]' : 'bg-[#dc2626]',
    },
  };
  const theme = colors[color];

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        onChange();
      }}
      className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-sm border ${
        checked ? theme.activeBorder : theme.border
      } transition-colors duration-200 ease-in-out focus:outline-none ${checked ? theme.activeBg : theme.bg}`}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className={`pointer-events-none mt-0.5 h-5 w-5 transform rounded-sm shadow-sm flex items-center justify-center transition-colors ${
          checked
            ? isDarkMode
              ? theme.activeHandle
              : 'bg-white shadow-md'
            : isDarkMode
              ? theme.handle
              : 'bg-white shadow-sm'
        }`}
        style={{ x: checked ? 21 : 4, borderRadius: '2px' }}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            checked ? theme.activeDot : isDarkMode ? theme.dot : 'bg-gray-300'
          }`}
        />
      </motion.span>
    </button>
  );
};

export default function UserAccessPanel({
  usersList,
  onUpdate,
  user,
  isDarkMode,
  showAuditColumns = true,
}: UserAccessPanelProps) {
  const [viewMode, setViewMode] = useState<'list' | 'userMatrix' | 'roleMatrix'>('list');
  const [roleFilter, setRoleFilter] = useState<'all' | 'Admin' | 'User'>('all');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isCreatingFromMatrix, setIsCreatingFromMatrix] = useState(false);
  const [draftUser, setDraftUser] = useState<Partial<User> | null>(null);

  const [rolePermsStore, setRolePermsStore] = useState<RolePermsStore>(() => getRolePermissionsMap());
  const [activeRoleTab, setActiveRoleTab] = useState<RoleName>('User');
  const [roleDraftPerms, setRoleDraftPerms] = useState<PermsMap>(() =>
    clonePermsMap(getRolePermissionsMap().User)
  );
  const [applyingRoleSync, setApplyingRoleSync] = useState(false);

  const [userForm, setUserForm] = useState<{
    isOpen: boolean;
    mode: 'add' | 'edit';
    user: Partial<User>;
  }>({ isOpen: false, mode: 'add', user: {} });
  const [modalPerms, setModalPerms] = useState<PermsMap>(() =>
    clonePermsMap(getRolePermissionsMap().User)
  );
  const [modalPermsModified, setModalPermsModified] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const [isDeletingUser, setIsDeletingUser] = useState<User | null>(null);
  const [crudLoading, setCrudLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [perms, setPerms] = useState<PermsMap>(() =>
    clonePermsMap(getRolePermissionsMap().User)
  );

  const modules = [
    { id: 'dashboard', title: 'DASHBOARD', hex: '0x00', icon: LayoutDashboard },
    { id: 'entry', title: 'ENTRY FORM', hex: '0x01', icon: PlusCircle },
    { id: 'records', title: 'DATA RECORDS', hex: '0x02', icon: TableIcon },
    { id: 'matrix', title: 'MATRIX MILL', hex: '0x03', icon: Calculator },
    { id: 'report', title: 'ANALYTICS', hex: '0x04', icon: PieChart },
    { id: 'comments', title: 'LOG COMMENTS', hex: '0x05', icon: MessageSquare },
    { id: 'access', title: 'SYS ACCESS', hex: '0x06', icon: Shield },
    { id: 'database', title: 'DATABASE', hex: '0x07', icon: Database },
    { id: 'dailyMill', title: 'DAILY MILL', hex: '0x08', icon: CalendarDays },
  ];

  const totalUsersCount = usersList.length;
  const adminUsersCount = usersList.filter((u) => u.role === 'Admin').length;
  const roleUsersCount = usersList.filter((u) => u.role === 'User').length;
  const filteredUsersList =
    roleFilter === 'all' ? usersList : usersList.filter((u) => u.role === roleFilter);

  const showStatus = (type: 'success' | 'error', message: string) => {
    setNotice({ type, message });
  };

  const openAddUserModal = () => {
    const latestStore = getRolePermissionsMap();
    setRolePermsStore(latestStore);
    setModalPerms(clonePermsMap(latestStore.User));
    setModalPermsModified(false);
    setModalError(null);
    setUserForm({ isOpen: true, mode: 'add', user: { role: 'User' } });
  };

  const openEditUserModal = (target: User) => {
    const latestStore = getRolePermissionsMap();
    setRolePermsStore(latestStore);
    setModalPerms(userToPermsMap(target));
    setModalPermsModified(false);
    setModalError(null);
    setUserForm({ isOpen: true, mode: 'edit', user: target });
  };

  const openRoleMatrixPage = () => {
    const latestStore = getRolePermissionsMap();
    setRolePermsStore(latestStore);
    setActiveRoleTab('User');
    setRoleDraftPerms(clonePermsMap(latestStore.User));
    setNotice(null);
    setViewMode('roleMatrix');
  };

  const handleSwitchRoleTab = (role: RoleName) => {
    setActiveRoleTab(role);
    setRoleDraftPerms(clonePermsMap(rolePermsStore[role]));
  };

  const handleSaveRoleMatrix = () => {
    const updatedStore: RolePermsStore = {
      ...rolePermsStore,
      [activeRoleTab]: clonePermsMap(roleDraftPerms),
    };
    setRolePermsStore(updatedStore);
    saveRolePermissionsMap(updatedStore);
    showStatus('success', `${activeRoleTab} Role Wish Permissions saved successfully.`);
  };

  const handleApplyRoleToExistingUsers = async () => {
    const updatedStore: RolePermsStore = {
      ...rolePermsStore,
      [activeRoleTab]: clonePermsMap(roleDraftPerms),
    };
    setRolePermsStore(updatedStore);
    saveRolePermissionsMap(updatedStore);

    const matchingUsers = usersList.filter((u) => u.role === activeRoleTab);
    if (matchingUsers.length === 0) {
      showStatus('success', `Saved ${activeRoleTab} role template. No existing ${activeRoleTab} accounts to sync.`);
      return;
    }

    setApplyingRoleSync(true);
    const permString = permsMapToString(roleDraftPerms);
    let updatedCount = 0;
    try {
      for (const target of matchingUsers) {
        const res = await api.updateUserPermission(target.userId, permString, {
          updatorDate: new Date().toISOString(),
          updatorName: user?.fullName || 'System',
          updatorUserId: user?.userId || 'system',
        });
        if (res.success) updatedCount++;
      }
      if (onUpdate) onUpdate();
      showStatus(
        'success',
        `Saved ${activeRoleTab} role permissions and updated ${updatedCount} existing ${activeRoleTab} user(s).`
      );
    } catch {
      showStatus('error', 'Error while syncing role permissions to existing users.');
    } finally {
      setApplyingRoleSync(false);
    }
  };

  const handleSaveUser = async () => {
    if (!userForm.user.userId?.trim() || !userForm.user.fullName?.trim() || !userForm.user.role) {
      setModalError('Please fill out Full Name, User ID, and Role.');
      return;
    }
    setModalError(null);
    setCrudLoading(true);
    try {
      let res;
      if (userForm.mode === 'add') {
        const permString = permsMapToString(modalPerms);
        const userData = {
          ...userForm.user,
          userId: userForm.user.userId.trim(),
          fullName: userForm.user.fullName.trim(),
          permission: permString,
          creatorDate: new Date().toISOString(),
          creatorName: user?.fullName || 'System',
          creatorUserId: user?.userId || 'system',
        };
        res = await api.addUser(userData as Omit<User, 'sl'>);
      } else {
        const updateData = {
          ...userForm.user,
          fullName: userForm.user.fullName.trim(),
          updatorDate: new Date().toISOString(),
          updatorName: user?.fullName || 'System',
          updatorUserId: user?.userId || 'system',
        };
        res = await api.updateUser(updateData as User);
        if (res.success && modalPermsModified && userForm.user.userId) {
          const permRes = await api.updateUserPermission(
            userForm.user.userId,
            permsMapToString(modalPerms),
            {
              updatorDate: new Date().toISOString(),
              updatorName: user?.fullName || 'System',
              updatorUserId: user?.userId || 'system',
            }
          );
          if (!permRes.success) {
            setModalError('User info updated, but failed to update capabilities: ' + permRes.error);
            setCrudLoading(false);
            return;
          }
        }
      }
      if (res.success) {
        if (onUpdate) onUpdate();
        setUserForm({ isOpen: false, mode: 'add', user: {} });
        showStatus(
          'success',
          userForm.mode === 'add'
            ? `User "${userForm.user.fullName}" created with Role Wish Permissions.`
            : `User "${userForm.user.fullName}" updated successfully.`
        );
      } else {
        setModalError('Failed to save user: ' + res.error);
      }
    } catch {
      setModalError('Network error occurred.');
    } finally {
      setCrudLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!isDeletingUser) return;
    setCrudLoading(true);
    try {
      const res = await api.deleteUser(isDeletingUser.userId);
      if (res.success) {
        if (onUpdate) onUpdate();
        showStatus('success', `User "${isDeletingUser.fullName}" deleted.`);
        setIsDeletingUser(null);
      } else {
        showStatus('error', 'Failed to delete user: ' + res.error);
      }
    } catch {
      showStatus('error', 'Network error occurred.');
    } finally {
      setCrudLoading(false);
    }
  };

  const handleEdit = (targetUser: User) => {
    setPerms(userToPermsMap(targetUser));
    setEditingUser(targetUser);
    setIsCreatingFromMatrix(false);
    setDraftUser(null);
    setNotice(null);
    setViewMode('userMatrix');
  };

  const handleOpenMatrixFromModal = () => {
    if (userForm.mode === 'add') {
      setPerms(clonePermsMap(modalPerms));
      setDraftUser({ ...userForm.user });
      setEditingUser({
        sl: 0,
        userId: userForm.user.userId?.trim() || 'NEW_USER',
        fullName: userForm.user.fullName?.trim() || 'New User Draft',
        role: (userForm.user.role as RoleName) || 'User',
        permission: permsMapToString(modalPerms),
      });
      setIsCreatingFromMatrix(true);
      setUserForm((p) => ({ ...p, isOpen: false }));
      setViewMode('userMatrix');
    } else if (userForm.user.userId) {
      setPerms(clonePermsMap(modalPerms));
      setEditingUser(userForm.user as User);
      setIsCreatingFromMatrix(false);
      setDraftUser(null);
      setUserForm((p) => ({ ...p, isOpen: false }));
      setViewMode('userMatrix');
    }
  };

  const handleSave = async () => {
    if (!editingUser) return;
    const permString = permsMapToString(perms);

    if (isCreatingFromMatrix) {
      if (!draftUser?.userId?.trim() || !draftUser?.fullName?.trim()) {
        // Return to Add User popup with updated capability matrix preserved
        setModalPerms(clonePermsMap(perms));
        setModalPermsModified(true);
        setModalError('Enter Full Name and User ID to finish creating the user with your customized capabilities.');
        setUserForm({
          isOpen: true,
          mode: 'add',
          user: draftUser || { role: 'User' },
        });
        setViewMode('list');
        setEditingUser(null);
        setIsCreatingFromMatrix(false);
        return;
      }

      setLoading(true);
      try {
        const res = await api.addUser({
          userId: draftUser.userId.trim(),
          fullName: draftUser.fullName.trim(),
          role: (draftUser.role as RoleName) || 'User',
          permission: permString,
          creatorDate: new Date().toISOString(),
          creatorName: user?.fullName || 'System',
          creatorUserId: user?.userId || 'system',
        });
        if (res.success) {
          if (onUpdate) onUpdate();
          setViewMode('list');
          setEditingUser(null);
          setIsCreatingFromMatrix(false);
          setDraftUser(null);
          showStatus('success', `User "${draftUser.fullName}" created with Manage Capabilities matrix!`);
        } else {
          showStatus('error', 'Failed to create user: ' + res.error);
        }
      } catch {
        showStatus('error', 'Network error occurred while creating user.');
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      const res = await api.updateUserPermission(editingUser.userId, permString, {
        updatorDate: new Date().toISOString(),
        updatorName: user?.fullName || 'System',
        updatorUserId: user?.userId || 'system',
      });
      if (res.success) {
        if (onUpdate) onUpdate();
        setViewMode('list');
        setEditingUser(null);
        showStatus('success', `Permissions updated for "${editingUser.fullName}".`);
      } else {
        showStatus('error', 'Failed to update: ' + res.error);
      }
    } catch {
      showStatus('error', 'An error occurred while saving permissions.');
    } finally {
      setLoading(false);
    }
  };

  const toggleModalPerm = (modId: string, action: keyof PermsObj) => {
    setModalPermsModified(true);
    setModalPerms((prev) => ({
      ...prev,
      [modId]: {
        ...(prev[modId] || { create: false, read: false, edit: false, delete: false }),
        [action]: !prev[modId]?.[action],
      },
    }));
  };

  const renderCapabilityMatrixTable = (
    targetPerms: PermsMap,
    onToggle: (modId: string, action: keyof PermsObj) => void
  ) => (
    <div
      className={`w-full ${
        isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
      } rounded-sm overflow-hidden shadow-xl border select-none transition-colors duration-300`}
    >
      {/* Tech Header */}
      <div
        className={`hidden md:grid md:grid-cols-12 ${
          isDarkMode ? 'bg-[#0a0e17] border-b border-[#1a2333]' : 'bg-[#fafbfc] border-b border-[#e1e8ed]'
        } p-1.5 items-center`}
      >
        <div
          className={`md:col-span-5 flex items-center gap-2 text-xs font-mono tracking-widest uppercase ${
            isDarkMode ? 'text-[#4f6485]' : 'text-[#7f8c8d]'
          }`}
        >
          <Activity size={14} className="text-[#3b82f6]" />
          Module_Identifier
        </div>
        <div
          className={`md:col-span-7 flex items-center justify-center gap-2 text-xs font-mono tracking-widest uppercase md:border-l ${
            isDarkMode ? 'text-[#4f6485] border-[#1a2333]' : 'text-[#7f8c8d] border-[#e1e8ed]'
          } pl-3`}
        >
          <Settings2 size={14} className={isDarkMode ? 'text-[#8b9bb4]' : 'text-[#7f8c8d]'} />
          Capability_Configuration
        </div>
      </div>

      <div className="flex flex-col">
        {modules.map((mod, idx) => {
          const Icon = mod.icon;
          const mPerms = targetPerms[mod.id] || {
            create: false,
            read: false,
            edit: false,
            delete: false,
          };

          return (
            <div
              key={mod.id}
              className={`flex flex-col md:grid md:grid-cols-12 border-b last:border-0 transition-colors ${
                isDarkMode
                  ? 'border-[#131b28] hover:bg-[#111723]'
                  : 'border-[#f1f5f9] hover:bg-[#f8fafc]'
              }`}
            >
              {/* Left Column - Module Info */}
              <div className="md:col-span-12 lg:col-span-5 p-2 flex items-center gap-2.5">
                <div
                  className={`relative w-8 h-8 rounded-sm border flex items-center justify-center flex-shrink-0 ${
                    isDarkMode ? 'bg-[#131926] border-[#1d273a]' : 'bg-[#f4f7f6] border-[#e1e8ed]'
                  }`}
                >
                  <span
                    className={`absolute -top-1.5 left-1 text-[9px] font-mono px-0.5 font-bold ${
                      isDarkMode ? 'bg-[#0d121c] text-[#eab308]' : 'bg-white text-[#d97706]'
                    }`}
                  >
                    0{idx + 1}
                  </span>
                  <Icon size={15} className={isDarkMode ? 'text-[#64748b]' : 'text-[#107c10]'} />
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`font-extrabold tracking-wide text-xs uppercase ${
                        isDarkMode ? 'text-white' : 'text-[#2c3e50]'
                      }`}
                    >
                      {mod.title}
                    </span>
                    <div
                      className={`hidden md:block w-1 h-1 rounded-full ${
                        isDarkMode ? 'bg-[#3b82f6]/50' : 'bg-[#107c10]/30'
                      }`}
                    />
                  </div>
                  <div
                    className={`flex items-center gap-1.5 mt-0.5 font-mono text-[10px] uppercase ${
                      isDarkMode ? 'text-[#4f6485]' : 'text-[#7f8c8d]'
                    }`}
                  >
                    <span>ADDR: {mod.hex}</span>
                  </div>
                </div>
              </div>

              {/* Right Column - Capabilities */}
              <div
                className={`md:col-span-12 lg:col-span-7 border-t lg:border-t-0 lg:border-l p-1.5 flex flex-wrap items-center justify-around gap-y-2 ${
                  isDarkMode
                    ? 'border-[#131b28] bg-[#0a0e17] lg:bg-transparent'
                    : 'border-[#f1f5f9] bg-[#fbfcfd] lg:bg-transparent'
                }`}
              >
                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`font-mono text-[10px] font-bold tracking-widest uppercase ${
                      isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                    }`}
                  >
                    Create
                  </span>
                  <ColoredToggle
                    color="blue"
                    checked={mPerms.create}
                    onChange={() => onToggle(mod.id, 'create')}
                    isDarkMode={isDarkMode}
                  />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`font-mono text-[10px] font-bold tracking-widest uppercase ${
                      isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                    }`}
                  >
                    Read
                  </span>
                  <ColoredToggle
                    color="green"
                    checked={mPerms.read}
                    onChange={() => onToggle(mod.id, 'read')}
                    isDarkMode={isDarkMode}
                  />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`font-mono text-[10px] font-bold tracking-widest uppercase ${
                      isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                    }`}
                  >
                    Edit
                  </span>
                  <ColoredToggle
                    color="orange"
                    checked={mPerms.edit}
                    onChange={() => onToggle(mod.id, 'edit')}
                    isDarkMode={isDarkMode}
                  />
                </div>

                <div className="flex flex-col items-center gap-1">
                  <span
                    className={`font-mono text-[10px] font-bold tracking-widest uppercase ${
                      isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                    }`}
                  >
                    Delete
                  </span>
                  <ColoredToggle
                    color="red"
                    checked={mPerms.delete}
                    onChange={() => onToggle(mod.id, 'delete')}
                    isDarkMode={isDarkMode}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <>
      {notice && (
        <div
          className={`p-2 rounded-sm border text-xs flex items-center justify-between gap-2 ${
            notice.type === 'success'
              ? isDarkMode
                ? 'bg-[#064e3b]/40 border-[#107c10]/50 text-[#4ade80]'
                : 'bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]'
              : isDarkMode
                ? 'bg-red-950/50 border-red-800/60 text-red-300'
                : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {notice.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span className="font-medium">{notice.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] font-bold opacity-75 hover:opacity-100 px-1"
          >
            Dismiss
          </button>
        </div>
      )}

      <AnimatePresence mode="wait">
        {viewMode === 'list' && (
          <motion.div
            key="users-list"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col gap-2"
          >
            <div
              className={`${
                isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
              } p-2.5 rounded-sm border shadow-sm`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <Shield className="text-[#107c10]" size={18} />
                  <div>
                    <h2 className={`text-sm font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'}`}>
                      Access Management
                    </h2>
                    <p className={`text-[11px] ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>
                      Manage user privileges across the dashboard modules.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={openRoleMatrixPage}
                    className={`px-2.5 py-1.5 rounded-sm font-semibold text-xs border transition-colors flex items-center justify-center gap-1.5 ${
                      isDarkMode
                        ? 'bg-[#1a2333] border-[#334155] text-[#38bdf8] hover:bg-[#222b3b]'
                        : 'bg-[#f0f9ff] border-[#bae6fd] text-[#0369a1] hover:bg-[#e0f2fe]'
                    }`}
                  >
                    <KeyRound size={14} />
                    Permission
                  </button>
                  <button
                    type="button"
                    onClick={openAddUserModal}
                    className="bg-[#107c10] text-white px-2.5 py-1.5 rounded-sm font-medium text-xs hover:bg-[#0c610c] transition-colors flex items-center justify-center gap-1.5 shrink-0"
                  >
                    <Plus size={14} />
                    Add User
                  </button>
                </div>
              </div>

              {/* Total User & Role User Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2.5">
                <button
                  type="button"
                  onClick={() => setRoleFilter('all')}
                  className={`p-2.5 rounded-sm border text-left flex items-center justify-between transition-all ${
                    isDarkMode
                      ? 'bg-gradient-to-br from-[#064e3b]/50 via-[#0d121c] to-[#022c22]/60 border-emerald-500/45'
                      : 'bg-gradient-to-br from-[#ecfdf5] via-white to-[#d1fae5]/75 border-[#a7f3d0]'
                  } ${
                    roleFilter === 'all'
                      ? isDarkMode
                        ? 'ring-2 ring-[#4ade80]'
                        : 'ring-2 ring-[#107c10]'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isDarkMode ? 'text-[#6ee7b7]' : 'text-[#047857]'
                      }`}
                    >
                      Total User
                    </div>
                    <div
                      className={`text-xl font-extrabold tabular-nums mt-0.5 ${
                        isDarkMode ? 'text-[#4ade80]' : 'text-[#107c10]'
                      }`}
                    >
                      {totalUsersCount}
                    </div>
                    <div className={`text-[10px] ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                      All registered accounts
                    </div>
                  </div>
                  <span
                    className={`p-2 rounded-sm ${
                      isDarkMode ? 'bg-[#107c10]/30 text-[#4ade80]' : 'bg-[#107c10] text-white'
                    }`}
                  >
                    <Users size={16} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRoleFilter((prev) => (prev === 'Admin' ? 'all' : 'Admin'))}
                  className={`p-2.5 rounded-sm border text-left flex items-center justify-between transition-all ${
                    isDarkMode
                      ? 'bg-gradient-to-br from-rose-950/50 via-[#0d121c] to-[#0f172a] border-rose-500/45'
                      : 'bg-gradient-to-br from-rose-50 via-white to-rose-100/75 border-rose-200'
                  } ${
                    roleFilter === 'Admin'
                      ? isDarkMode
                        ? 'ring-2 ring-rose-400'
                        : 'ring-2 ring-rose-600'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isDarkMode ? 'text-rose-300' : 'text-rose-700'
                      }`}
                    >
                      Role: Admin
                    </div>
                    <div
                      className={`text-xl font-extrabold tabular-nums mt-0.5 ${
                        isDarkMode ? 'text-rose-400' : 'text-rose-600'
                      }`}
                    >
                      {adminUsersCount}
                    </div>
                    <div className={`text-[10px] tabular-nums ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                      {totalUsersCount > 0 ? `${Math.round((adminUsersCount / totalUsersCount) * 100)}%` : '0%'} of total users
                    </div>
                  </div>
                  <span
                    className={`p-2 rounded-sm ${
                      isDarkMode ? 'bg-rose-500/25 text-rose-300' : 'bg-rose-600 text-white'
                    }`}
                  >
                    <Shield size={16} />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRoleFilter((prev) => (prev === 'User' ? 'all' : 'User'))}
                  className={`p-2.5 rounded-sm border text-left flex items-center justify-between transition-all ${
                    isDarkMode
                      ? 'bg-gradient-to-br from-sky-950/50 via-[#0d121c] to-[#0f172a] border-sky-500/45'
                      : 'bg-gradient-to-br from-sky-50 via-white to-sky-100/75 border-sky-200'
                  } ${
                    roleFilter === 'User'
                      ? isDarkMode
                        ? 'ring-2 ring-sky-400'
                        : 'ring-2 ring-sky-600'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isDarkMode ? 'text-sky-300' : 'text-sky-700'
                      }`}
                    >
                      Role: User
                    </div>
                    <div
                      className={`text-xl font-extrabold tabular-nums mt-0.5 ${
                        isDarkMode ? 'text-sky-400' : 'text-sky-600'
                      }`}
                    >
                      {roleUsersCount}
                    </div>
                    <div className={`text-[10px] tabular-nums ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#64748b]'}`}>
                      {totalUsersCount > 0 ? `${Math.round((roleUsersCount / totalUsersCount) * 100)}%` : '0%'} of total users
                    </div>
                  </div>
                  <span
                    className={`p-2 rounded-sm ${
                      isDarkMode ? 'bg-sky-500/25 text-sky-300' : 'bg-sky-600 text-white'
                    }`}
                  >
                    <UserIcon size={16} />
                  </span>
                </button>
              </div>

              {/* Mobile Card Layout */}
              <div className="md:hidden grid grid-cols-2 gap-1.5">
                {filteredUsersList.map((u, i) => (
                  <div
                    key={i}
                    className={`p-2 rounded-sm border min-w-0 ${
                      isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
                    } shadow-sm flex flex-col gap-1`}
                  >
                    <div className="flex justify-between items-center gap-1 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <div
                          className={`w-6 h-6 shrink-0 flex items-center justify-center rounded-sm text-xs font-bold ${
                            isDarkMode ? 'bg-[#1a2333] text-[#34d399]' : 'bg-[#e3fcef] text-[#107c10]'
                          }`}
                        >
                          {u.fullName.charAt(0)}
                        </div>
                        <span
                          className={`font-semibold text-xs truncate ${
                            isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'
                          }`}
                        >
                          {u.fullName}
                        </span>
                      </div>
                      <span
                        className={`px-1 py-0.5 rounded-sm text-[9px] font-semibold border shrink-0 ${
                          u.role === 'Admin'
                            ? 'bg-[#fff1f0] text-[#cf1322] border-[#cf1322]/20'
                            : 'bg-[#e6f7ff] text-[#096dd9] border-[#096dd9]/20'
                        }`}
                      >
                        {u.role}
                      </span>
                    </div>
                    <div
                      className={`text-[10px] flex justify-between gap-1 min-w-0 ${
                        isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                      }`}
                    >
                      <span className="truncate">{u.userId}</span>
                      <span className="shrink-0">{u.role === 'Admin' ? 'Full' : 'Custom'}</span>
                    </div>
                    <div className="flex justify-end gap-1 pt-1 border-t border-gray-100 dark:border-gray-800">
                      <button
                        onClick={() => openEditUserModal(u)}
                        className={`p-1 rounded-sm ${
                          isDarkMode ? 'bg-[#1a2333] text-[#34d399]' : 'bg-[#e3fcef] text-[#107c10]'
                        }`}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleEdit(u)}
                        className={`p-1 rounded-sm ${
                          isDarkMode ? 'bg-[#1a2333] text-[#3b82f6]' : 'bg-[#ebf5ff] text-[#3498db]'
                        }`}
                      >
                        <Settings2 size={13} />
                      </button>
                      <button
                        onClick={() => setIsDeletingUser(u)}
                        disabled={u.userId === 'admin' || u.role === 'Admin'}
                        className="p-1 text-[#e74c3c] rounded-sm disabled:opacity-50"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto p-1">
                <table className="w-full border-collapse text-xs min-w-max">
                  <thead>
                    <tr
                      className={`${
                        isDarkMode ? 'bg-[#1a2333] border-[#334155]' : 'bg-[#fafbfc] border-[#e1e8ed]'
                      } border-y`}
                    >
                      <th
                        className={`text-left p-1.5 font-semibold ${
                          isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                        } whitespace-nowrap`}
                      >
                        User
                      </th>
                      <th
                        className={`text-left p-1.5 font-semibold ${
                          isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                        } whitespace-nowrap`}
                      >
                        Role
                      </th>
                      <th
                        className={`text-center p-1.5 font-semibold ${
                          isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                        } whitespace-nowrap`}
                      >
                        Matrix
                      </th>
                      <th
                        className={`text-right p-1.5 font-semibold ${
                          isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                        } whitespace-nowrap`}
                      >
                        Actions
                      </th>
                      {user?.role === 'Admin' && showAuditColumns && (
                        <>
                          <th
                            className={`text-left p-1.5 font-semibold ${
                              isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                            } whitespace-nowrap`}
                          >
                            Creator Date
                          </th>
                          <th
                            className={`text-left p-1.5 font-semibold ${
                              isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                            } whitespace-nowrap`}
                          >
                            Creator
                          </th>
                          <th
                            className={`text-left p-1.5 font-semibold ${
                              isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                            } whitespace-nowrap`}
                          >
                            Creator ID
                          </th>
                          <th
                            className={`text-left p-1.5 font-semibold ${
                              isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                            } whitespace-nowrap`}
                          >
                            Updator Date
                          </th>
                          <th
                            className={`text-left p-1.5 font-semibold ${
                              isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                            } whitespace-nowrap`}
                          >
                            Updator
                          </th>
                          <th
                            className={`text-left p-1.5 font-semibold ${
                              isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                            } whitespace-nowrap`}
                          >
                            Updator ID
                          </th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsersList.map((u, i) => (
                      <tr
                        key={i}
                        className={`${
                          isDarkMode
                            ? 'hover:bg-[#1a2333] border-[#1a2333]'
                            : 'hover:bg-[#f4f7f6] border-[#e1e8ed]'
                        } transition-colors border-b last:border-b-0 group`}
                      >
                        <td className="p-1.5">
                          <div className="flex items-center gap-2 whitespace-nowrap">
                            <div
                              className={`w-7 h-7 rounded-sm ${
                                isDarkMode ? 'bg-[#1e293b]' : 'bg-[#ebf5eb]'
                              } flex items-center justify-center ${
                                isDarkMode ? 'text-[#34d399]' : 'text-[#107c10]'
                              }`}
                            >
                              <UserIcon size={14} />
                            </div>
                            <div className="flex flex-col">
                              <span
                                className={`font-bold ${
                                  isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'
                                }`}
                              >
                                {u.fullName}
                              </span>
                              <span
                                className={`text-[11px] ${
                                  isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'
                                }`}
                              >
                                ID: {u.userId}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-1.5">
                          <span
                            className={`px-1.5 py-0.5 rounded-sm text-[11px] font-semibold border ${
                              u.role === 'Admin'
                                ? 'bg-[#fff1f0] text-[#cf1322] border-[#cf1322]/20'
                                : 'bg-[#e6f7ff] text-[#096dd9] border-[#096dd9]/20'
                            } whitespace-nowrap`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="p-1.5 text-center">
                          <button
                            onClick={() => handleEdit(u)}
                            className={`border rounded-sm px-2 py-1 text-xs font-medium flex items-center justify-center gap-1 transition-colors outline-none mx-auto whitespace-nowrap ${
                              isDarkMode
                                ? 'bg-[#1e293b] border-[#334155] text-white hover:bg-[#334155] hover:border-[#4ade80]'
                                : 'bg-white border-[#e1e8ed] text-[#2c3e50] hover:bg-[#f4f7f6] hover:text-[#107c10] hover:border-[#107c10]'
                            }`}
                            title="Manage Capabilities"
                          >
                            <Settings2 size={12} />
                            Matrix
                          </button>
                        </td>
                        <td className="p-1.5">
                          <div className="flex items-center justify-end gap-1 text-right whitespace-nowrap">
                            <button
                              onClick={() => openEditUserModal(u)}
                              className="p-1 text-[#3498db] hover:bg-[#ebf5ff] rounded-sm transition-colors"
                              title="Edit User Info"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => setIsDeletingUser(u)}
                              disabled={u.userId === 'admin' || u.role === 'Admin'}
                              className="p-1 text-[#e74c3c] hover:bg-[#fdefed] rounded-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Delete User"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                        {user?.role === 'Admin' && showAuditColumns && (
                          <>
                            <td
                              className={`p-1.5 border-b ${
                                isDarkMode
                                  ? 'border-[#1a2333] text-[#a0aec0]'
                                  : 'border-[#e1e8ed] text-[#7f8c8d]'
                              } whitespace-nowrap`}
                            >
                              {u.creatorDate ? new Date(u.creatorDate).toLocaleDateString() : '-'}
                            </td>
                            <td
                              className={`p-1.5 border-b ${
                                isDarkMode
                                  ? 'border-[#1a2333] text-[#a0aec0]'
                                  : 'border-[#e1e8ed] text-[#7f8c8d]'
                              } whitespace-nowrap`}
                            >
                              {u.creatorName || '-'}
                            </td>
                            <td
                              className={`p-1.5 border-b ${
                                isDarkMode
                                  ? 'border-[#1a2333] text-[#a0aec0]'
                                  : 'border-[#e1e8ed] text-[#7f8c8d]'
                              } whitespace-nowrap`}
                            >
                              {u.creatorUserId || '-'}
                            </td>
                            <td
                              className={`p-1.5 border-b ${
                                isDarkMode
                                  ? 'border-[#1a2333] text-[#a0aec0]'
                                  : 'border-[#e1e8ed] text-[#7f8c8d]'
                              } whitespace-nowrap`}
                            >
                              {u.updatorDate ? new Date(u.updatorDate).toLocaleDateString() : '-'}
                            </td>
                            <td
                              className={`p-1.5 border-b ${
                                isDarkMode
                                  ? 'border-[#1a2333] text-[#a0aec0]'
                                  : 'border-[#e1e8ed] text-[#7f8c8d]'
                              } whitespace-nowrap`}
                            >
                              {u.updatorName || '-'}
                            </td>
                            <td
                              className={`p-1.5 border-b ${
                                isDarkMode
                                  ? 'border-[#1a2333] text-[#a0aec0]'
                                  : 'border-[#e1e8ed] text-[#7f8c8d]'
                              } whitespace-nowrap`}
                            >
                              {u.updatorUserId || '-'}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {viewMode === 'roleMatrix' && (
          <motion.div
            key="role-matrix"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="flex flex-col gap-2 font-sans"
          >
            <div
              className={`${
                isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
              } p-2.5 rounded-sm border shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-2 transition-colors duration-300`}
            >
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`w-8 h-8 flex items-center justify-center transition-all duration-200 rounded-sm border ${
                    isDarkMode
                      ? 'text-[#94a3b8] bg-[#1a2333] border-[#334155] hover:bg-[#334155] hover:text-white'
                      : 'text-[#7f8c8d] bg-[#f4f7f6] border-[#e1e8ed] hover:bg-[#e1e8ed] hover:text-[#2c3e50]'
                  }`}
                  title="Back to Access Management"
                >
                  <ArrowLeft size={16} />
                </button>
                <div className="flex flex-col">
                  <h2
                    className={`text-sm font-extrabold tracking-tight flex items-center gap-1.5 ${
                      isDarkMode ? 'text-white' : 'text-[#2c3e50]'
                    }`}
                  >
                    <KeyRound size={15} className="text-sky-500" />
                    Role Wish Permission Matrix
                  </h2>
                  <p className={`text-xs ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>
                    Configure default role-wise module permissions used when adding or updating users.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* Role Switcher */}
                <div
                  className={`inline-flex p-0.5 rounded-sm border ${
                    isDarkMode ? 'bg-[#0a0e17] border-[#1a2333]' : 'bg-[#f4f7f6] border-[#e1e8ed]'
                  }`}
                >
                  {(['User', 'Admin'] as RoleName[]).map((roleName) => {
                    const active = activeRoleTab === roleName;
                    const roleCount = roleName === 'Admin' ? adminUsersCount : roleUsersCount;
                    return (
                      <button
                        key={roleName}
                        type="button"
                        onClick={() => handleSwitchRoleTab(roleName)}
                        className={`px-3 py-1 rounded-sm text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#107c10] text-white shadow-xs'
                            : isDarkMode
                              ? 'text-[#94a3b8] hover:text-white'
                              : 'text-[#64748b] hover:text-[#1e293b]'
                        }`}
                      >
                        {roleName} Role ({roleCount})
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleApplyRoleToExistingUsers}
                  disabled={applyingRoleSync}
                  className={`px-2.5 py-1.5 rounded-sm font-semibold text-xs border flex items-center gap-1.5 transition-colors ${
                    isDarkMode
                      ? 'bg-[#1a2333] border-[#334155] text-[#38bdf8] hover:bg-[#222b3b]'
                      : 'bg-[#f0f9ff] border-[#bae6fd] text-[#0369a1] hover:bg-[#e0f2fe]'
                  } disabled:opacity-50`}
                >
                  {applyingRoleSync ? <Loader2 size={14} className="animate-spin" /> : <Sliders size={14} />}
                  Sync Existing {activeRoleTab}s
                </button>

                <button
                  type="button"
                  onClick={handleSaveRoleMatrix}
                  className={`px-3.5 py-1.5 rounded-sm font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 transition-colors ${
                    isDarkMode
                      ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                      : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                  }`}
                >
                  <Check size={15} />
                  Save Role Permissions
                </button>
              </div>
            </div>

            {renderCapabilityMatrixTable(roleDraftPerms, (modId, action) =>
              setRoleDraftPerms((p) => ({
                ...p,
                [modId]: {
                  ...(p[modId] || { create: false, read: false, edit: false, delete: false }),
                  [action]: !p[modId]?.[action],
                },
              }))
            )}
          </motion.div>
        )}

        {viewMode === 'userMatrix' && editingUser && (
          <motion.div
            key="edit-permissions"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="flex flex-col gap-2 font-sans"
          >
            {/* Header controls */}
            <div
              className={`${
                isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
              } p-2.5 rounded-sm border shadow-md flex flex-col md:flex-row md:items-center justify-between gap-2 transition-colors duration-300`}
            >
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (isCreatingFromMatrix) {
                      setModalPerms(clonePermsMap(perms));
                      setModalPermsModified(true);
                      setUserForm({
                        isOpen: true,
                        mode: 'add',
                        user: draftUser || { role: 'User' },
                      });
                    }
                    setViewMode('list');
                    setEditingUser(null);
                    setIsCreatingFromMatrix(false);
                  }}
                  className={`w-8 h-8 flex items-center justify-center transition-all duration-200 rounded-sm border ${
                    isDarkMode
                      ? 'text-[#94a3b8] bg-[#1a2333] border-[#334155] hover:bg-[#334155] hover:text-white'
                      : 'text-[#7f8c8d] bg-[#f4f7f6] border-[#e1e8ed] hover:bg-[#e1e8ed] hover:text-[#2c3e50]'
                  }`}
                  title={isCreatingFromMatrix ? 'Back to Add User Popup' : 'Back to User List'}
                >
                  <ArrowLeft size={16} />
                </button>
                <div className="flex flex-col">
                  <h2
                    className={`text-sm font-extrabold tracking-tight ${
                      isDarkMode ? 'text-white' : 'text-[#2c3e50]'
                    }`}
                  >
                    Manage Capabilities
                  </h2>
                  <p
                    className={`text-xs ${
                      isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'
                    } flex flex-wrap items-center gap-1`}
                  >
                    {isCreatingFromMatrix ? 'Configuring new user matrix for' : 'Configuring matrix for'}
                    <span
                      className={`font-bold px-1.5 py-0.5 rounded-sm ${
                        isDarkMode ? 'bg-[#064e3b] text-[#4ade80]' : 'bg-[#ebf5eb] text-[#107c10]'
                      }`}
                    >
                      {editingUser.fullName}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSave}
                disabled={loading}
                className={`px-3.5 py-1.5 rounded-sm font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all duration-300 transform active:scale-95 ${
                  isDarkMode
                    ? 'bg-[#4ade80] text-[#064e3b] hover:bg-[#22c55e]'
                    : 'bg-[#107c10] text-white hover:bg-[#0c610c]'
                } disabled:opacity-50 disabled:cursor-not-allowed w-full md:w-auto`}
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                {isCreatingFromMatrix ? 'Save & Create User' : 'Save Configuration'}
              </button>
            </div>

            {renderCapabilityMatrixTable(perms, (modId, action) =>
              setPerms((p) => ({
                ...p,
                [modId]: {
                  ...(p[modId] || { create: false, read: false, edit: false, delete: false }),
                  [action]: !p[modId]?.[action],
                },
              }))
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add / Edit User Modal */}
      <AnimatePresence>
        {userForm.isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-2 bg-[#0a0e17]/60 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className={`${
                isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
              } rounded-sm shadow-xl w-full max-w-md overflow-hidden border`}
            >
              <div
                className={`flex items-center justify-between p-2.5 border-b ${
                  isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'
                }`}
              >
                <h3 className={`font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'} text-sm`}>
                  {userForm.mode === 'add' ? 'Add New User' : 'Edit User Information'}
                </h3>
                <button
                  type="button"
                  onClick={() => setUserForm({ isOpen: false, mode: 'add', user: {} })}
                  className={`${
                    isDarkMode ? 'text-[#a0aec0] hover:text-[#e2e8f0]' : 'text-[#7f8c8d] hover:text-[#2c3e50]'
                  } transition-colors`}
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-2.5 flex flex-col gap-2 max-h-[75vh] overflow-y-auto">
                {modalError && (
                  <div
                    className={`p-2 rounded-sm border text-[11px] flex items-center gap-1.5 ${
                      isDarkMode
                        ? 'bg-red-950/50 border-red-800/60 text-red-300'
                        : 'bg-red-50 border-red-200 text-red-700'
                    }`}
                  >
                    <AlertCircle size={13} className="shrink-0" />
                    <span>{modalError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label
                      className={`text-xs font-semibold ${
                        isDarkMode ? 'text-[#a0aec0]' : 'text-[#2c3e50]'
                      }`}
                    >
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={userForm.user.fullName || ''}
                      onChange={(e) =>
                        setUserForm((p) => ({ ...p, user: { ...p.user, fullName: e.target.value } }))
                      }
                      placeholder="E.g. John Doe"
                      className={`w-full p-1.5 border ${
                        isDarkMode
                          ? 'bg-[#111827] border-[#334155] text-[#e2e8f0]'
                          : 'border-[#e1e8ed] text-[#2c3e50]'
                      } rounded-sm text-xs focus:border-[#107c10] outline-none transition-colors`}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      className={`text-xs font-semibold ${
                        isDarkMode ? 'text-[#a0aec0]' : 'text-[#2c3e50]'
                      }`}
                    >
                      User ID (Login)
                    </label>
                    <input
                      type="text"
                      value={userForm.user.userId || ''}
                      onChange={(e) =>
                        setUserForm((p) => ({ ...p, user: { ...p.user, userId: e.target.value } }))
                      }
                      placeholder="E.g. JD001"
                      disabled={userForm.mode === 'edit'}
                      className={`w-full p-1.5 border rounded-sm text-xs focus:border-[#107c10] outline-none transition-colors ${
                        userForm.mode === 'edit'
                          ? isDarkMode
                            ? 'bg-[#1a2333] border-[#334155] text-[#a0aec0] cursor-not-allowed'
                            : 'border-[#e1e8ed] bg-[#f4f7f6] cursor-not-allowed'
                          : isDarkMode
                            ? 'bg-[#111827] border-[#334155] text-[#e2e8f0]'
                            : 'bg-white border-[#e1e8ed] text-[#2c3e50]'
                      }`}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    className={`text-xs font-semibold ${
                      isDarkMode ? 'text-[#a0aec0]' : 'text-[#2c3e50]'
                    }`}
                  >
                    Role Classification
                  </label>
                  <select
                    value={userForm.user.role || 'User'}
                    onChange={(e) => {
                      const nextRole = e.target.value as RoleName;
                      setUserForm((p) => ({ ...p, user: { ...p.user, role: nextRole } }));
                      if (userForm.mode === 'add') {
                        setModalPerms(clonePermsMap(rolePermsStore[nextRole]));
                        setModalPermsModified(false);
                      }
                    }}
                    className={`w-full p-1.5 border ${
                      isDarkMode
                        ? 'bg-[#111827] border-[#334155] text-[#e2e8f0]'
                        : 'border-[#e1e8ed] bg-white text-[#2c3e50]'
                    } rounded-sm text-xs focus:border-[#107c10] outline-none transition-colors`}
                  >
                    <option value="User">User</option>
                    <option value="Admin">Admin</option>
                  </select>
                </div>

                {/* Role Wish Permissions Preview & Capability Update Controls */}
                <div
                  className={`p-2 rounded-sm border ${
                    isDarkMode ? 'bg-[#0a0e17] border-[#1a2333]' : 'bg-[#fafbfc] border-[#e1e8ed]'
                  } flex flex-col gap-1.5`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div>
                      <div
                        className={`text-[11px] font-bold flex items-center gap-1 ${
                          isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'
                        }`}
                      >
                        <KeyRound size={12} className="text-[#107c10]" />
                        Role Wish Permissions ({userForm.user.role || 'User'})
                      </div>
                      <p className={`text-[10px] ${isDarkMode ? 'text-[#94a3b8]' : 'text-[#7f8c8d]'}`}>
                        Toggle capabilities below or open Manage Capabilities matrix.
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      {userForm.mode === 'edit' && (
                        <button
                          type="button"
                          onClick={() => {
                            const r = (userForm.user.role as RoleName) || 'User';
                            setModalPerms(clonePermsMap(rolePermsStore[r]));
                            setModalPermsModified(true);
                          }}
                          className={`px-1.5 py-1 rounded-sm border text-[10px] font-semibold transition-colors ${
                            isDarkMode
                              ? 'bg-[#1a2333] border-[#334155] text-[#cbd5e1] hover:bg-[#222b3b]'
                              : 'bg-white border-[#e1e8ed] text-[#475569] hover:bg-gray-100'
                          }`}
                        >
                          Apply {userForm.user.role || 'User'} Defaults
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleOpenMatrixFromModal}
                        className={`px-2 py-1 rounded-sm border text-[10px] font-bold flex items-center gap-1 transition-colors ${
                          isDarkMode
                            ? 'bg-[#1a2333] border-[#334155] text-[#4ade80] hover:bg-[#222b3b]'
                            : 'bg-[#ebf5eb] border-[#c3e6cb] text-[#107c10] hover:bg-[#d8edd8]'
                        }`}
                      >
                        <Settings2 size={11} />
                        Matrix &gt; Manage Capabilities
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1 pt-1 border-t border-gray-200 dark:border-[#1a2333]">
                    {modules.map((mod) => {
                      const ModIcon = mod.icon;
                      const mPerm = modalPerms[mod.id] || {
                        create: false,
                        read: false,
                        edit: false,
                        delete: false,
                      };
                      const actions: {
                        key: keyof PermsObj;
                        label: string;
                        activeClass: string;
                      }[] = [
                        { key: 'create', label: 'C', activeClass: 'bg-blue-600 border-blue-600 text-white' },
                        { key: 'read', label: 'R', activeClass: 'bg-[#107c10] border-[#107c10] text-white' },
                        { key: 'edit', label: 'E', activeClass: 'bg-amber-500 border-amber-500 text-white' },
                        { key: 'delete', label: 'D', activeClass: 'bg-red-600 border-red-600 text-white' },
                      ];

                      return (
                        <div
                          key={mod.id}
                          className={`flex items-center justify-between gap-2 px-1.5 py-1 rounded-sm border ${
                            isDarkMode
                              ? 'bg-[#0d121c] border-[#1a2333]'
                              : 'bg-white border-[#e1e8ed]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <ModIcon size={12} className="text-[#107c10] shrink-0" />
                            <span
                              className={`text-[11px] font-semibold truncate ${
                                isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'
                              }`}
                            >
                              {mod.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {actions.map((act) => {
                              const active = mPerm[act.key];
                              return (
                                <button
                                  key={act.key}
                                  type="button"
                                  onClick={() => toggleModalPerm(mod.id, act.key)}
                                  title={`${mod.title}: ${act.key}`}
                                  className={`w-6 h-5 rounded-sm border text-[10px] font-bold transition-colors ${
                                    active
                                      ? act.activeClass
                                      : isDarkMode
                                        ? 'bg-[#1a2333] border-[#334155] text-[#64748b] hover:text-[#cbd5e1]'
                                        : 'bg-[#f4f7f6] border-[#e1e8ed] text-[#94a3b8] hover:text-[#475569]'
                                  }`}
                                >
                                  {act.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div
                className={`p-2 border-t ${
                  isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'
                } flex justify-end gap-1.5`}
              >
                <button
                  type="button"
                  onClick={() => setUserForm({ isOpen: false, mode: 'add', user: {} })}
                  className={`px-2.5 py-1 border ${
                    isDarkMode
                      ? 'border-[#334155] text-[#a0aec0] hover:bg-[#1a2333]'
                      : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'
                  } rounded-sm font-medium text-xs transition-colors`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveUser}
                  disabled={crudLoading}
                  className="px-3 py-1 bg-[#107c10] text-white rounded-sm font-medium text-xs hover:bg-[#0c610c] flex items-center gap-1.5 transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {crudLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                  {userForm.mode === 'add' ? 'Create User' : 'Save Changes'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {isDeletingUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-2 bg-[#0a0e17]/60 backdrop-blur-[2px]"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className={`${
                isDarkMode ? 'bg-[#0d121c] border-[#1a2333]' : 'bg-white border-[#e1e8ed]'
              } rounded-sm shadow-xl w-full max-w-sm overflow-hidden border`}
            >
              <div className="p-3 flex flex-col items-center gap-2 text-center">
                <div
                  className={`w-9 h-9 rounded-sm ${
                    isDarkMode ? 'bg-[#450a0a] text-[#f87171]' : 'bg-[#fdefed] text-[#e74c3c]'
                  } flex items-center justify-center`}
                >
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h3
                    className={`font-bold ${isDarkMode ? 'text-[#e2e8f0]' : 'text-[#2c3e50]'} text-sm mb-1`}
                  >
                    Obliterate User?
                  </h3>
                  <p className={`text-xs ${isDarkMode ? 'text-[#a0aec0]' : 'text-[#7f8c8d]'}`}>
                    Are you sure you want to permanently delete <strong>{isDeletingUser.fullName}</strong>?
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <div
                className={`p-2 border-t ${
                  isDarkMode ? 'border-[#1a2333] bg-[#0a0e17]' : 'border-[#e1e8ed] bg-[#fafbfc]'
                } flex justify-end gap-1.5`}
              >
                <button
                  type="button"
                  onClick={() => setIsDeletingUser(null)}
                  className={`px-2.5 py-1 border ${
                    isDarkMode
                      ? 'border-[#334155] text-[#a0aec0] hover:bg-[#1a2333]'
                      : 'border-[#e1e8ed] text-[#7f8c8d] hover:bg-[#f4f7f6]'
                  } rounded-sm font-medium text-xs transition-colors flex-1`}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeleteUser}
                  disabled={crudLoading}
                  className="px-3 py-1 bg-[#e74c3c] text-white rounded-sm font-medium text-xs hover:bg-[#c0392b] flex items-center justify-center gap-1.5 transition-colors flex-1 disabled:opacity-70 disabled:cursor-not-allowed"
                >
                  {crudLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
