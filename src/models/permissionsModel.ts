import { execute, query } from "../db/pool";

export interface PermissionRow {
  permission_id: number;
  permission_code: string;
  description: string | null;
  is_active: number;
  created_at: string;
}

export const listPermissions = async (): Promise<PermissionRow[]> => {
  return query<PermissionRow[]>(
    "SELECT * FROM permissions ORDER BY permission_code"
  );
};

export const getPermissionById = async (
  permissionId: number
): Promise<PermissionRow | null> => {
  const rows = await query<PermissionRow[]>(
    "SELECT * FROM permissions WHERE permission_id = :permissionId",
    { permissionId }
  );
  return rows[0] || null;
};

export const getPermissionByCode = async (
  permissionCode: string
): Promise<PermissionRow | null> => {
  const rows = await query<PermissionRow[]>(
    "SELECT * FROM permissions WHERE permission_code = :permissionCode",
    { permissionCode }
  );
  return rows[0] || null;
};

export const createPermission = async (input: {
  permissionCode: string;
  description?: string | null;
  isActive?: boolean;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO permissions (permission_code, description, is_active)
     VALUES (:permissionCode, :description, :isActive)`,
    {
      permissionCode: input.permissionCode,
      description: input.description ?? null,
      isActive: input.isActive === false ? 0 : 1,
    }
  );
  return Number(result.insertId);
};

export const updatePermission = async (
  permissionId: number,
  input: { description?: string | null; isActive?: boolean }
): Promise<void> => {
  const fields: string[] = [];
  const params: Record<string, unknown> = { permissionId };

  if (input.description !== undefined) {
    fields.push("description = :description");
    params.description = input.description;
  }
  if (input.isActive !== undefined) {
    fields.push("is_active = :isActive");
    params.isActive = input.isActive ? 1 : 0;
  }

  if (fields.length === 0) {
    return;
  }

  await execute(
    `UPDATE permissions SET ${fields.join(", ")} WHERE permission_id = :permissionId`,
    params
  );
};
