import { execute, query } from "../db/pool";

export interface InspectionRow {
  inspection_id: number;
  station_id: number;
  inspector_employee_id: number;
  inspector_role_id: number;
  fuel_level: number;
  notes: string | null;
  status: string;
  submitted_at: string;
  validated_by_employee_id: number | null;
  validated_by_role_id: number | null;
  validated_at: string | null;
  approved_by_employee_id: number | null;
  approved_by_role_id: number | null;
  approved_at: string | null;
}

export const createInspection = async (input: {
  stationId: number;
  inspectorEmployeeId: number;
  inspectorRoleId: number;
  fuelLevel: number;
  notes?: string | null;
  status: string;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO inspections
      (station_id, inspector_employee_id, inspector_role_id, fuel_level, notes, status)
     VALUES
      (:stationId, :inspectorEmployeeId, :inspectorRoleId, :fuelLevel, :notes, :status)`,
    {
      stationId: input.stationId,
      inspectorEmployeeId: input.inspectorEmployeeId,
      inspectorRoleId: input.inspectorRoleId,
      fuelLevel: input.fuelLevel,
      notes: input.notes ?? null,
      status: input.status,
    }
  );
  return Number(result.insertId);
};

export const getInspectionById = async (
  inspectionId: number
): Promise<InspectionRow | null> => {
  const rows = await query<InspectionRow[]>(
    "SELECT * FROM inspections WHERE inspection_id = :inspectionId",
    { inspectionId }
  );
  return rows[0] || null;
};

export const listInspections = async (filters?: {
  stationId?: number;
  status?: string;
}): Promise<InspectionRow[]> => {
  const conditions: string[] = [];
  const params: Record<string, unknown> = {};

  if (filters?.stationId !== undefined) {
    conditions.push("station_id = :stationId");
    params.stationId = filters.stationId;
  }
  if (filters?.status) {
    conditions.push("status = :status");
    params.status = filters.status;
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  return query<InspectionRow[]>(
    `SELECT * FROM inspections ${whereClause} ORDER BY inspection_id DESC`,
    params
  );
};

export const setInspectionValidated = async (input: {
  inspectionId: number;
  status: string;
  validatedByEmployeeId: number;
  validatedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE inspections
     SET status = :status,
         validated_by_employee_id = :validatedByEmployeeId,
         validated_by_role_id = :validatedByRoleId,
         validated_at = CURRENT_TIMESTAMP
     WHERE inspection_id = :inspectionId`,
    {
      inspectionId: input.inspectionId,
      status: input.status,
      validatedByEmployeeId: input.validatedByEmployeeId,
      validatedByRoleId: input.validatedByRoleId,
    }
  );
};

export const setInspectionApproved = async (input: {
  inspectionId: number;
  status: string;
  approvedByEmployeeId: number;
  approvedByRoleId: number;
}): Promise<void> => {
  await execute(
    `UPDATE inspections
     SET status = :status,
         approved_by_employee_id = :approvedByEmployeeId,
         approved_by_role_id = :approvedByRoleId,
         approved_at = CURRENT_TIMESTAMP
     WHERE inspection_id = :inspectionId`,
    {
      inspectionId: input.inspectionId,
      status: input.status,
      approvedByEmployeeId: input.approvedByEmployeeId,
      approvedByRoleId: input.approvedByRoleId,
    }
  );
};
