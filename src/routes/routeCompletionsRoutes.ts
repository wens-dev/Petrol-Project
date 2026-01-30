import { Router } from "express";
import { RequestWithContext } from "../middleware/authContext";
import {
  approveRouteCompletion,
  getRouteCompletionRecord,
  listRouteCompletionRecords,
  submitRouteCompletion,
  validateRouteCompletion,
} from "../services/routeCompletionService";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest } from "../utils/errors";
import { requireNumber, requireString } from "../utils/validation";

export const routeCompletionsRoutes = Router();

routeCompletionsRoutes.get(
  "/route-completions",
  requirePermission(PermissionCodes.VIEW_ROUTE_COMPLETIONS),
  async (req: RequestWithContext, res, next) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const routeIdParam = req.query.routeId;
      const routeId = routeIdParam ? Number(routeIdParam) : undefined;
      if (routeIdParam && Number.isNaN(routeId)) {
        throw badRequest("Invalid routeId");
      }
      const data = await listRouteCompletionRecords({
        context: req.context!,
        routeId,
        status,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

routeCompletionsRoutes.get(
  "/route-completions/:id",
  requirePermission(PermissionCodes.VIEW_ROUTE_COMPLETIONS),
  async (req: RequestWithContext, res, next) => {
    try {
      const routeCompletionId = Number(req.params.id);
      if (Number.isNaN(routeCompletionId)) {
        throw badRequest("Invalid route completion id");
      }
      const data = await getRouteCompletionRecord({
        context: req.context!,
        routeCompletionId,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

routeCompletionsRoutes.post(
  "/route-completions",
  async (req: RequestWithContext, res, next) => {
    try {
      const routeId = requireNumber(req.body.routeId, "routeId");
      const completionNotes = req.body.completionNotes
        ? requireString(req.body.completionNotes, "completionNotes")
        : null;
      const routeCompletionId = await submitRouteCompletion({
        context: req.context!,
        routeId,
        completionNotes,
      });
      res.status(201).json({ data: { routeCompletionId } });
    } catch (error) {
      next(error);
    }
  }
);

routeCompletionsRoutes.patch(
  "/route-completions/:id/validate",
  async (req: RequestWithContext, res, next) => {
    try {
      const routeCompletionId = Number(req.params.id);
      if (Number.isNaN(routeCompletionId)) {
        throw badRequest("Invalid route completion id");
      }
      await validateRouteCompletion({
        context: req.context!,
        routeCompletionId,
      });
      res.json({ data: { status: "validated" } });
    } catch (error) {
      next(error);
    }
  }
);

routeCompletionsRoutes.patch(
  "/route-completions/:id/approve",
  async (req: RequestWithContext, res, next) => {
    try {
      const routeCompletionId = Number(req.params.id);
      if (Number.isNaN(routeCompletionId)) {
        throw badRequest("Invalid route completion id");
      }
      await approveRouteCompletion({
        context: req.context!,
        routeCompletionId,
      });
      res.json({ data: { status: "approved" } });
    } catch (error) {
      next(error);
    }
  }
);
