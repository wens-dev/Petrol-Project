import { PoolConnection, ResultSetHeader } from "mysql2/promise";
import { execute, query } from "../db/pool";

export interface PayrollBatchRow {
  payroll_batch_id: number;
  period_start: string;
  period_end: string;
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
}

const executeWith = async (
  connection: PoolConnection | null,
  sql: string,
  params?: Record<string, unknown>
): Promise<ResultSetHeader> => {
  if (connection) {
    const [result] = await connection.execute(sql, params);
    return result as ResultSetHeader;
  }
  return execute(sql, params);
};

export const createPayrollBatch = async (
  input: {
    periodStart: string;
    periodEnd: string;
    status: string;
    submittedByEmployeeId: number;
    submittedByRoleId: number;
  },
  connection?: PoolConnection | null
): Promise<number> => {
  const result = await executeWith(
    connection ?? null,
    `INSERT INTO payroll_batches
      (period_start, period_end, status, submitted_by_employee_id, submitted_by_role_id)
     VALUES
      (:periodStart, :periodEnd, :status, :submittedByEmployeeId, :submittedByRoleId)`,
    input
  );
  return Number(result.insertId);
};

export const getPayrollBatchById = async (
  payrollBatchId: number
): Promise<PayrollBatchRow | null> => {
  const rows = await query<PayrollBatchRow[]>(
    "SELECT * FROM payroll_batches WHERE payroll_batch_id = :payrollBatchId",
    { payrollBatchId }
  );
  return rows[0] || null;
};

export const listPayrollBatches = async (
  status?: string
): Promise<PayrollBatchRow[]> => {
  if (status) {
    return query<PayrollBatchRow[]>(
      "SELECT * FROM payroll_batches WHERE status = :status ORDER BY payroll_batch_id DESC",
      { status }
    );
  }
  return query<PayrollBatchRow[]>(
    "SELECT * FROM payroll_batches ORDER BY payroll_batch_id DESC"
  );
};

export const setPayrollBatchValidated = async (input: {
  payrollBatchId: number;
  status: string;
  validatedByEmployeeId: number;
  validatedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE payroll_batches
     SET status = :status,
         validated_by_employee_id = :validatedByEmployeeId,
         validated_by_role_id = :validatedByRoleId,
         validated_at = CURRENT_TIMESTAMP
     WHERE payroll_batch_id = :payrollBatchId`,
    {
      payrollBatchId: input.payrollBatchId,
      status: input.status,
      validatedByEmployeeId: input.validatedByEmployeeId,
      validatedByRoleId: input.validatedByRoleId,
    }
  );
};

export const setPayrollBatchApproved = async (input: {
  payrollBatchId: number;
  status: string;
  approvedByEmployeeId: number;
  approvedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE payroll_batches
     SET status = :status,
         approved_by_employee_id = :approvedByEmployeeId,
         approved_by_role_id = :approvedByRoleId,
         approved_at = CURRENT_TIMESTAMP
     WHERE payroll_batch_id = :payrollBatchId`,
    {
      payrollBatchId: input.payrollBatchId,
      status: input.status,
      approvedByEmployeeId: input.approvedByEmployeeId,
      approvedByRoleId: input.approvedByRoleId,
    }
  );
};
