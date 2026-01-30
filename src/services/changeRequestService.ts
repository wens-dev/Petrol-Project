import {
  ChangeRequestRow,
  createChangeRequest,
  getChangeRequestById,
  listChangeRequests,
  setApproved,
  setEntityId,
  setRejected,
  setValidated,
} from "../models/changeRequestsModel";
import { AuthContext } from "../types/auth";
import {
  ChangeRequestAction,
  ChangeRequestEntity,
} from "../types/changeRequest";
import { PermissionCodes } from "../types/permissions";
import { ChangeRequestStatus } from "../types/status";
import { auditLog } from "./auditService";
import { applyEmployeeChange } from "./employeeService";
import { assertHigherRoleOrTopPeer } from "./hierarchyService";
import { getHighestRoleLevel } from "../models/rolesModel";
import { applyPermissionChange } from "./permissionAdminService";
import { applyRoleAssignmentChange } from "./roleAssignmentService";
import { applyRoleChange } from "./roleService";
import { applyRolePermissionChange } from "./rolePermissionService";
import { applyStationChange } from "./stationService";
import { assertStatusTransition } from "./statusService";
import { badRequest, forbidden, notFound } from "../utils/errors";

const permissionMap: Record<
  ChangeRequestEntity,
  { submit: string; validate: string; approve: string }
> = {
  [ChangeRequestEntity.EMPLOYEE]: {
    submit: PermissionCodes.SUBMIT_EMPLOYEE_CHANGE,
    validate: PermissionCodes.VALIDATE_EMPLOYEE_CHANGE,
    approve: PermissionCodes.APPROVE_EMPLOYEE_CHANGE,
  },
  [ChangeRequestEntity.ROLE]: {
    submit: PermissionCodes.SUBMIT_ROLE_CHANGE,
    validate: PermissionCodes.VALIDATE_ROLE_CHANGE,
    approve: PermissionCodes.APPROVE_ROLE_CHANGE,
  },
  [ChangeRequestEntity.PERMISSION]: {
    submit: PermissionCodes.SUBMIT_PERMISSION_CHANGE,
    validate: PermissionCodes.VALIDATE_PERMISSION_CHANGE,
    approve: PermissionCodes.APPROVE_PERMISSION_CHANGE,
  },
  [ChangeRequestEntity.STATION]: {
    submit: PermissionCodes.SUBMIT_STATION_CHANGE,
    validate: PermissionCodes.VALIDATE_STATION_CHANGE,
    approve: PermissionCodes.APPROVE_STATION_CHANGE,
  },
  [ChangeRequestEntity.ROLE_ASSIGNMENT]: {
    submit: PermissionCodes.SUBMIT_ROLE_ASSIGNMENT_CHANGE,
    validate: PermissionCodes.VALIDATE_ROLE_ASSIGNMENT_CHANGE,
    approve: PermissionCodes.APPROVE_ROLE_ASSIGNMENT_CHANGE,
  },
  [ChangeRequestEntity.ROLE_PERMISSION]: {
    submit: PermissionCodes.SUBMIT_ROLE_PERMISSION_CHANGE,
    validate: PermissionCodes.VALIDATE_ROLE_PERMISSION_CHANGE,
    approve: PermissionCodes.APPROVE_ROLE_PERMISSION_CHANGE,
  },
};

const allowedActions: Record<ChangeRequestEntity, string[]> = {
  [ChangeRequestEntity.EMPLOYEE]: [
    ChangeRequestAction.CREATE,
    ChangeRequestAction.UPDATE,
    ChangeRequestAction.DEACTIVATE,
  ],
  [ChangeRequestEntity.ROLE]: [
    ChangeRequestAction.CREATE,
    ChangeRequestAction.UPDATE,
    ChangeRequestAction.DEACTIVATE,
  ],
  [ChangeRequestEntity.PERMISSION]: [
    ChangeRequestAction.CREATE,
    ChangeRequestAction.UPDATE,
    ChangeRequestAction.DEACTIVATE,
  ],
  [ChangeRequestEntity.STATION]: [
    ChangeRequestAction.CREATE,
    ChangeRequestAction.UPDATE,
    ChangeRequestAction.DEACTIVATE,
  ],
  [ChangeRequestEntity.ROLE_ASSIGNMENT]: [
    ChangeRequestAction.ASSIGN,
    ChangeRequestAction.REVOKE,
  ],
  [ChangeRequestEntity.ROLE_PERMISSION]: [
    ChangeRequestAction.ASSIGN,
    ChangeRequestAction.REVOKE,
  ],
};

const requirePermission = (context: AuthContext, permission: string) => {
  if (!context.permissions.includes(permission)) {
    throw forbidden("Missing permission");
  }
};

const requireActionAllowed = (
  entityType: ChangeRequestEntity,
  actionType: string
) => {
  const allowed = allowedActions[entityType];
  if (!allowed.includes(actionType)) {
    throw badRequest("Unsupported action for entity type");
  }
};

export const submitChangeRequest = async (input: {
  context: AuthContext;
  entityType: ChangeRequestEntity;
  entityId?: number | null;
  actionType: string;
  payload: Record<string, unknown>;
  reason?: string | null;
}): Promise<number> => {
  requirePermission(input.context, permissionMap[input.entityType].submit);
  requireActionAllowed(input.entityType, input.actionType);

  if (input.entityType === ChangeRequestEntity.EMPLOYEE) {
    if (
      (input.actionType === ChangeRequestAction.UPDATE ||
        input.actionType === ChangeRequestAction.DEACTIVATE) &&
      input.entityId === input.context.employeeId
    ) {
      throw forbidden("Employees cannot edit themselves");
    }
    const highestLevel = await getHighestRoleLevel();
    const managerLevel = highestLevel - 1;
    if (managerLevel <= 0) {
      throw badRequest("Invalid hierarchy configuration");
    }
    if (input.context.roleLevel !== managerLevel) {
      throw forbidden("Employee changes must be submitted by a manager");
    }
  }

  const changeRequestId = await createChangeRequest({
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    actionType: input.actionType,
    payload: input.payload,
    status: ChangeRequestStatus.SUBMITTED,
    submittedByEmployeeId: input.context.employeeId,
    submittedByRoleId: input.context.roleId,
    reason: input.reason ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "change_request_submitted",
    targetType: "change_request",
    targetId: changeRequestId,
    afterState: {
      entity_type: input.entityType,
      action_type: input.actionType,
      status: ChangeRequestStatus.SUBMITTED,
    },
  });

  return changeRequestId;
};

export const validateChangeRequest = async (input: {
  context: AuthContext;
  changeRequestId: number;
  validationNotes?: string | null;
}): Promise<void> => {
  const changeRequest = await getChangeRequestById(input.changeRequestId);
  if (!changeRequest) {
    throw notFound("Change request not found");
  }
  requirePermission(
    input.context,
    permissionMap[changeRequest.entity_type as ChangeRequestEntity].validate
  );

  if (changeRequest.submitted_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot validate own submission");
  }
  if (
    changeRequest.entity_type === ChangeRequestEntity.EMPLOYEE &&
    changeRequest.entity_id === input.context.employeeId
  ) {
    throw forbidden("Employees cannot validate changes to themselves");
  }

  assertStatusTransition(changeRequest.status, ChangeRequestStatus.VALIDATED);

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: changeRequest.submitted_by_role_id,
    targetEmployeeId: changeRequest.submitted_by_employee_id,
  });

  if (changeRequest.entity_type === ChangeRequestEntity.EMPLOYEE) {
    const highestLevel = await getHighestRoleLevel();
    if (input.context.roleLevel !== highestLevel) {
      throw forbidden("Employee changes must be validated by the owner");
    }
  }

  await setValidated({
    changeRequestId: input.changeRequestId,
    status: ChangeRequestStatus.VALIDATED,
    validatedByEmployeeId: input.context.employeeId,
    validatedByRoleId: input.context.roleId,
    validationNotes: input.validationNotes ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "change_request_validated",
    targetType: "change_request",
    targetId: input.changeRequestId,
    afterState: { status: ChangeRequestStatus.VALIDATED },
  });
};

const applyChangeRequest = async (input: {
  context: AuthContext;
  changeRequest: ChangeRequestRow;
}): Promise<number | null> => {
  const payload = JSON.parse(input.changeRequest.payload || "{}") as Record<
    string,
    unknown
  >;

  switch (input.changeRequest.entity_type) {
    case ChangeRequestEntity.EMPLOYEE:
      return applyEmployeeChange({
        actionType: input.changeRequest.action_type,
        entityId: input.changeRequest.entity_id ?? undefined,
        payload,
      });
    case ChangeRequestEntity.ROLE:
      return applyRoleChange({
        actionType: input.changeRequest.action_type,
        entityId: input.changeRequest.entity_id ?? undefined,
        payload,
      });
    case ChangeRequestEntity.PERMISSION:
      return applyPermissionChange({
        actionType: input.changeRequest.action_type,
        entityId: input.changeRequest.entity_id ?? undefined,
        payload,
      });
    case ChangeRequestEntity.STATION:
      return applyStationChange({
        actionType: input.changeRequest.action_type,
        entityId: input.changeRequest.entity_id ?? undefined,
        payload,
      });
    case ChangeRequestEntity.ROLE_ASSIGNMENT:
      return applyRoleAssignmentChange({
        actionType: input.changeRequest.action_type,
        entityId: input.changeRequest.entity_id ?? undefined,
        payload,
        actorEmployeeId: input.context.employeeId,
      });
    case ChangeRequestEntity.ROLE_PERMISSION:
      return applyRolePermissionChange({
        actionType: input.changeRequest.action_type,
        entityId: input.changeRequest.entity_id ?? undefined,
        payload,
        actorRoleId: input.context.roleId,
        actorEmployeeId: input.context.employeeId,
      });
    default:
      throw badRequest("Unsupported entity type");
  }
};

export const approveChangeRequest = async (input: {
  context: AuthContext;
  changeRequestId: number;
  approvalNotes?: string | null;
}): Promise<void> => {
  const changeRequest = await getChangeRequestById(input.changeRequestId);
  if (!changeRequest) {
    throw notFound("Change request not found");
  }

  requirePermission(
    input.context,
    permissionMap[changeRequest.entity_type as ChangeRequestEntity].approve
  );

  if (changeRequest.submitted_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve own submission");
  }

  if (changeRequest.validated_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve a request you validated");
  }
  if (
    changeRequest.entity_type === ChangeRequestEntity.EMPLOYEE &&
    changeRequest.entity_id === input.context.employeeId
  ) {
    throw forbidden("Employees cannot approve changes to themselves");
  }

  assertStatusTransition(changeRequest.status, ChangeRequestStatus.APPROVED);

  if (!changeRequest.validated_by_role_id || !changeRequest.validated_by_employee_id) {
    throw badRequest("Change request must be validated before approval");
  }

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: changeRequest.validated_by_role_id,
    targetEmployeeId: changeRequest.validated_by_employee_id,
  });

  if (changeRequest.entity_type === ChangeRequestEntity.EMPLOYEE) {
    const highestLevel = await getHighestRoleLevel();
    if (input.context.roleLevel !== highestLevel) {
      throw forbidden("Employee changes must be approved by the owner");
    }
  }

  const entityId = await applyChangeRequest({
    context: input.context,
    changeRequest,
  });

  if (entityId && !changeRequest.entity_id) {
    await setEntityId({
      changeRequestId: changeRequest.change_request_id,
      entityId,
    });
  }

  await setApproved({
    changeRequestId: input.changeRequestId,
    status: ChangeRequestStatus.APPROVED,
    approvedByEmployeeId: input.context.employeeId,
    approvedByRoleId: input.context.roleId,
    approvalNotes: input.approvalNotes ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "change_request_approved",
    targetType: "change_request",
    targetId: input.changeRequestId,
    afterState: { status: ChangeRequestStatus.APPROVED },
  });
};

export const rejectChangeRequest = async (input: {
  context: AuthContext;
  changeRequestId: number;
  approvalNotes?: string | null;
}): Promise<void> => {
  const changeRequest = await getChangeRequestById(input.changeRequestId);
  if (!changeRequest) {
    throw notFound("Change request not found");
  }

  requirePermission(
    input.context,
    permissionMap[changeRequest.entity_type as ChangeRequestEntity].approve
  );

  if (changeRequest.submitted_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot reject own submission");
  }

  assertStatusTransition(changeRequest.status, ChangeRequestStatus.REJECTED);

  await setRejected({
    changeRequestId: input.changeRequestId,
    status: ChangeRequestStatus.REJECTED,
    approvalNotes: input.approvalNotes ?? null,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "change_request_rejected",
    targetType: "change_request",
    targetId: input.changeRequestId,
    afterState: { status: ChangeRequestStatus.REJECTED },
  });
};

export const listRequests = async (input: {
  context: AuthContext;
  status?: string;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_CHANGE_REQUESTS);
  return listChangeRequests(input.status);
};
