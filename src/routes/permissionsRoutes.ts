import { Router } from "express";
import { getPermissionById, listPermissions } from "../models/permissionsModel";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest, notFound } from "../utils/errors";

export const permissionsRoutes = Router();

permissionsRoutes.get(
  "/permissions",
  requirePermission(PermissionCodes.VIEW_PERMISSIONS),
  async (_req, res, next) => {
    try {
      const permissions = await listPermissions();
      res.json({ data: permissions });
    } catch (error) {
      next(error);
    }
  }
);

permissionsRoutes.get(
  "/permissions/:id",
  requirePermission(PermissionCodes.VIEW_PERMISSIONS),
  async (req, res, next) => {
    try {
      const permissionId = Number(req.params.id);
      if (Number.isNaN(permissionId)) {
        throw badRequest("Invalid permission id");
      }
      const permission = await getPermissionById(permissionId);
      if (!permission) {
        throw notFound("Permission not found");
      }
      res.json({ data: permission });
    } catch (error) {
      next(error);
    }
  }
);
