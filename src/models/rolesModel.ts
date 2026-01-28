import { execute, query } from "../db/pool";

export interface RoleRow {
  role_id: number;
  role_name: string;
  hierarchy_level: number;
  is_immutable: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export const listRoles = async (): Promise<RoleRow[]> => {
  return query<RoleRow[]>("SELECT * FROM roles ORDER BY hierarchy_level");
};

export const getRoleById = async (roleId: number): Promise<RoleRow | null> => {
  const rows = await query<RoleRow[]>(
    "SELECT * FROM roles WHERE role_id = :roleId",
    { roleId }
  );
  return rows[0] || null;
};

export const getHighestRoleLevel = async (): Promise<number> => {
  const rows = await query<{ max_level: number }[]>(
    "SELECT MAX(hierarchy_level) as max_level FROM roles WHERE is_active = 1"
  );
  return rows[0]?.max_level ?? 0;
};

export const createRole = async (input: {
  roleName: string;
  hierarchyLevel: number;
  isImmutable?: boolean;
  isActive?: boolean;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO roles (role_name, hierarchy_level, is_immutable, is_active)
     VALUES (:roleName, :hierarchyLevel, :isImmutable, :isActive)`,
    {
      roleName: input.roleName,
      hierarchyLevel: input.hierarchyLevel,
      isImmutable: input.isImmutable ? 1 : 0,
      isActive: input.isActive === false ? 0 : 1,
    }
  );
  return Number(result.insertId);
};

export const updateRole = async (
  roleId: number,
  input: {
    roleName?: string;
    hierarchyLevel?: number;
    isActive?: boolean;
  }
): Promise<void> => {
  const fields: string[] = [];
  const params: Record<string, unknown> = { roleId };

  if (input.roleName !== undefined) {
    fields.push("role_name = :roleName");
    params.roleName = input.roleName;
  }
  if (input.hierarchyLevel !== undefined) {
    fields.push("hierarchy_level = :hierarchyLevel");
    params.hierarchyLevel = input.hierarchyLevel;
  }
  if (input.isActive !== undefined) {
    fields.push("is_active = :isActive");
    params.isActive = input.isActive ? 1 : 0;
  }

  if (fields.length === 0) {
    return;
  }

  await execute(
    `UPDATE roles SET ${fields.join(", ")} WHERE role_id = :roleId`,
    params
  );
};
