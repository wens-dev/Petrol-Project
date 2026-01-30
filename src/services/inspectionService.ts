import {
  createInspection,
  getInspectionById,
  listInspections,
  setInspectionApproved,
  setInspectionValidated,
} from "../models/inspectionsModel";
import { getStationById } from "../models/stationsModel";
import { AuthContext } from "../types/auth";
import { PermissionCodes } from "../types/permissions";
import { ChangeRequestStatus } from "../types/status";
import { badRequest, forbidden, notFound } from "../utils/errors";
import { auditLog } from "./auditService";
import { assertHigherRoleOrTopPeer } from "./hierarchyService";
import { assertStatusTransition } from "./statusService";
import { updateStationFromInspection } from "./stationService";

const requirePermission = (context: AuthContext, permission: string) => {
  if (!context.permissions.includes(permission)) {
    throw forbidden("Missing permission");
  }
};

export const submitInspection = async (input: {
  context: AuthContext;
  stationId: number;
  fuelLevel: number;
  notes?: string | null;
}): Promise<number> => {
  requirePermission(input.context, PermissionCodes.SUBMIT_INSPECTION);
  const station = await getStationById(input.stationId);
  if (!station || station.is_active === 0) {
    throw notFound("Station not found");
  }
  if (input.fuelLevel < 0 || input.fuelLevel > station.max_capacity) {
    throw badRequest("fuel_level is out of bounds");
  }

  const inspectionId = await createInspection({
    stationId: input.stationId,
    inspectorEmployeeId: input.context.employeeId,
    inspectorRoleId: input.context.roleId,
    fuelLevel: input.fuelLevel,
    notes: input.notes ?? null,
    status: ChangeRequestStatus.SUBMITTED,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "inspection_submitted",
    targetType: "inspection",
    targetId: inspectionId,
    afterState: {
      station_id: input.stationId,
      status: ChangeRequestStatus.SUBMITTED,
    },
  });

  return inspectionId;
};

export const validateInspection = async (input: {
  context: AuthContext;
  inspectionId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.VALIDATE_INSPECTION);
  const inspection = await getInspectionById(input.inspectionId);
  if (!inspection) {
    throw notFound("Inspection not found");
  }
  if (inspection.inspector_employee_id === input.context.employeeId) {
    throw forbidden("Cannot validate own inspection");
  }
  assertStatusTransition(inspection.status, ChangeRequestStatus.VALIDATED);

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: inspection.inspector_role_id,
    targetEmployeeId: inspection.inspector_employee_id,
  });

  await setInspectionValidated({
    inspectionId: input.inspectionId,
    status: ChangeRequestStatus.VALIDATED,
    validatedByEmployeeId: input.context.employeeId,
    validatedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "inspection_validated",
    targetType: "inspection",
    targetId: input.inspectionId,
    afterState: { status: ChangeRequestStatus.VALIDATED },
  });
};

export const approveInspection = async (input: {
  context: AuthContext;
  inspectionId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.APPROVE_INSPECTION);
  const inspection = await getInspectionById(input.inspectionId);
  if (!inspection) {
    throw notFound("Inspection not found");
  }
  if (inspection.inspector_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve own inspection");
  }
  if (inspection.validated_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve an inspection you validated");
  }
  if (!inspection.validated_by_employee_id || !inspection.validated_by_role_id) {
    throw badRequest("Inspection must be validated before approval");
  }

  assertStatusTransition(inspection.status, ChangeRequestStatus.APPROVED);

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: inspection.validated_by_role_id,
    targetEmployeeId: inspection.validated_by_employee_id,
  });

  await setInspectionApproved({
    inspectionId: input.inspectionId,
    status: ChangeRequestStatus.APPROVED,
    approvedByEmployeeId: input.context.employeeId,
    approvedByRoleId: input.context.roleId,
  });

  const refreshed = await getInspectionById(input.inspectionId);
  if (!refreshed || !refreshed.approved_at) {
    throw badRequest("Approved inspection record missing approval timestamp");
  }

  const stationBefore = await getStationById(refreshed.station_id);
  if (!stationBefore) {
    throw notFound("Station not found");
  }

  await updateStationFromInspection({
    stationId: refreshed.station_id,
    inspectionId: refreshed.inspection_id,
    fuelLevel: refreshed.fuel_level,
    approvedAt: refreshed.approved_at,
    inspectorEmployeeId: refreshed.inspector_employee_id,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "station_snapshot_updated",
    targetType: "station",
    targetId: refreshed.station_id,
    beforeState: {
      last_approved_inspection_id: stationBefore.last_approved_inspection_id,
      last_approved_inspection_at: stationBefore.last_approved_inspection_at,
      last_approved_fuel_level: stationBefore.last_approved_fuel_level,
      last_approved_inspector_id: stationBefore.last_approved_inspector_id,
    },
    afterState: {
      last_approved_inspection_id: refreshed.inspection_id,
      last_approved_inspection_at: refreshed.approved_at,
      last_approved_fuel_level: refreshed.fuel_level,
      last_approved_inspector_id: refreshed.inspector_employee_id,
    },
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "inspection_approved",
    targetType: "inspection",
    targetId: input.inspectionId,
    afterState: { status: ChangeRequestStatus.APPROVED },
  });
};

export const listInspectionRecords = async (input: {
  context: AuthContext;
  stationId?: number;
  status?: string;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_INSPECTIONS);
  return listInspections({
    stationId: input.stationId,
    status: input.status,
  });
};
