import { Router } from "express";
import { RequestWithContext } from "../middleware/authContext";
import { requirePermission } from "../middleware/requirePermission";
import { getInspectionById } from "../models/inspectionsModel";
import { approveInspection, listInspectionRecords, submitInspection, validateInspection } from "../services/inspectionService";
import { PermissionCodes } from "../types/permissions";
import { badRequest, notFound } from "../utils/errors";
import { requireNumber, requireString } from "../utils/validation";

export const inspectionsRoutes = Router();

inspectionsRoutes.get(
  "/inspections",
  requirePermission(PermissionCodes.VIEW_INSPECTIONS),
  async (req: RequestWithContext, res, next) => {
    try {
      const stationIdParam = req.query.stationId;
      const status = req.query.status ? String(req.query.status) : undefined;
      const stationId = stationIdParam ? Number(stationIdParam) : undefined;
      if (stationIdParam && Number.isNaN(stationId)) {
        throw badRequest("Invalid stationId");
      }
      const data = await listInspectionRecords({
        context: req.context!,
        stationId,
        status,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

inspectionsRoutes.get(
  "/inspections/:id",
  requirePermission(PermissionCodes.VIEW_INSPECTIONS),
  async (req, res, next) => {
    try {
      const inspectionId = Number(req.params.id);
      if (Number.isNaN(inspectionId)) {
        throw badRequest("Invalid inspection id");
      }
      const inspection = await getInspectionById(inspectionId);
      if (!inspection) {
        throw notFound("Inspection not found");
      }
      res.json({ data: inspection });
    } catch (error) {
      next(error);
    }
  }
);

inspectionsRoutes.post(
  "/inspections",
  async (req: RequestWithContext, res, next) => {
    try {
      const stationId = requireNumber(req.body.stationId, "stationId");
      const fuelLevel = requireNumber(req.body.fuelLevel, "fuelLevel");
      const notes = req.body.notes ? requireString(req.body.notes, "notes") : null;
      const inspectionId = await submitInspection({
        context: req.context!,
        stationId,
        fuelLevel,
        notes,
      });
      res.status(201).json({ data: { inspectionId } });
    } catch (error) {
      next(error);
    }
  }
);

inspectionsRoutes.patch(
  "/inspections/:id/validate",
  async (req: RequestWithContext, res, next) => {
    try {
      const inspectionId = Number(req.params.id);
      if (Number.isNaN(inspectionId)) {
        throw badRequest("Invalid inspection id");
      }
      await validateInspection({
        context: req.context!,
        inspectionId,
      });
      res.json({ data: { status: "validated" } });
    } catch (error) {
      next(error);
    }
  }
);

inspectionsRoutes.patch(
  "/inspections/:id/approve",
  async (req: RequestWithContext, res, next) => {
    try {
      const inspectionId = Number(req.params.id);
      if (Number.isNaN(inspectionId)) {
        throw badRequest("Invalid inspection id");
      }
      await approveInspection({
        context: req.context!,
        inspectionId,
      });
      res.json({ data: { status: "approved" } });
    } catch (error) {
      next(error);
    }
  }
);
