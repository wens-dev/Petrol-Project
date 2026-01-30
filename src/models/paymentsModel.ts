import { execute, query } from "../db/pool";

export interface PaymentRow {
  payment_id: number;
  payroll_item_id: number;
  amount: number;
  paid_by_employee_id: number;
  paid_by_role_id: number;
  paid_at: string;
  notes: string | null;
}

export const createPayment = async (input: {
  payrollItemId: number;
  amount: number;
  paidByEmployeeId: number;
  paidByRoleId: number;
  notes?: string | null;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO payments
      (payroll_item_id, amount, paid_by_employee_id, paid_by_role_id, notes)
     VALUES
      (:payrollItemId, :amount, :paidByEmployeeId, :paidByRoleId, :notes)`,
    {
      payrollItemId: input.payrollItemId,
      amount: input.amount,
      paidByEmployeeId: input.paidByEmployeeId,
      paidByRoleId: input.paidByRoleId,
      notes: input.notes ?? null,
    }
  );
  return Number(result.insertId);
};

export const getPaymentById = async (
  paymentId: number
): Promise<PaymentRow | null> => {
  const rows = await query<PaymentRow[]>(
    "SELECT * FROM payments WHERE payment_id = :paymentId",
    { paymentId }
  );
  return rows[0] || null;
};

export const getPaymentByItemId = async (
  payrollItemId: number
): Promise<PaymentRow | null> => {
  const rows = await query<PaymentRow[]>(
    "SELECT * FROM payments WHERE payroll_item_id = :payrollItemId",
    { payrollItemId }
  );
  return rows[0] || null;
};

export const listPayments = async (): Promise<PaymentRow[]> => {
  return query<PaymentRow[]>("SELECT * FROM payments ORDER BY payment_id DESC");
};
