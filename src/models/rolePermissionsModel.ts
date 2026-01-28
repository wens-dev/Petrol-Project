import { execute, query } from "../db/pool";

export interface RolePermissionRow {
  role_permission_id: number;
  role_id: number;
  permission_id: number;
  assigned_by_employee_id: number;
  assigned_at: string;
  revoked_at: string | null;
  is_active: number;
}

export const listRolePermissions = async (
  roleId?: number
): Promise<RolePermissionRow[]> => {
  if (roleId) {
    return query<RolePermissionRow[]>(
      "SELECT * FROM role_permissions WHERE role_id = :roleId ORDER BY role_permission_id",
      { roleId }
    );
  }
  return query<RolePermissionRow[]>(
    "SELECT * FROM role_permissions ORDER BY role_permission_id"
  );
};

export const getActivePermissionCodesForRole = async (
  roleId: number
): Promise<string[]> => {
  const rows = await query<{ permission_code: string }[]>(
    `SELECT p.permission_code
     FROM role_permissions rp
     JOIN permissions p ON p.permission_id = rp.permission_id
     WHERE rp.role_id = :roleId AND rp.is_active = 1 AND p.is_active = 1`,
    { roleId }
  );
  return rows.map((row) => row.permission_code);
};

export const addRolePermission = async (input: {
  roleId: number;
  permissionId: number;
  assignedByEmployeeId: number;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO role_permissions (role_id, permission_id, assigned_by_employee_id)
     VALUES (:roleId, :permissionId, :assignedByEmployeeId)`,
    input
  );
  return Number(result.insertId);
};

export const revokeRolePermission = async (
  rolePermissionId: number
): Promise<void> => {
  await execute(
    `UPDATE role_permissions
     SET is_active = 0, revoked_at = CURRENT_TIMESTAMP
     WHERE role_permission_id = :rolePermissionId`,
    { rolePermissionId }
  );
};

export const findActiveRolePermission = async (
  roleId: number,
  permissionId: number
): Promise<RolePermissionRow | null> => {
  const rows = await query<RolePermissionRow[]>(
    `SELECT * FROM role_permissions
     WHERE role_id = :roleId AND permission_id = :permissionId AND is_active = 1`,
    { roleId, permissionId }
  );
  return rows[0] || null;
};
