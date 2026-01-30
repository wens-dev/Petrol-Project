import { Router } from "express";
import { listEmployees, getEmployeeById } from "../models/employeesModel";
import { requirePermission } from "../middleware/requirePermission";
import { PermissionCodes } from "../types/permissions";
import { badRequest, notFound } from "../utils/errors";

export const employeesRoutes = Router();

employeesRoutes.get(
  "/employees",
  requirePermission(PermissionCodes.VIEW_EMPLOYEES),
  async (_req, res, next) => {
    try {
      const employees = await listEmployees();
      res.json({ data: employees });
    } catch (error) {
      next(error);
    }
  }
);

employeesRoutes.get(
  "/employees/:id",
  requirePermission(PermissionCodes.VIEW_EMPLOYEES),
  async (req, res, next) => {
    try {
      const employeeId = Number(req.params.id);
      if (Number.isNaN(employeeId)) {
        throw badRequest("Invalid employee id");
      }
      const employee = await getEmployeeById(employeeId);
      if (!employee) {
        throw notFound("Employee not found");
      }
      res.json({ data: employee });
    } catch (error) {
      next(error);
    }
  }
);
