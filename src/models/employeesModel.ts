import { execute, query } from "../db/pool";

export interface EmployeeRow {
  employee_id: number;
  full_name: string;
  call_sign: string | null;
  rank_title: string | null;
  pay_type: string | null;
  status: string;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export const listEmployees = async (): Promise<EmployeeRow[]> => {
  return query<EmployeeRow[]>("SELECT * FROM employees ORDER BY employee_id");
};

export const getEmployeeById = async (
  employeeId: number
): Promise<EmployeeRow | null> => {
  const rows = await query<EmployeeRow[]>(
    "SELECT * FROM employees WHERE employee_id = :employeeId",
    { employeeId }
  );
  return rows[0] || null;
};

export const createEmployee = async (input: {
  fullName: string;
  callSign?: string | null;
  rankTitle?: string | null;
  payType?: string | null;
  status?: string;
  internalNotes?: string | null;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO employees
      (full_name, call_sign, rank_title, pay_type, status, internal_notes)
     VALUES
      (:fullName, :callSign, :rankTitle, :payType, :status, :internalNotes)`,
    {
      fullName: input.fullName,
      callSign: input.callSign ?? null,
      rankTitle: input.rankTitle ?? null,
      payType: input.payType ?? null,
      status: input.status ?? "active",
      internalNotes: input.internalNotes ?? null,
    }
  );
  return Number(result.insertId);
};

export const updateEmployee = async (
  employeeId: number,
  input: {
    fullName?: string;
    callSign?: string | null;
    rankTitle?: string | null;
    payType?: string | null;
    status?: string;
    internalNotes?: string | null;
  }
): Promise<void> => {
  const fields: string[] = [];
  const params: Record<string, unknown> = { employeeId };

  if (input.fullName !== undefined) {
    fields.push("full_name = :fullName");
    params.fullName = input.fullName;
  }
  if (input.callSign !== undefined) {
    fields.push("call_sign = :callSign");
    params.callSign = input.callSign;
  }
  if (input.rankTitle !== undefined) {
    fields.push("rank_title = :rankTitle");
    params.rankTitle = input.rankTitle;
  }
  if (input.payType !== undefined) {
    fields.push("pay_type = :payType");
    params.payType = input.payType;
  }
  if (input.status !== undefined) {
    fields.push("status = :status");
    params.status = input.status;
  }
  if (input.internalNotes !== undefined) {
    fields.push("internal_notes = :internalNotes");
    params.internalNotes = input.internalNotes;
  }

  if (fields.length === 0) {
    return;
  }

  await execute(
    `UPDATE employees SET ${fields.join(", ")} WHERE employee_id = :employeeId`,
    params
  );
};
