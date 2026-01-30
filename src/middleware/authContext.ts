import { Request, Response, NextFunction } from "express";
import { getEmployeeById } from "../models/employeesModel";
import { getActiveRoleAssignment } from "../models/roleAssignmentsModel";
import { getRoleById } from "../models/rolesModel";
import { getPermissionsForRole } from "../services/permissionService";
import { AuthContext } from "../types/auth";
import { forbidden } from "../utils/errors";

export interface RequestWithContext extends Request {
  context?: AuthContext;
}

export const attachAuthContext = async (
  req: RequestWithContext,
  _res: Response,
  next: NextFunction
) => {
  const rawEmployeeId = req.header("x-employee-id");
  if (!rawEmployeeId) {
    return next(forbidden("Missing x-employee-id header"));
  }

  const employeeId = Number(rawEmployeeId);
  if (Number.isNaN(employeeId)) {
    return next(forbidden("Invalid x-employee-id header"));
  }

  try {
    const employee = await getEmployeeById(employeeId);
    if (!employee) {
      return next(forbidden("Unknown employee"));
    }

    const assignment = await getActiveRoleAssignment(employeeId);
    if (!assignment) {
      return next(forbidden("No active role assignment"));
    }

    const role = await getRoleById(assignment.role_id);
    if (!role || role.is_active === 0) {
      return next(forbidden("Invalid or inactive role"));
    }

    const permissions = await getPermissionsForRole(role.role_id);
    req.context = {
      employeeId,
      roleId: role.role_id,
      roleLevel: role.hierarchy_level,
      permissions,
    };
    return next();
  } catch (error) {
    return next(error);
  }
};
