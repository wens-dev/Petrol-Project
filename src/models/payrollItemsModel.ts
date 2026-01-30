import { PoolConnection, ResultSetHeader } from "mysql2/promise";
import { execute, query } from "../db/pool";

export interface PayrollItemRow {
  payroll_item_id: number;
  payroll_batch_id: number;
  source_type: string;
  source_id: number;
  employee_id: number;
  amount: number | null;
  status: string;
  created_at: string;
  voided_by_employee_id: number | null;
  voided_by_role_id: number | null;
  voided_at: string | null;
  void_reason: string | null;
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

export const createPayrollItem = async (
  input: {
    payrollBatchId: number;
    sourceType: string;
    sourceId: number;
    employeeId: number;
    amount?: number | null;
    status: string;
  },
  connection?: PoolConnection | null
): Promise<number> => {
  const result = await executeWith(
    connection ?? null,
    `INSERT INTO payroll_items
      (payroll_batch_id, source_type, source_id, employee_id, amount, status)
     VALUES
      (:payrollBatchId, :sourceType, :sourceId, :employeeId, :amount, :status)`,
    {
      payrollBatchId: input.payrollBatchId,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      employeeId: input.employeeId,
      amount: input.amount ?? null,
      status: input.status,
    }
  );
  return Number(result.insertId);
};

export const getPayrollItemById = async (
  payrollItemId: number
): Promise<PayrollItemRow | null> => {
  const rows = await query<PayrollItemRow[]>(
    "SELECT * FROM payroll_items WHERE payroll_item_id = :payrollItemId",
    { payrollItemId }
  );
  return rows[0] || null;
};

export const getPayrollItemBySource = async (input: {
  sourceType: string;
  sourceId: number;
}): Promise<PayrollItemRow | null> => {
  const rows = await query<PayrollItemRow[]>(
    `SELECT * FROM payroll_items
     WHERE source_type = :sourceType AND source_id = :sourceId`,
    input
  );
  return rows[0] || null;
};

export const listPayrollItems = async (filters?: {
  payrollBatchId?: number;
  status?: string;
}): Promise<PayrollItemRow[]> => {
  const conditions: string[] = [];
  const params: Record<string, unknown> = {};
  if (filters?.payrollBatchId !== undefined) {
    conditions.push("payroll_batch_id = :payrollBatchId");
    params.payrollBatchId = filters.payrollBatchId;
  }
  if (filters?.status) {
    conditions.push("status = :status");
    params.status = filters.status;
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return query<PayrollItemRow[]>(
    `SELECT * FROM payroll_items ${whereClause} ORDER BY payroll_item_id DESC`,
    params
  );
};

export const setPayrollItemsApproved = async (input: {
  payrollBatchId: number;
  status: string;
}): Promise<void> => {
  await execute(
    `UPDATE payroll_items
     SET status = :status
     WHERE payroll_batch_id = :payrollBatchId`,
    input
  );
};

export const voidPayrollItem = async (input: {
  payrollItemId: number;
  status: string;
  voidedByEmployeeId: number;
  voidedByRoleId: number;
  voidReason?: string | null;
}): Promise<void> => {
  await execute(
    `UPDATE payroll_items
     SET status = :status,
         voided_by_employee_id = :voidedByEmployeeId,
         voided_by_role_id = :voidedByRoleId,
         voided_at = CURRENT_TIMESTAMP,
         void_reason = :voidReason
     WHERE payroll_item_id = :payrollItemId`,
    {
      payrollItemId: input.payrollItemId,
      status: input.status,
      voidedByEmployeeId: input.voidedByEmployeeId,
      voidedByRoleId: input.voidedByRoleId,
      voidReason: input.voidReason ?? null,
    }
  );
};
