import { execute, query } from "../db/pool";

export interface ChangeRequestRow {
  change_request_id: number;
  entity_type: string;
  entity_id: number | null;
  action_type: string;
  payload: string;
  status: string;
  submitted_by_employee_id: number;
  submitted_by_role_id: number;
  submitted_at: string;
  validated_by_employee_id: number | null;
  validated_by_role_id: number | null;
  validated_at: string | null;
  approved_by_employee_id: number | null;
  approved_by_role_id: number | null;
  approved_at: string | null;
  reason: string | null;
  validation_notes: string | null;
  approval_notes: string | null;
}

export const createChangeRequest = async (input: {
  entityType: string;
  entityId?: number | null;
  actionType: string;
  payload: Record<string, unknown>;
  status: string;
  submittedByEmployeeId: number;
  submittedByRoleId: number;
  reason?: string | null;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO change_requests
      (entity_type, entity_id, action_type, payload, status,
       submitted_by_employee_id, submitted_by_role_id, reason)
     VALUES
      (:entityType, :entityId, :actionType, :payload, :status,
       :submittedByEmployeeId, :submittedByRoleId, :reason)`,
    {
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      actionType: input.actionType,
      payload: JSON.stringify(input.payload),
      status: input.status,
      submittedByEmployeeId: input.submittedByEmployeeId,
      submittedByRoleId: input.submittedByRoleId,
      reason: input.reason ?? null,
    }
  );
  return Number(result.insertId);
};

export const getChangeRequestById = async (
  changeRequestId: number
): Promise<ChangeRequestRow | null> => {
  const rows = await query<ChangeRequestRow[]>(
    "SELECT * FROM change_requests WHERE change_request_id = :changeRequestId",
    { changeRequestId }
  );
  return rows[0] || null;
};

export const listChangeRequests = async (
  status?: string
): Promise<ChangeRequestRow[]> => {
  if (status) {
    return query<ChangeRequestRow[]>(
      "SELECT * FROM change_requests WHERE status = :status ORDER BY change_request_id DESC",
      { status }
    );
  }
  return query<ChangeRequestRow[]>(
    "SELECT * FROM change_requests ORDER BY change_request_id DESC"
  );
};

export const setValidated = async (input: {
  changeRequestId: number;
  status: string;
  validatedByEmployeeId: number;
  validatedByRoleId: number;
  validationNotes?: string | null;
}): Promise<void> => {
  await execute(
    `UPDATE change_requests
     SET status = :status,
         validated_by_employee_id = :validatedByEmployeeId,
         validated_by_role_id = :validatedByRoleId,
         validated_at = CURRENT_TIMESTAMP,
         validation_notes = :validationNotes
     WHERE change_request_id = :changeRequestId`,
    {
      changeRequestId: input.changeRequestId,
      status: input.status,
      validatedByEmployeeId: input.validatedByEmployeeId,
      validatedByRoleId: input.validatedByRoleId,
      validationNotes: input.validationNotes ?? null,
    }
  );
};

export const setApproved = async (input: {
  changeRequestId: number;
  status: string;
  approvedByEmployeeId: number;
  approvedByRoleId: number;
  approvalNotes?: string | null;
}): Promise<void> => {
  await execute(
    `UPDATE change_requests
     SET status = :status,
         approved_by_employee_id = :approvedByEmployeeId,
         approved_by_role_id = :approvedByRoleId,
         approved_at = CURRENT_TIMESTAMP,
         approval_notes = :approvalNotes
     WHERE change_request_id = :changeRequestId`,
    {
      changeRequestId: input.changeRequestId,
      status: input.status,
      approvedByEmployeeId: input.approvedByEmployeeId,
      approvedByRoleId: input.approvedByRoleId,
      approvalNotes: input.approvalNotes ?? null,
    }
  );
};

export const setRejected = async (input: {
  changeRequestId: number;
  status: string;
  approvalNotes?: string | null;
}): Promise<void> => {
  await execute(
    `UPDATE change_requests
     SET status = :status, approval_notes = :approvalNotes
     WHERE change_request_id = :changeRequestId`,
    {
      changeRequestId: input.changeRequestId,
      status: input.status,
      approvalNotes: input.approvalNotes ?? null,
    }
  );
};

export const setEntityId = async (input: {
  changeRequestId: number;
  entityId: number;
}): Promise<void> => {
  await execute(
    `UPDATE change_requests
     SET entity_id = :entityId
     WHERE change_request_id = :changeRequestId`,
    {
      changeRequestId: input.changeRequestId,
      entityId: input.entityId,
    }
  );
};
