import { getPayrollBatchById } from "../models/payrollBatchesModel";
import { getPayrollItemById } from "../models/payrollItemsModel";
import {
  createPayment,
  getPaymentByItemId,
  listPayments,
} from "../models/paymentsModel";
import { AuthContext } from "../types/auth";
import { PermissionCodes } from "../types/permissions";
import { PayrollItemStatus } from "../types/payroll";
import { ChangeRequestStatus } from "../types/status";
import { auditLog } from "./auditService";
import { badRequest, forbidden, notFound, conflict } from "../utils/errors";

const requirePermission = (context: AuthContext, permission: string) => {
  if (!context.permissions.includes(permission)) {
    throw forbidden("Missing permission");
  }
};

export const recordPayment = async (input: {
  context: AuthContext;
  payrollItemId: number;
  amount: number;
  notes?: string | null;
}): Promise<number> => {
  requirePermission(input.context, PermissionCodes.RECORD_PAYMENT);
  if (input.amount <= 0) {
    throw badRequest("amount must be greater than 0");
  }

  const item = await getPayrollItemById(input.payrollItemId);
  if (!item) {
    throw notFound("Payroll item not found");
  }
  if (item.status !== PayrollItemStatus.APPROVED) {
    throw badRequest("Payroll item must be approved before payment");
  }
  const batch = await getPayrollBatchById(item.payroll_batch_id);
  if (!batch || batch.status !== ChangeRequestStatus.APPROVED) {
    throw badRequest("Payroll batch must be approved before payment");
  }

  const existingPayment = await getPaymentByItemId(item.payroll_item_id);
  if (existingPayment) {
    throw conflict("Payment already recorded for payroll item");
  }

  const paymentId = await createPayment({
    payrollItemId: item.payroll_item_id,
    amount: input.amount,
    paidByEmployeeId: input.context.employeeId,
    paidByRoleId: input.context.roleId,
    notes: input.notes ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "payment_recorded",
    targetType: "payment",
    targetId: paymentId,
    afterState: { payroll_item_id: item.payroll_item_id, amount: input.amount },
    notes: input.notes ?? null,
  });

  return paymentId;
};

export const listPaymentRecords = async (input: {
  context: AuthContext;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_PAYROLL);
  return listPayments();
};
