import { Router } from "express";
import { listRolePermissions } from "../models/rolePermissionsModel";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest } from "../utils/errors";

export const rolePermissionsRoutes = Router();

rolePermissionsRoutes.get(
  "/role-permissions",
  requirePermission(PermissionCodes.VIEW_ROLES),
  async (req, res, next) => {
    try {
      const roleIdParam = req.query.roleId;
      const roleId = roleIdParam ? Number(roleIdParam) : undefined;
      if (roleIdParam && Number.isNaN(roleId)) {
        throw badRequest("Invalid roleId");
      }
      const rolePermissions = await listRolePermissions(roleId);
      res.json({ data: rolePermissions });
    } catch (error) {
      next(error);
    }
  }
);
