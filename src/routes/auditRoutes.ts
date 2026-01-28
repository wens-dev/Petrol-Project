import { Router } from "express";
import { listAuditLogs } from "../models/auditLogModel";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";

export const auditRoutes = Router();

auditRoutes.get(
  "/audit-logs",
  requirePermission(PermissionCodes.VIEW_AUDIT_LOG),
  async (_req, res, next) => {
    try {
      const data = await listAuditLogs();
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);
