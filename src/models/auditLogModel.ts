import { execute, query } from "../db/pool";

export interface AuditLogRow {
  audit_id: number;
  actor_employee_id: number;
  actor_role_id: number;
  action_type: string;
  target_type: string;
  target_id: number | null;
  before_state: string | null;
  after_state: string | null;
  notes: string | null;
  created_at: string;
}

export const createAuditLog = async (input: {
  actorEmployeeId: number;
  actorRoleId: number;
  actionType: string;
  targetType: string;
  targetId?: number | null;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  notes?: string | null;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO audit_logs
     (actor_employee_id, actor_role_id, action_type, target_type, target_id, before_state, after_state, notes)
     VALUES
     (:actorEmployeeId, :actorRoleId, :actionType, :targetType, :targetId, :beforeState, :afterState, :notes)`,
    {
      actorEmployeeId: input.actorEmployeeId,
      actorRoleId: input.actorRoleId,
      actionType: input.actionType,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      beforeState: input.beforeState ? JSON.stringify(input.beforeState) : null,
      afterState: input.afterState ? JSON.stringify(input.afterState) : null,
      notes: input.notes ?? null,
    }
  );
  return Number(result.insertId);
};

export const listAuditLogs = async (): Promise<AuditLogRow[]> => {
  return query<AuditLogRow[]>(
    "SELECT * FROM audit_logs ORDER BY audit_id DESC"
  );
};
