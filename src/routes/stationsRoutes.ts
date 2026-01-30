import { Router } from "express";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { getStationWithOverdue, listStationsWithOverdue } from "../services/stationService";
import { badRequest, notFound } from "../utils/errors";

export const stationsRoutes = Router();

stationsRoutes.get(
  "/stations",
  requirePermission(PermissionCodes.VIEW_STATIONS),
  async (_req, res, next) => {
    try {
      const stations = await listStationsWithOverdue();
      res.json({ data: stations });
    } catch (error) {
      next(error);
    }
  }
);

stationsRoutes.get(
  "/stations/:id",
  requirePermission(PermissionCodes.VIEW_STATIONS),
  async (req, res, next) => {
    try {
      const stationId = Number(req.params.id);
      if (Number.isNaN(stationId)) {
        throw badRequest("Invalid station id");
      }
      const station = await getStationWithOverdue(stationId);
      if (!station) {
        throw notFound("Station not found");
      }
      res.json({ data: station });
    } catch (error) {
      next(error);
    }
  }
);
