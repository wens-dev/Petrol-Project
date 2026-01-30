import { Router } from "express";
import {
  listDisputeRecords,
  raiseDispute,
  rejectDisputeRecord,
  resolveDisputeRecord,
} from "../services/disputeService";
import { RequestWithContext } from "../middleware/authContext";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { requireNumber, requireString } from "../utils/validation";
import { badRequest } from "../utils/errors";

export const disputesRoutes = Router();

disputesRoutes.get(
  "/disputes",
  requirePermission(PermissionCodes.VIEW_DISPUTES),
  async (req: RequestWithContext, res, next) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const data = await listDisputeRecords({
        context: req.context!,
        status,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

disputesRoutes.post(
  "/disputes",
  async (req: RequestWithContext, res, next) => {
    try {
      const targetType = requireString(req.body.targetType, "targetType");
      const targetId = requireNumber(req.body.targetId, "targetId");
      const reason = requireString(req.body.reason, "reason");
      const disputeId = await raiseDispute({
        context: req.context!,
        targetType,
        targetId,
        reason,
      });
      res.status(201).json({ data: { disputeId } });
    } catch (error) {
      next(error);
    }
  }
);

disputesRoutes.patch(
  "/disputes/:id/resolve",
  async (req: RequestWithContext, res, next) => {
    try {
      const disputeId = Number(req.params.id);
      if (Number.isNaN(disputeId)) {
        throw badRequest("Invalid dispute id");
      }
      await resolveDisputeRecord({
        context: req.context!,
        disputeId,
        resolutionNotes: req.body.resolutionNotes
          ? requireString(req.body.resolutionNotes, "resolutionNotes")
          : null,
      });
      res.json({ data: { status: "resolved" } });
    } catch (error) {
      next(error);
    }
  }
);

disputesRoutes.patch(
  "/disputes/:id/reject",
  async (req: RequestWithContext, res, next) => {
    try {
      const disputeId = Number(req.params.id);
      if (Number.isNaN(disputeId)) {
        throw badRequest("Invalid dispute id");
      }
      await rejectDisputeRecord({
        context: req.context!,
        disputeId,
        resolutionNotes: req.body.resolutionNotes
          ? requireString(req.body.resolutionNotes, "resolutionNotes")
          : null,
      });
      res.json({ data: { status: "rejected" } });
    } catch (error) {
      next(error);
    }
  }
);
