import { Router } from "express";
import { listRoleAssignments } from "../models/roleAssignmentsModel";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest } from "../utils/errors";

export const roleAssignmentsRoutes = Router();

roleAssignmentsRoutes.get(
  "/role-assignments",
  requirePermission(PermissionCodes.VIEW_EMPLOYEES),
  async (req, res, next) => {
    try {
      const employeeIdParam = req.query.employeeId;
      const employeeId = employeeIdParam
        ? Number(employeeIdParam)
        : undefined;
      if (employeeIdParam && Number.isNaN(employeeId)) {
        throw badRequest("Invalid employeeId");
      }
      const assignments = await listRoleAssignments(employeeId);
      res.json({ data: assignments });
    } catch (error) {
      next(error);
    }
  }
);
