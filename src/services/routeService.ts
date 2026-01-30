import {
  createRoute,
  getRouteById,
  listRoutes,
  setRouteApproved,
  setRouteValidated,
} from "../models/routesModel";
import {
  createRouteStation,
  listRouteStations,
} from "../models/routeStationsModel";
import { getEmployeeById } from "../models/employeesModel";
import { getStationById } from "../models/stationsModel";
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

export const submitRoutePlan = async (input: {
  context: AuthContext;
  assignedDriverEmployeeId: number;
  stationIds: number[];
  plannedFuelAmount: number;
  paymentAmount: number;
  notes?: string | null;
}): Promise<number> => {
  requirePermission(input.context, PermissionCodes.SUBMIT_ROUTE_PLAN);
  if (!Array.isArray(input.stationIds) || input.stationIds.length === 0) {
    throw badRequest("stationIds is required");
  }
  if (input.plannedFuelAmount < 0 || input.paymentAmount < 0) {
    throw badRequest("Amounts must be non-negative");
  }
  const driver = await getEmployeeById(input.assignedDriverEmployeeId);
  if (!driver) {
    throw notFound("Assigned driver not found");
  }
  const uniqueStations = new Set(input.stationIds);
  if (uniqueStations.size !== input.stationIds.length) {
    throw badRequest("Duplicate station ids are not allowed");
  }

  for (const stationId of input.stationIds) {
    const station = await getStationById(stationId);
    if (!station || station.is_active === 0) {
      throw notFound("Station not found");
    }
  }

  const routeId = await createRoute({
    createdByEmployeeId: input.context.employeeId,
    createdByRoleId: input.context.roleId,
    assignedDriverEmployeeId: input.assignedDriverEmployeeId,
    plannedFuelAmount: input.plannedFuelAmount,
    paymentAmount: input.paymentAmount,
    status: ChangeRequestStatus.SUBMITTED,
    notes: input.notes ?? null,
  });

  let stopOrder = 1;
  for (const stationId of input.stationIds) {
    await createRouteStation({
      routeId,
      stationId,
      stopOrder,
    });
    stopOrder += 1;
  }

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "route_submitted",
    targetType: "route",
    targetId: routeId,
    afterState: {
      status: ChangeRequestStatus.SUBMITTED,
      assigned_driver_employee_id: input.assignedDriverEmployeeId,
    },
  });

  return routeId;
};

export const validateRoutePlan = async (input: {
  context: AuthContext;
  routeId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.VALIDATE_ROUTE_PLAN);
  const route = await getRouteById(input.routeId);
  if (!route) {
    throw notFound("Route not found");
  }
  if (route.created_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot validate own route");
  }
  assertStatusTransition(route.status, ChangeRequestStatus.VALIDATED);

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: route.created_by_role_id,
    targetEmployeeId: route.created_by_employee_id,
  });

  await setRouteValidated({
    routeId: input.routeId,
    status: ChangeRequestStatus.VALIDATED,
    validatedByEmployeeId: input.context.employeeId,
    validatedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "route_validated",
    targetType: "route",
    targetId: input.routeId,
    afterState: { status: ChangeRequestStatus.VALIDATED },
  });
};

export const approveRoutePlan = async (input: {
  context: AuthContext;
  routeId: number;
}): Promise<void> => {
  requirePermission(input.context, PermissionCodes.APPROVE_ROUTE_PLAN);
  const route = await getRouteById(input.routeId);
  if (!route) {
    throw notFound("Route not found");
  }
  if (route.created_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve own route");
  }
  if (route.validated_by_employee_id === input.context.employeeId) {
    throw forbidden("Cannot approve a route you validated");
  }
  if (!route.validated_by_employee_id || !route.validated_by_role_id) {
    throw badRequest("Route must be validated before approval");
  }

  assertStatusTransition(route.status, ChangeRequestStatus.APPROVED);

  await assertHigherRoleOrTopPeer({
    actorRoleId: input.context.roleId,
    actorEmployeeId: input.context.employeeId,
    targetRoleId: route.validated_by_role_id,
    targetEmployeeId: route.validated_by_employee_id,
  });

  await setRouteApproved({
    routeId: input.routeId,
    status: ChangeRequestStatus.APPROVED,
    approvedByEmployeeId: input.context.employeeId,
    approvedByRoleId: input.context.roleId,
  });

  await auditLog({
    actorEmployeeId: input.context.employeeId,
    actorRoleId: input.context.roleId,
    actionType: "route_approved",
    targetType: "route",
    targetId: input.routeId,
    afterState: { status: ChangeRequestStatus.APPROVED },
  });
};

export const listRoutePlans = async (input: {
  context: AuthContext;
  status?: string;
  driverId?: number;
}): Promise<unknown[]> => {
  requirePermission(input.context, PermissionCodes.VIEW_ROUTES);
  return listRoutes({ status: input.status, driverId: input.driverId });
};

export const getRoutePlan = async (input: {
  context: AuthContext;
  routeId: number;
}): Promise<Record<string, unknown>> => {
  requirePermission(input.context, PermissionCodes.VIEW_ROUTES);
  const route = await getRouteById(input.routeId);
  if (!route) {
    throw notFound("Route not found");
  }
  const stations = await listRouteStations(route.route_id);
  return { ...route, stations };
};
