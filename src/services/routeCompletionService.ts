import {
  createRouteCompletion,
  getRouteCompletionById,
  listRouteCompletions,
  setRouteCompletionApproved,
  setRouteCompletionValidated,
} from "../models/routeCompletionsModel";
import { getRouteById } from "../models/routesModel";
import { AuthContext } from "../types/auth";
import { PermissionCodes } from "../types/permissions";
import { ChangeRequestStatus } from "../types/status";
import { auditLog } from "./auditService";
import { assertHigherRoleOrTopPeer } from "./hierarchyService";
import { assertStatusTransition } from "./statusService";
import { badRequest, forbidden, notFound } from "../utils/errors";

const requirePermission = (context: AuthContext, permission: string) => {
  if (!context.permissions.includes(permission)) {
    throw forbidden("Missing permission");
  }
};

export const submitRouteCompletion = async (input: {
  context: AuthContext;
  routeId: number;
  completionNotes?: string | null;
}): Promise<number> => {
  requirePermission(input.context, PermissionCodes.SUBMIT_ROUTE_COMPLETION);
  const route = await getRouteById(input.routeId);
  if (!route) {
    throw notFound("Route not found");
  }
  if (route.status !== ChangeRequestStatus.APPROVED) {
    throw badRequest("Route is not approved for completion");
  }
  if (route.assigned_driver_employee_id !== input.context.employeeId) {
    throw forbidden("Driver not assigned to this route");
  }

  const existing = await listRouteCompletions({
    routeId: input.routeId,
  });
  if (existing.length > 0) {
    throw badRequest("Route completion already submitted");
  }

  const completionId = await createRouteCompletion({
    routeId: route.route_id,
    driverEmployeeId: input.context.employeeId,
    driverRoleId: input.context.roleId,
    completionNotes: input.completionNotes ?? null,
    status: ChangeRequestStatus.SUBMITTED,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "route_completion_submitted",
    targetType: "route_completion",
    targetId: completionId,
    afterState: {
      status: ChangeRequestStatus.SUBMITTED,
      route_id: route.route_id,
    },
  });

  return completionId;
};

export const validateRouteCompletion = async (input: {
  context: AuthContext;
  routeCompletionId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.VALIDATE_ROUTE_COMPLETION);
  const completion = await getRouteCompletionById(input.routeCompletionId);
  if (!completion) {
    throw notFound("Route completion not found");
  }
  if (completion.driver_employee_id === input.context.employeeId) {
    throw forbidden("Cannot validate own route completion");
  }
  assertStatusTransition(completion.status, ChangeRequestStatus.VALIDATED);

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: completion.driver_role_id,
    targetEmployeeId: completion.driver_employee_id,
  });

  await setRouteCompletionValidated({
    routeCompletionId: input.routeCompletionId,
    status: ChangeRequestStatus.VALIDATED,
    validatedByEmployeeId: input.context.employeeId,
    validatedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "route_completion_validated",
    targetType: "route_completion",
    targetId: input.routeCompletionId,
    afterState: { status: ChangeRequestStatus.VALIDATED },
  });
};

export const approveRouteCompletion = async (input: {
  context: AuthContext;
  routeCompletionId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.APPROVE_ROUTE_COMPLETION);
  const completion = await getRouteCompletionById(input.routeCompletionId);
  if (!completion) {
    throw notFound("Route completion not found");
  }
  if (completion.driver_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve own route completion");
  }
  if (completion.validated_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve a route completion you validated");
  }
  if (!completion.validated_by_employee_id || !completion.validated_by_role_id) {
    throw badRequest("Route completion must be validated before approval");
  }

  assertStatusTransition(completion.status, ChangeRequestStatus.APPROVED);

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: completion.validated_by_role_id,
    targetEmployeeId: completion.validated_by_employee_id,
  });

  await setRouteCompletionApproved({
    routeCompletionId: input.routeCompletionId,
    status: ChangeRequestStatus.APPROVED,
    approvedByEmployeeId: input.context.employeeId,
    approvedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "route_completion_approved",
    targetType: "route_completion",
    targetId: input.routeCompletionId,
    afterState: { status: ChangeRequestStatus.APPROVED },
  });
};

export const listRouteCompletionRecords = async (input: {
  context: AuthContext;
  routeId?: number;
  status?: string;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_ROUTE_COMPLETIONS);
  return listRouteCompletions({
    routeId: input.routeId,
    status: input.status,
  });
};

export const getRouteCompletionRecord = async (input: {
  context: AuthContext;
  routeCompletionId: number;
}): Promise<unknown> => {
  requirePermission(input.context, PermissionCodes.VIEW_ROUTE_COMPLETIONS);
  const completion = await getRouteCompletionById(input.routeCompletionId);
  if (!completion) {
    throw notFound("Route completion not found");
  }
  return completion;
};
