import { Router } from "express";
import { RequestWithContext } from "../middleware/authContext";
import {
  approveRoutePlan,
  getRoutePlan,
  listRoutePlans,
  submitRoutePlan,
  validateRoutePlan,
} from "../services/routeService";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest } from "../utils/errors";
import { requireNumber, requireString } from "../utils/validation";

export const routesRoutes = Router();

routesRoutes.get(
  "/routes",
  requirePermission(PermissionCodes.VIEW_ROUTES),
  async (req: RequestWithContext, res, next) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const driverIdParam = req.query.driverId;
      const driverId = driverIdParam ? Number(driverIdParam) : undefined;
      if (driverIdParam && Number.isNaN(driverId)) {
        throw badRequest("Invalid driverId");
      }
      const data = await listRoutePlans({
        context: req.context!,
        status,
        driverId,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

routesRoutes.get(
  "/routes/:id",
  requirePermission(PermissionCodes.VIEW_ROUTES),
  async (req: RequestWithContext, res, next) => {
    try {
      const routeId = Number(req.params.id);
      if (Number.isNaN(routeId)) {
        throw badRequest("Invalid route id");
      }
      const data = await getRoutePlan({ context: req.context!, routeId });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

routesRoutes.post(
  "/routes",
  async (req: RequestWithContext, res, next) => {
    try {
      const assignedDriverEmployeeId = requireNumber(
        req.body.assignedDriverEmployeeId,
        "assignedDriverEmployeeId"
      );
      const stationIds = req.body.stationIds as number[];
      if (!Array.isArray(stationIds)) {
        throw badRequest("stationIds must be an array");
      }
      const plannedFuelAmount = requireNumber(
        req.body.plannedFuelAmount,
        "plannedFuelAmount"
      );
      const paymentAmount = requireNumber(
        req.body.paymentAmount,
        "paymentAmount"
      );
      const notes = req.body.notes ? requireString(req.body.notes, "notes") : null;

      const routeId = await submitRoutePlan({
        context: req.context!,
        assignedDriverEmployeeId,
        stationIds,
        plannedFuelAmount,
        paymentAmount,
        notes,
      });
      res.status(201).json({ data: { routeId } });
    } catch (error) {
      next(error);
    }
  }
);

routesRoutes.patch(
  "/routes/:id/validate",
  async (req: RequestWithContext, res, next) => {
    try {
      const routeId = Number(req.params.id);
      if (Number.isNaN(routeId)) {
        throw badRequest("Invalid route id");
      }
      await validateRoutePlan({
        context: req.context!,
        routeId,
      });
      res.json({ data: { status: "validated" } });
    } catch (error) {
      next(error);
    }
  }
);

routesRoutes.patch(
  "/routes/:id/approve",
  async (req: RequestWithContext, res, next) => {
    try {
      const routeId = Number(req.params.id);
      if (Number.isNaN(routeId)) {
        throw badRequest("Invalid route id");
      }
      await approveRoutePlan({
        context: req.context!,
        routeId,
      });
      res.json({ data: { status: "approved" } });
    } catch (error) {
      next(error);
    }
  }
);
