import { Router } from "express";
import { RequestWithContext } from "../middleware/authContext";
import {
  approvePayrollBatch,
  getPayrollBatchRecord,
  getPayrollItemRecord,
  listPayrollBatchesRecords,
  listPayrollItemRecords,
  submitPayrollBatch,
  validatePayrollBatch,
  voidPayrollItemRecord,
} from "../services/payrollService";
import { recordPayment, listPaymentRecords } from "../services/paymentService";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest } from "../utils/errors";
import { requireNumber, requireString } from "../utils/validation";

export const payrollRoutes = Router();

payrollRoutes.get(
  "/payroll-batches",
  requirePermission(PermissionCodes.VIEW_PAYROLL),
  async (req: RequestWithContext, res, next) => {
    try {
      const status = req.query.status ? String(req.query.status) : undefined;
      const data = await listPayrollBatchesRecords({
        context: req.context!,
        status,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.get(
  "/payroll-batches/:id",
  requirePermission(PermissionCodes.VIEW_PAYROLL),
  async (req: RequestWithContext, res, next) => {
    try {
      const payrollBatchId = Number(req.params.id);
      if (Number.isNaN(payrollBatchId)) {
        throw badRequest("Invalid payroll batch id");
      }
      const data = await getPayrollBatchRecord({
        context: req.context!,
        payrollBatchId,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.post(
  "/payroll-batches",
  async (req: RequestWithContext, res, next) => {
    try {
      const periodStart = requireString(req.body.periodStart, "periodStart");
      const periodEnd = requireString(req.body.periodEnd, "periodEnd");
      const inspectionIds = Array.isArray(req.body.inspectionIds)
        ? req.body.inspectionIds
        : [];
      const routeCompletionIds = Array.isArray(req.body.routeCompletionIds)
        ? req.body.routeCompletionIds
        : [];

      const payrollBatchId = await submitPayrollBatch({
        context: req.context!,
        periodStart,
        periodEnd,
        inspectionIds,
        routeCompletionIds,
      });
      res.status(201).json({ data: { payrollBatchId } });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.patch(
  "/payroll-batches/:id/validate",
  async (req: RequestWithContext, res, next) => {
    try {
      const payrollBatchId = Number(req.params.id);
      if (Number.isNaN(payrollBatchId)) {
        throw badRequest("Invalid payroll batch id");
      }
      await validatePayrollBatch({
        context: req.context!,
        payrollBatchId,
      });
      res.json({ data: { status: "validated" } });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.patch(
  "/payroll-batches/:id/approve",
  async (req: RequestWithContext, res, next) => {
    try {
      const payrollBatchId = Number(req.params.id);
      if (Number.isNaN(payrollBatchId)) {
        throw badRequest("Invalid payroll batch id");
      }
      await approvePayrollBatch({
        context: req.context!,
        payrollBatchId,
      });
      res.json({ data: { status: "approved" } });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.get(
  "/payroll-items",
  requirePermission(PermissionCodes.VIEW_PAYROLL),
  async (req: RequestWithContext, res, next) => {
    try {
      const payrollBatchIdParam = req.query.payrollBatchId;
      const status = req.query.status ? String(req.query.status) : undefined;
      const payrollBatchId = payrollBatchIdParam
        ? Number(payrollBatchIdParam)
        : undefined;
      if (payrollBatchIdParam && Number.isNaN(payrollBatchId)) {
        throw badRequest("Invalid payrollBatchId");
      }
      const data = await listPayrollItemRecords({
        context: req.context!,
        payrollBatchId,
        status,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.get(
  "/payroll-items/:id",
  requirePermission(PermissionCodes.VIEW_PAYROLL),
  async (req: RequestWithContext, res, next) => {
    try {
      const payrollItemId = Number(req.params.id);
      if (Number.isNaN(payrollItemId)) {
        throw badRequest("Invalid payroll item id");
      }
      const data = await getPayrollItemRecord({
        context: req.context!,
        payrollItemId,
      });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.patch(
  "/payroll-items/:id/void",
  async (req: RequestWithContext, res, next) => {
    try {
      const payrollItemId = Number(req.params.id);
      if (Number.isNaN(payrollItemId)) {
        throw badRequest("Invalid payroll item id");
      }
      const voidReason = req.body.voidReason
        ? requireString(req.body.voidReason, "voidReason")
        : null;
      await voidPayrollItemRecord({
        context: req.context!,
        payrollItemId,
        voidReason,
      });
      res.json({ data: { status: "voided" } });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.post(
  "/payments",
  async (req: RequestWithContext, res, next) => {
    try {
      const payrollItemId = requireNumber(req.body.payrollItemId, "payrollItemId");
      const amount = requireNumber(req.body.amount, "amount");
      const notes = req.body.notes ? requireString(req.body.notes, "notes") : null;
      const paymentId = await recordPayment({
        context: req.context!,
        payrollItemId,
        amount,
        notes,
      });
      res.status(201).json({ data: { paymentId } });
    } catch (error) {
      next(error);
    }
  }
);

payrollRoutes.get(
  "/payments",
  requirePermission(PermissionCodes.VIEW_PAYROLL),
  async (req: RequestWithContext, res, next) => {
    try {
      const data = await listPaymentRecords({ context: req.context! });
      res.json({ data });
    } catch (error) {
      next(error);
    }
  }
);
