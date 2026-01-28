import { Router } from "express";
import { getRoleById, listRoles } from "../models/rolesModel";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest, notFound } from "../utils/errors";

export const rolesRoutes = Router();

rolesRoutes.get(
  "/roles",
  requirePermission(PermissionCodes.VIEW_ROLES),
  async (_req, res, next) => {
    try {
      const roles = await listRoles();
      res.json({ data: roles });
    } catch (error) {
      next(error);
    }
  }
);

rolesRoutes.get(
  "/roles/:id",
  requirePermission(PermissionCodes.VIEW_ROLES),
  async (req, res, next) => {
    try {
      const roleId = Number(req.params.id);
      if (Number.isNaN(roleId)) {
        throw badRequest("Invalid role id");
      }
      const role = await getRoleById(roleId);
      if (!role) {
        throw notFound("Role not found");
      }
      res.json({ data: role });
    } catch (error) {
      next(error);
    }
  }
);
