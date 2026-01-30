import { Router } from "express";
import { RequestWithContext } from "../middleware/authContext";
import {
  approveContract,
  getContractRecord,
  listContractRecords,
  submitContract,
  validateContract,
} from "../services/contractService";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest } from "../utils/errors";
import { requireString } from "../utils/validation";

export const contractsRoutes = Router();

contractsRoutes.get(
  "/contracts",
  requirePermission(PermissionCodes.VIEW_CONTRACTS),
  async (req: RequestWithContext, res, next) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const data = await listContractRecords({
        context: req.context!,
        status,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

contractsRoutes.get(
  "/contracts/:id",
  requirePermission(PermissionCodes.VIEW_CONTRACTS),
  async (req: RequestWithContext, res, next) => {
    try {
      const contractId = Number(req.params.id);
      if (Number.isNaN(contractId)) {
        throw badRequest("Invalid contract id");
      }
      const data = await getContractRecord({
        context: req.context!,
        contractId,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

contractsRoutes.post(
  "/contracts",
  async (req: RequestWithContext, res, next) => {
    try {
      const title = requireString(req.body.title, "title");
      const partnerName = requireString(req.body.partnerName, "partnerName");
      const startDate = requireString(req.body.startDate, "startDate");
      const description = req.body.description
        ? requireString(req.body.description, "description")
        : null;
      const optionalEndDate = req.body.optionalEndDate
        ? requireString(req.body.optionalEndDate, "optionalEndDate")
        : null;

      const contractId = await submitContract({
        context: req.context!,
        title,
        partnerName,
        description,
        startDate,
        optionalEndDate,
      });
      res.status(201).json({ data: { contractId } });
    } catch (error) {
      next(error);
    }
  }
);

contractsRoutes.patch(
  "/contracts/:id/validate",
  async (req: RequestWithContext, res, next) => {
    try {
      const contractId = Number(req.params.id);
      if (Number.isNaN(contractId)) {
        throw badRequest("Invalid contract id");
      }
      await validateContract({
        context: req.context!,
        contractId,
      });
      res.json({ data: { status: "validated" } });
    } catch (error) {
      next(error);
    }
  }
);

contractsRoutes.patch(
  "/contracts/:id/approve",
  async (req: RequestWithContext, res, next) => {
    try {
      const contractId = Number(req.params.id);
      if (Number.isNaN(contractId)) {
        throw badRequest("Invalid contract id");
      }
      await approveContract({
        context: req.context!,
        contractId,
      });
      res.json({ data: { status: "approved" } });
    } catch (error) {
      next(error);
    }
  }
);
