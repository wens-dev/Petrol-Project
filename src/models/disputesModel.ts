import { execute, query } from "../db/pool";

export interface DisputeRow {
  dispute_id: number;
  target_type: string;
  target_id: number;
  status: string;
  reason: string;
  raised_by_employee_id: number;
  raised_by_role_id: number;
  raised_at: string;
  resolved_by_employee_id: number | null;
  resolved_by_role_id: number | null;
  resolved_at: string | null;
  resolution_notes: string | null;
}

export const createDispute = async (input: {
  targetType: string;
  targetId: number;
  status: string;
  reason: string;
  raisedByEmployeeId: number;
  raisedByRoleId: number;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO disputes
     (target_type, target_id, status, reason, raised_by_employee_id, raised_by_role_id)
     VALUES
     (:targetType, :targetId, :status, :reason, :raisedByEmployeeId, :raisedByRoleId)`,
    input
  );
  return Number(result.insertId);
};

export const getDisputeById = async (
  disputeId: number
): Promise<DisputeRow | null> => {
  const rows = await query<DisputeRow[]>(
    "SELECT * FROM disputes WHERE dispute_id = :disputeId",
    { disputeId }
  );
  return rows[0] || null;
};

export const listDisputes = async (
  status?: string
): Promise<DisputeRow[]> => {
  if (status) {
    return query<DisputeRow[]>(
      "SELECT * FROM disputes WHERE status = :status ORDER BY dispute_id DESC",
      { status }
    );
  }
  return query<DisputeRow[]>(
    "SELECT * FROM disputes ORDER BY dispute_id DESC"
  );
};

export const resolveDispute = async (input: {
  disputeId: number;
  status: string;
  resolvedByEmployeeId: number;
  resolvedByRoleId: number;
  resolutionNotes?: string | null;
}): Promise<void> => {
  await execute(
    `UPDATE disputes
     SET status = :status,
         resolved_by_employee_id = :resolvedByEmployeeId,
         resolved_by_role_id = :resolvedByRoleId,
         resolved_at = CURRENT_TIMESTAMP,
         resolution_notes = :resolutionNotes
     WHERE dispute_id = :disputeId`,
    {
      disputeId: input.disputeId,
      status: input.status,
      resolvedByEmployeeId: input.resolvedByEmployeeId,
      resolvedByRoleId: input.resolvedByRoleId,
      resolutionNotes: input.resolutionNotes ?? null,
    }
  );
};
