import { execute, query } from "../db/pool";

export interface StationRow {
  station_id: number;
  name: string;
  location: string;
  max_capacity: number;
  inspection_frequency_days: number;
  last_approved_inspection_id: number | null;
  last_approved_inspection_at: string | null;
  last_approved_fuel_level: number | null;
  last_approved_inspector_id: number | null;
  notes: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export const listStations = async (): Promise<StationRow[]> => {
  return query<StationRow[]>("SELECT * FROM stations ORDER BY station_id");
};

export const getStationById = async (
  stationId: number
): Promise<StationRow | null> => {
  const rows = await query<StationRow[]>(
    "SELECT * FROM stations WHERE station_id = :stationId",
    { stationId }
  );
  return rows[0] || null;
};

export const createStation = async (input: {
  name: string;
  location: string;
  maxCapacity: number;
  inspectionFrequencyDays: number;
  notes?: string | null;
  isActive?: boolean;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO stations
      (name, location, max_capacity, inspection_frequency_days, notes, is_active)
     VALUES
      (:name, :location, :maxCapacity, :inspectionFrequencyDays, :notes, :isActive)`,
    {
      name: input.name,
      location: input.location,
      maxCapacity: input.maxCapacity,
      inspectionFrequencyDays: input.inspectionFrequencyDays,
      notes: input.notes ?? null,
      isActive: input.isActive === false ? 0 : 1,
    }
  );
  return Number(result.insertId);
};

export const updateStation = async (
  stationId: number,
  input: {
    name?: string;
    location?: string;
    maxCapacity?: number;
    inspectionFrequencyDays?: number;
    notes?: string | null;
    isActive?: boolean;
  }
): Promise<void> => {
  const fields: string[] = [];
  const params: Record<string, unknown> = { stationId };

  if (input.name !== undefined) {
    fields.push("name = :name");
    params.name = input.name;
  }
  if (input.location !== undefined) {
    fields.push("location = :location");
    params.location = input.location;
  }
  if (input.maxCapacity !== undefined) {
    fields.push("max_capacity = :maxCapacity");
    params.maxCapacity = input.maxCapacity;
  }
  if (input.inspectionFrequencyDays !== undefined) {
    fields.push("inspection_frequency_days = :inspectionFrequencyDays");
    params.inspectionFrequencyDays = input.inspectionFrequencyDays;
  }
  if (input.notes !== undefined) {
    fields.push("notes = :notes");
    params.notes = input.notes;
  }
  if (input.isActive !== undefined) {
    fields.push("is_active = :isActive");
    params.isActive = input.isActive ? 1 : 0;
  }

  if (fields.length === 0) {
    return;
  }

  await execute(
    `UPDATE stations SET ${fields.join(", ")} WHERE station_id = :stationId`,
    params
  );
};

export const updateStationSnapshot = async (input: {
  stationId: number;
  inspectionId: number;
  fuelLevel: number;
  approvedAt: string;
  inspectorEmployeeId: number;
}): Promise<void> => {
  await execute(
    `UPDATE stations
     SET last_approved_inspection_id = :inspectionId,
         last_approved_inspection_at = :approvedAt,
         last_approved_fuel_level = :fuelLevel,
         last_approved_inspector_id = :inspectorEmployeeId
     WHERE station_id = :stationId`,
    input
  );
};
