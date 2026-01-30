import { execute, query } from "../db/pool";

export interface RouteRow {
  route_id: number;
  created_by_employee_id: number;
  created_by_role_id: number;
  assigned_driver_employee_id: number;
  planned_fuel_amount: number;
  payment_amount: number;
  status: string;
  notes: string | null;
  submitted_at: string;
  validated_by_employee_id: number | null;
  validated_by_role_id: number | null;
  validated_at: string | null;
  approved_by_employee_id: number | null;
  approved_by_role_id: number | null;
  approved_at: string | null;
}

export const createRoute = async (input: {
  createdByEmployeeId: number;
  createdByRoleId: number;
  assignedDriverEmployeeId: number;
  plannedFuelAmount: number;
  paymentAmount: number;
  status: string;
  notes?: string | null;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO routes
      (created_by_employee_id, created_by_role_id, assigned_driver_employee_id,
       planned_fuel_amount, payment_amount, status, notes)
     VALUES
      (:createdByEmployeeId, :createdByRoleId, :assignedDriverEmployeeId,
       :plannedFuelAmount, :paymentAmount, :status, :notes)`,
    {
      createdByEmployeeId: input.createdByEmployeeId,
      createdByRoleId: input.createdByRoleId,
      assignedDriverEmployeeId: input.assignedDriverEmployeeId,
      plannedFuelAmount: input.plannedFuelAmount,
      paymentAmount: input.paymentAmount,
      status: input.status,
      notes: input.notes ?? null,
    }
  );
  return Number(result.insertId);
};

export const getRouteById = async (
  routeId: number
): Promise<RouteRow | null> => {
  const rows = await query<RouteRow[]>(
    "SELECT * FROM routes WHERE route_id = :routeId",
    { routeId }
  );
  return rows[0] || null;
};

export const listRoutes = async (filters?: {
  status?: string;
  driverId?: number;
}): Promise<RouteRow[]> => {
  const conditions: string[] = [];
  const params: Record<string, unknown> = {};
  if (filters?.status) {
    conditions.push("status = :status");
    params.status = filters.status;
  }
  if (filters?.driverId !== undefined) {
    conditions.push("assigned_driver_employee_id = :driverId");
    params.driverId = filters.driverId;
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return query<RouteRow[]>(
    `SELECT * FROM routes ${whereClause} ORDER BY route_id DESC`,
    params
  );
};

export const setRouteValidated = async (input: {
  routeId: number;
  status: string;
  validatedByEmployeeId: number;
  validatedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE routes
     SET status = :status,
         validated_by_employee_id = :validatedByEmployeeId,
         validated_by_role_id = :validatedByRoleId,
         validated_at = CURRENT_TIMESTAMP
     WHERE route_id = :routeId`,
    {
      routeId: input.routeId,
      status: input.status,
      validatedByEmployeeId: input.validatedByEmployeeId,
      validatedByRoleId: input.validatedByRoleId,
    }
  );
};

export const setRouteApproved = async (input: {
  routeId: number;
  status: string;
  approvedByEmployeeId: number;
  approvedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE routes
     SET status = :status,
         approved_by_employee_id = :approvedByEmployeeId,
         approved_by_role_id = :approvedByRoleId,
         approved_at = CURRENT_TIMESTAMP
     WHERE route_id = :routeId`,
    {
      routeId: input.routeId,
      status: input.status,
      approvedByEmployeeId: input.approvedByEmployeeId,
      approvedByRoleId: input.approvedByRoleId,
    }
  );
};
