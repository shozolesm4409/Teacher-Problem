import { User } from '../types';
import { hasModulePerm } from './permissions';

export type PermsObj = {
  create: boolean;
  read: boolean;
  edit: boolean;
  delete: boolean;
};

export type RoleName = 'Admin' | 'User';
export type PermsMap = Record<string, PermsObj>;
export type RolePermsStore = Record<RoleName, PermsMap>;

export const MODULE_IDS = [
  'dashboard',
  'entry',
  'records',
  'matrix',
  'report',
  'comments',
  'access',
  'database',
  'dailyMill',
] as const;

const ROLE_PERMS_STORAGE_KEY = 'sheetSync_rolePermissions';

export function getDefaultRolePermissions(): RolePermsStore {
  return {
    Admin: {
      dashboard: { create: true, read: true, edit: true, delete: true },
      entry: { create: true, read: true, edit: true, delete: true },
      records: { create: true, read: true, edit: true, delete: true },
      matrix: { create: true, read: true, edit: true, delete: true },
      report: { create: true, read: true, edit: true, delete: true },
      comments: { create: true, read: true, edit: true, delete: true },
      access: { create: true, read: true, edit: true, delete: true },
      database: { create: true, read: true, edit: true, delete: true },
      dailyMill: { create: true, read: true, edit: true, delete: true },
    },
    User: {
      dashboard: { create: false, read: true, edit: false, delete: false },
      entry: { create: true, read: true, edit: false, delete: false },
      records: { create: false, read: true, edit: false, delete: false },
      matrix: { create: false, read: true, edit: false, delete: false },
      report: { create: false, read: true, edit: false, delete: false },
      comments: { create: false, read: false, edit: false, delete: false },
      access: { create: false, read: false, edit: false, delete: false },
      database: { create: false, read: false, edit: false, delete: false },
      dailyMill: { create: true, read: true, edit: true, delete: false },
    },
  };
}

export function clonePermsMap(map: PermsMap): PermsMap {
  const next: PermsMap = {};
  MODULE_IDS.forEach((id) => {
    const src = map[id] || { create: false, read: false, edit: false, delete: false };
    next[id] = {
      create: Boolean(src.create),
      read: Boolean(src.read),
      edit: Boolean(src.edit),
      delete: Boolean(src.delete),
    };
  });
  return next;
}

export function getRolePermissionsMap(): RolePermsStore {
  const defaults = getDefaultRolePermissions();
  try {
    const raw = localStorage.getItem(ROLE_PERMS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      Admin: clonePermsMap({ ...defaults.Admin, ...(parsed?.Admin || {}) }),
      User: clonePermsMap({ ...defaults.User, ...(parsed?.User || {}) }),
    };
  } catch {
    return defaults;
  }
}

export function saveRolePermissionsMap(store: RolePermsStore): void {
  try {
    localStorage.setItem(ROLE_PERMS_STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.warn('Could not save role permissions to localStorage:', e);
  }
}

export function permsMapToString(perms: PermsMap): string {
  const tokens: string[] = [];
  MODULE_IDS.forEach((mod) => {
    const actions = perms[mod];
    if (!actions) return;
    if (actions.create) tokens.push(`${mod}:create`);
    if (actions.read) tokens.push(`${mod}:read`);
    if (actions.edit) tokens.push(`${mod}:edit`);
    if (actions.delete) tokens.push(`${mod}:delete`);
  });
  return tokens.join(', ');
}

export function userToPermsMap(targetUser: User): PermsMap {
  const result: PermsMap = {};
  MODULE_IDS.forEach((mod) => {
    result[mod] = {
      create: hasModulePerm(targetUser, mod, 'create'),
      read: hasModulePerm(targetUser, mod, 'read'),
      edit: hasModulePerm(targetUser, mod, 'edit'),
      delete: hasModulePerm(targetUser, mod, 'delete'),
    };
  });
  return result;
}
