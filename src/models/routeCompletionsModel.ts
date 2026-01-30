import { execute, query } from "../db/pool";

export interface RouteCompletionRow {
  route_completion_id: number;
  route_id: number;
  driver_employee_id: number;
  driver_role_id: number;
  completion_notes: string | null;
  status: string;
  submitted_at: string;
  validated_by_employee_id: number | null;
  validated_by_role_id: number | null;
  validated_at: string | null;
  approved_by_employee_id: number | null;
  approved_by_role_id: number | null;
  approved_at: string | null;
}

export const createRouteCompletion = async (input: {
  routeId: number;
  driverEmployeeId: number;
  driverRoleId: number;
  completionNotes?: string | null;
  status: string;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO route_completions
      (route_id, driver_employee_id, driver_role_id, completion_notes, status)
     VALUES
      (:routeId, :driverEmployeeId, :driverRoleId, :completionNotes, :status)`,
    {
      routeId: input.routeId,
      driverEmployeeId: input.driverEmployeeId,
      driverRoleId: input.driverRoleId,
      completionNotes: input.completionNotes ?? null,
      status: input.status,
    }
  );
  return Number(result.insertId);
};

export const getRouteCompletionById = async (
  routeCompletionId: number
): Promise<RouteCompletionRow | null> => {
  const rows = await query<RouteCompletionRow[]>(
    "SELECT * FROM route_completions WHERE route_completion_id = :routeCompletionId",
    { routeCompletionId }
  );
  return rows[0] || null;
};

export const listRouteCompletions = async (filters?: {
  routeId?: number;
  status?: string;
}): Promise<RouteCompletionRow[]> => {
  const conditions: string[] = [];
  const params: Record<string, unknown> = {};
  if (filters?.routeId !== undefined) {
    conditions.push("route_id = :routeId");
    params.routeId = filters.routeId;
  }
  if (filters?.status) {
    conditions.push("status = :status");
    params.status = filters.status;
  }
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return query<RouteCompletionRow[]>(
    `SELECT * FROM route_completions ${whereClause} ORDER BY route_completion_id DESC`,
    params
  );
};

export const setRouteCompletionValidated = async (input: {
  routeCompletionId: number;
  status: string;
  validatedByEmployeeId: number;
  validatedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE route_completions
     SET status = :status,
         validated_by_employee_id = :validatedByEmployeeId,
         validated_by_role_id = :validatedByRoleId,
         validated_at = CURRENT_TIMESTAMP
     WHERE route_completion_id = :routeCompletionId`,
    {
      routeCompletionId: input.routeCompletionId,
      status: input.status,
      validatedByEmployeeId: input.validatedByEmployeeId,
      validatedByRoleId: input.validatedByRoleId,
    }
  );
};

export const setRouteCompletionApproved = async (input: {
  routeCompletionId: number;
  status: string;
  approvedByEmployeeId: number;
  approvedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE route_completions
     SET status = :status,
         approved_by_employee_id = :approvedByEmployeeId,
         approved_by_role_id = :approvedByRoleId,
         approved_at = CURRENT_TIMESTAMP
     WHERE route_completion_id = :routeCompletionId`,
    {
      routeCompletionId: input.routeCompletionId,
      status: input.status,
      approvedByEmployeeId: input.approvedByEmployeeId,
      approvedByRoleId: input.approvedByRoleId,
    }
  );
};
