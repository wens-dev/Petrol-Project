import { execute, query } from "../db/pool";

export interface RoleAssignmentRow {
  assignment_id: number;
  employee_id: number;
  role_id: number;
  assigned_by_employee_id: number;
  assigned_at: string;
  revoked_at: string | null;
  is_active: number;
}

export const listRoleAssignments = async (
  employeeId?: number
): Promise<RoleAssignmentRow[]> => {
  if (employeeId) {
    return query<RoleAssignmentRow[]>(
      "SELECT * FROM employee_role_assignments WHERE employee_id = :employeeId ORDER BY assignment_id",
      { employeeId }
    );
  }
  return query<RoleAssignmentRow[]>(
    "SELECT * FROM employee_role_assignments ORDER BY assignment_id"
  );
};

export const getActiveRoleAssignment = async (
  employeeId: number
): Promise<RoleAssignmentRow | null> => {
  const rows = await query<RoleAssignmentRow[]>(
    `SELECT * FROM employee_role_assignments
     WHERE employee_id = :employeeId AND is_active = 1`,
    { employeeId }
  );
  return rows[0] || null;
};

export const createRoleAssignment = async (input: {
  employeeId: number;
  roleId: number;
  assignedByEmployeeId: number;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO employee_role_assignments
     (employee_id, role_id, assigned_by_employee_id)
     VALUES (:employeeId, :roleId, :assignedByEmployeeId)`,
    input
  );
  return Number(result.insertId);
};

export const revokeRoleAssignment = async (
  assignmentId: number
): Promise<void> => {
  await execute(
    `UPDATE employee_role_assignments
     SET is_active = 0, revoked_at = CURRENT_TIMESTAMP
     WHERE assignment_id = :assignmentId`,
    { assignmentId }
  );
};
