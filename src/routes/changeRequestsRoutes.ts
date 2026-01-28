import { Router } from "express";
import {
  approveChangeRequest,
  listRequests,
  rejectChangeRequest,
  submitChangeRequest,
  validateChangeRequest,
} from "../services/changeRequestService";
import { RequestWithContext } from "../middleware/authContext";
import {
  ChangeRequestAction,
  ChangeRequestEntity,
} from "../types/changeRequest";
import {
  requireEnum,
  requireNumber,
  requireObject,
  requireString,
} from "../utils/validation";
import { getChangeRequestById } from "../models/changeRequestsModel";
import { PermissionCodes } from "../types/permissions";
import { requirePermission } from "../middleware/requirePermission";
import { badRequest, notFound } from "../utils/errors";

export const changeRequestsRoutes = Router();

changeRequestsRoutes.get(
  "/change-requests",
  requirePermission(PermissionCodes.VIEW_CHANGE_REQUESTS),
  async (req: RequestWithContext, res, next) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const data = await listRequests({
        context: req.context!,
        status,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

changeRequestsRoutes.get(
  "/change-requests/:id",
  requirePermission(PermissionCodes.VIEW_CHANGE_REQUESTS),
  async (req, res, next) => {
    try {
      const changeRequestId = Number(req.params.id);
      if (Number.isNaN(changeRequestId)) {
        throw badRequest("Invalid change request id");
      }
      const changeRequest = await getChangeRequestById(changeRequestId);
      if (!changeRequest) {
        throw notFound("Change request not found");
      }
      res.json({ data: changeRequest });
    } catch (error) {
      next(error);
    }
  }
);

changeRequestsRoutes.post(
  "/change-requests",
  async (req: RequestWithContext, res, next) => {
    try {
      const entityType = requireEnum(
        req.body.entityType,
        "entityType",
        Object.values(ChangeRequestEntity)
      );
      const actionType = requireEnum(
        req.body.actionType,
        "actionType",
        Object.values(ChangeRequestAction)
      );
      const payload = requireObject(req.body.payload, "payload");
      const reason = req.body.reason ? requireString(req.body.reason, "reason") : null;
      const entityId = req.body.entityId ? requireNumber(req.body.entityId, "entityId") : null;

      const changeRequestId = await submitChangeRequest({
        context: req.context!,
        entityType,
        entityId,
        actionType,
        payload,
        reason,
      });
      res.status(201).json({ data: { changeRequestId } });
    } catch (error) {
      next(error);
    }
  }
);

changeRequestsRoutes.patch(
  "/change-requests/:id/validate",
  async (req: RequestWithContext, res, next) => {
    try {
      const changeRequestId = Number(req.params.id);
      if (Number.isNaN(changeRequestId)) {
        throw badRequest("Invalid change request id");
      }
      await validateChangeRequest({
        context: req.context!,
        changeRequestId,
        validationNotes: req.body.validationNotes
          ? requireString(req.body.validationNotes, "validationNotes")
          : null,
      });
      res.json({ data: { status: "validated" } });
    } catch (error) {
      next(error);
    }
  }
);

changeRequestsRoutes.patch(
  "/change-requests/:id/approve",
  async (req: RequestWithContext, res, next) => {
    try {
      const changeRequestId = Number(req.params.id);
      if (Number.isNaN(changeRequestId)) {
        throw badRequest("Invalid change request id");
      }
      await approveChangeRequest({
        context: req.context!,
        changeRequestId,
        approvalNotes: req.body.approvalNotes
          ? requireString(req.body.approvalNotes, "approvalNotes")
          : null,
      });
      res.json({ data: { status: "approved" } });
    } catch (error) {
      next(error);
    }
  }
);

changeRequestsRoutes.patch(
  "/change-requests/:id/reject",
  async (req: RequestWithContext, res, next) => {
    try {
      const changeRequestId = Number(req.params.id);
      if (Number.isNaN(changeRequestId)) {
        throw badRequest("Invalid change request id");
      }
      await rejectChangeRequest({
        context: req.context!,
        changeRequestId,
        approvalNotes: req.body.approvalNotes
          ? requireString(req.body.approvalNotes, "approvalNotes")
          : null,
      });
      res.json({ data: { status: "rejected" } });
    } catch (error) {
      next(error);
    }
  }
);
