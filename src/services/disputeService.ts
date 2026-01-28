import {
  createDispute,
  getDisputeById,
  listDisputes,
  resolveDispute,
} from "../models/disputesModel";
import { AuthContext } from "../types/auth";
import { PermissionCodes } from "../types/permissions";
import { DisputeStatus } from "../types/status";
import { auditLog } from "./auditService";
import { assertHigherRoleOrTopPeer } from "./hierarchyService";
import { badRequest, forbidden, notFound } from "../utils/errors";

const requirePermission = (context: AuthContext, permission: string) => {
  if (!context.permissions.includes(permission)) {
    throw forbidden("Missing permission");
  }
};

export const raiseDispute = async (input: {
  context: AuthContext;
  targetType: string;
  targetId: number;
  reason: string;
}): Promise<number> => {
  requirePermission(input.context, PermissionCodes.RAISE_DISPUTE);
  if (!input.targetType || !input.targetId || !input.reason) {
    throw badRequest("targetType, targetId, and reason are required");
  }

  const disputeId = await createDispute({
    targetType: input.targetType,
    targetId: input.targetId,
    status: DisputeStatus.OPEN,
    reason: input.reason,
    raisedByEmployeeId: input.context.employeeId,
    raisedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "dispute_raised",
    targetType: "dispute",
    targetId: disputeId,
    afterState: { status: DisputeStatus.OPEN },
  });

  return disputeId;
};

export const resolveDisputeRecord = async (input: {
  context: AuthContext;
  disputeId: number;
  resolutionNotes?: string | null;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.RESOLVE_DISPUTE);
  const dispute = await getDisputeById(input.disputeId);
  if (!dispute) {
    throw notFound("Dispute not found");
  }
  if (dispute.raised_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot resolve own dispute");
  }

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: dispute.raised_by_role_id,
    targetEmployeeId: dispute.raised_by_employee_id,
  });

  await resolveDispute({
    disputeId: input.disputeId,
    status: DisputeStatus.RESOLVED,
    resolvedByEmployeeId: input.context.employeeId,
    resolvedByRoleId: input.context.roleId,
    resolutionNotes: input.resolutionNotes ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "dispute_resolved",
    targetType: "dispute",
    targetId: input.disputeId,
    afterState: { status: DisputeStatus.RESOLVED },
  });
};

export const rejectDisputeRecord = async (input: {
  context: AuthContext;
  disputeId: number;
  resolutionNotes?: string | null;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.RESOLVE_DISPUTE);
  const dispute = await getDisputeById(input.disputeId);
  if (!dispute) {
    throw notFound("Dispute not found");
  }
  if (dispute.raised_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot reject own dispute");
  }

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: dispute.raised_by_role_id,
    targetEmployeeId: dispute.raised_by_employee_id,
  });

  await resolveDispute({
    disputeId: input.disputeId,
    status: DisputeStatus.REJECTED,
    resolvedByEmployeeId: input.context.employeeId,
    resolvedByRoleId: input.context.roleId,
    resolutionNotes: input.resolutionNotes ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "dispute_rejected",
    targetType: "dispute",
    targetId: input.disputeId,
    afterState: { status: DisputeStatus.REJECTED },
  });
};

export const listDisputeRecords = async (input: {
  context: AuthContext;
  status?: string;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_DISPUTES);
  return listDisputes(input.status);
};
