import { withTransaction } from "../db/pool";
import { getInspectionById } from "../models/inspectionsModel";
import { getRouteCompletionById } from "../models/routeCompletionsModel";
import {
  createPayrollBatch,
  getPayrollBatchById,
  listPayrollBatches,
  setPayrollBatchApproved,
  setPayrollBatchValidated,
} from "../models/payrollBatchesModel";
import {
  createPayrollItem,
  getPayrollItemById,
  getPayrollItemBySource,
  listPayrollItems,
  setPayrollItemsApproved,
  voidPayrollItem,
} from "../models/payrollItemsModel";
import { getHighestRoleLevel } from "../models/rolesModel";
import { getRouteById } from "../models/routesModel";
import { AuthContext } from "../types/auth";
import { PermissionCodes } from "../types/permissions";
import { PayrollItemStatus, PayrollSourceType } from "../types/payroll";
import { ChangeRequestStatus } from "../types/status";
import { auditLog } from "./auditService";
import { assertStatusTransition } from "./statusService";
import { badRequest, forbidden, notFound, conflict } from "../utils/errors";

const requirePermission = (context: AuthContext, permission: string) => {
  if (!context.permissions.includes(permission)) {
    throw forbidden("Missing permission");
  }
};

const getHierarchyLevels = async (): Promise<{
  ownerLevel: number;
  managerLevel: number;
  dispatcherLevel: number;
}> => {
  const ownerLevel = await getHighestRoleLevel();
  const managerLevel = ownerLevel - 1;
  const dispatcherLevel = ownerLevel - 2;
  if (dispatcherLevel <= 0) {
    throw badRequest("Invalid hierarchy configuration");
  }
  return { ownerLevel, managerLevel, dispatcherLevel };
};

const ensureRoleLevel = async (
  context: AuthContext,
  expectedLevel: number,
  message: string
) => {
  if (context.roleLevel !== expectedLevel) {
    throw forbidden(message);
  }
};

export const submitPayrollBatch = async (input: {
  context: AuthContext;
  periodStart: string;
  periodEnd: string;
  inspectionIds: number[];
  routeCompletionIds: number[];
}): Promise<number> => {
  requirePermission(input.context, PermissionCodes.SUBMIT_PAYROLL_BATCH);
  const { dispatcherLevel } = await getHierarchyLevels();
  await ensureRoleLevel(
    input.context,
    dispatcherLevel,
    "Payroll batches must be submitted by a dispatcher"
  );

  if (!input.periodStart || !input.periodEnd) {
    throw badRequest("periodStart and periodEnd are required");
  }

  const inspectionIds = Array.isArray(input.inspectionIds)
    ? input.inspectionIds
    : [];
  const routeCompletionIds = Array.isArray(input.routeCompletionIds)
    ? input.routeCompletionIds
    : [];

  if (inspectionIds.length === 0 && routeCompletionIds.length === 0) {
    throw badRequest("At least one source is required");
  }

  const inspectionItems: {
    sourceId: number;
    employeeId: number;
    amount: number | null;
  }[] = [];

  for (const inspectionId of inspectionIds) {
    const inspection = await getInspectionById(inspectionId);
    if (!inspection) {
      throw notFound("Inspection not found");
    }
    if (inspection.status !== ChangeRequestStatus.APPROVED) {
      throw badRequest("Inspection is not approved");
    }
    const existing = await getPayrollItemBySource({
      sourceType: PayrollSourceType.INSPECTION,
      sourceId: inspectionId,
    });
    if (existing) {
      throw conflict("Payroll item already exists for inspection");
    }
    inspectionItems.push({
      sourceId: inspectionId,
      employeeId: inspection.inspector_employee_id,
      amount: null,
    });
  }

  const completionItems: {
    sourceId: number;
    employeeId: number;
    amount: number | null;
  }[] = [];

  for (const completionId of routeCompletionIds) {
    const completion = await getRouteCompletionById(completionId);
    if (!completion) {
      throw notFound("Route completion not found");
    }
    if (completion.status !== ChangeRequestStatus.APPROVED) {
      throw badRequest("Route completion is not approved");
    }
    const existing = await getPayrollItemBySource({
      sourceType: PayrollSourceType.ROUTE_COMPLETION,
      sourceId: completionId,
    });
    if (existing) {
      throw conflict("Payroll item already exists for route completion");
    }
    const route = await getRouteById(completion.route_id);
    if (!route) {
      throw notFound("Route not found for completion");
    }
    completionItems.push({
      sourceId: completionId,
      employeeId: completion.driver_employee_id,
      amount: route.payment_amount,
    });
  }

  const payrollBatchId = await withTransaction(async (connection) => {
    const batchId = await createPayrollBatch(
      {
        periodStart: input.periodStart,
        periodEnd: input.periodEnd,
        status: ChangeRequestStatus.SUBMITTED,
        submittedByEmployeeId: input.context.employeeId,
        submittedByRoleId: input.context.roleId,
      },
      connection
    );

    for (const item of inspectionItems) {
      await createPayrollItem(
        {
          payrollBatchId: batchId,
          sourceType: PayrollSourceType.INSPECTION,
          sourceId: item.sourceId,
          employeeId: item.employeeId,
          amount: item.amount,
          status: PayrollItemStatus.PENDING,
        },
        connection
      );
    }

    for (const item of completionItems) {
      await createPayrollItem(
        {
          payrollBatchId: batchId,
          sourceType: PayrollSourceType.ROUTE_COMPLETION,
          sourceId: item.sourceId,
          employeeId: item.employeeId,
          amount: item.amount,
          status: PayrollItemStatus.PENDING,
        },
        connection
      );
    }

    return batchId;
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "payroll_batch_submitted",
    targetType: "payroll_batch",
    targetId: payrollBatchId,
    afterState: {
      status: ChangeRequestStatus.SUBMITTED,
      period_start: input.periodStart,
      period_end: input.periodEnd,
    },
  });

  return payrollBatchId;
};

export const validatePayrollBatch = async (input: {
  context: AuthContext;
  payrollBatchId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.VALIDATE_PAYROLL_BATCH);
  const { managerLevel } = await getHierarchyLevels();
  await ensureRoleLevel(
    input.context,
    managerLevel,
    "Payroll batches must be validated by a manager"
  );

  const batch = await getPayrollBatchById(input.payrollBatchId);
  if (!batch) {
    throw notFound("Payroll batch not found");
  }
  if (batch.submitted_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot validate own payroll batch");
  }
  assertStatusTransition(batch.status, ChangeRequestStatus.VALIDATED);

  await setPayrollBatchValidated({
    payrollBatchId: input.payrollBatchId,
    status: ChangeRequestStatus.VALIDATED,
    validatedByEmployeeId: input.context.employeeId,
    validatedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "payroll_batch_validated",
    targetType: "payroll_batch",
    targetId: input.payrollBatchId,
    afterState: { status: ChangeRequestStatus.VALIDATED },
  });
};

export const approvePayrollBatch = async (input: {
  context: AuthContext;
  payrollBatchId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.APPROVE_PAYROLL_BATCH);
  const { ownerLevel } = await getHierarchyLevels();
  await ensureRoleLevel(
    input.context,
    ownerLevel,
    "Payroll batches must be approved by the owner"
  );

  const batch = await getPayrollBatchById(input.payrollBatchId);
  if (!batch) {
    throw notFound("Payroll batch not found");
  }
  if (batch.submitted_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve own payroll batch");
  }
  if (batch.validated_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve a payroll batch you validated");
  }
  if (batch.status !== ChangeRequestStatus.VALIDATED) {
    throw badRequest("Payroll batch must be validated before approval");
  }

  await setPayrollBatchApproved({
    payrollBatchId: input.payrollBatchId,
    status: ChangeRequestStatus.APPROVED,
    approvedByEmployeeId: input.context.employeeId,
    approvedByRoleId: input.context.roleId,
  });

  await setPayrollItemsApproved({
    payrollBatchId: input.payrollBatchId,
    status: PayrollItemStatus.APPROVED,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "payroll_batch_approved",
    targetType: "payroll_batch",
    targetId: input.payrollBatchId,
    afterState: { status: ChangeRequestStatus.APPROVED },
  });
};

export const listPayrollBatchesRecords = async (input: {
  context: AuthContext;
  status?: string;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_PAYROLL);
  return listPayrollBatches(input.status);
};

export const getPayrollBatchRecord = async (input: {
  context: AuthContext;
  payrollBatchId: number;
}): Promise<unknown> => {
  requirePermission(input.context, PermissionCodes.VIEW_PAYROLL);
  const batch = await getPayrollBatchById(input.payrollBatchId);
  if (!batch) {
    throw notFound("Payroll batch not found");
  }
  const items = await listPayrollItems({ payrollBatchId: batch.payroll_batch_id });
  return { ...batch, items };
};

export const listPayrollItemRecords = async (input: {
  context: AuthContext;
  payrollBatchId?: number;
  status?: string;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_PAYROLL);
  return listPayrollItems({
    payrollBatchId: input.payrollBatchId,
    status: input.status,
  });
};

export const getPayrollItemRecord = async (input: {
  context: AuthContext;
  payrollItemId: number;
}): Promise<unknown> => {
  requirePermission(input.context, PermissionCodes.VIEW_PAYROLL);
  const item = await getPayrollItemById(input.payrollItemId);
  if (!item) {
    throw notFound("Payroll item not found");
  }
  return item;
};

export const voidPayrollItemRecord = async (input: {
  context: AuthContext;
  payrollItemId: number;
  voidReason?: string | null;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.VOID_PAYROLL_ITEM);
  const { ownerLevel } = await getHierarchyLevels();
  await ensureRoleLevel(
    input.context,
    ownerLevel,
    "Payroll items can only be voided by the owner"
  );
  const item = await getPayrollItemById(input.payrollItemId);
  if (!item) {
    throw notFound("Payroll item not found");
  }
  if (item.status !== PayrollItemStatus.APPROVED) {
    throw badRequest("Only approved payroll items can be voided");
  }
  const batch = await getPayrollBatchById(item.payroll_batch_id);
  if (!batch || batch.status !== ChangeRequestStatus.APPROVED) {
    throw badRequest("Payroll batch must be approved before voiding items");
  }
  await voidPayrollItem({
    payrollItemId: item.payroll_item_id,
    status: PayrollItemStatus.VOIDED,
    voidedByEmployeeId: input.context.employeeId,
    voidedByRoleId: input.context.roleId,
    voidReason: input.voidReason ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "payroll_item_voided",
    targetType: "payroll_item",
    targetId: item.payroll_item_id,
    afterState: { status: PayrollItemStatus.VOIDED },
    notes: input.voidReason ?? null,
  });
};
