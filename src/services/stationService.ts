import {
  createStation,
  getStationById,
  listStations,
  updateStation,
  updateStationSnapshot,
} from "../models/stationsModel";
import { badRequest, notFound } from "../utils/errors";

const allowedFrequencies = [1, 3, 5, 7];
const forbiddenSnapshotFields = [
  "last_approved_inspection_id",
  "last_approved_inspection_at",
  "last_approved_fuel_level",
  "last_approved_inspector_id",
];

const ensureAllowedFrequency = (value: number) => {
  if (!allowedFrequencies.includes(value)) {
    throw badRequest("Invalid inspection_frequency_days");
  }
};

const assertNoSnapshotMutation = (payload: Record<string, unknown>) => {
  for (const key of forbiddenSnapshotFields) {
    if (payload[key] !== undefined) {
      throw badRequest("Station snapshot fields cannot be modified directly");
    }
  }
};

export const applyStationChange = async (input: {
  actionType: string;
  entityId?: number | null;
  payload: Record<string, unknown>;
}): Promise<number | null> => {
  assertNoSnapshotMutation(input.payload);

  if (input.actionType === "CREATE") {
    const name = String(input.payload.name || "");
    const location = String(input.payload.location || "");
    const maxCapacity = Number(input.payload.max_capacity ?? input.payload.maxCapacity);
    const inspectionFrequencyDays = Number(
      input.payload.inspection_frequency_days ?? input.payload.inspectionFrequencyDays
    );
    if (!name || !location || Number.isNaN(maxCapacity)) {
      throw badRequest("name, location, and max_capacity are required");
    }
    if (Number.isNaN(inspectionFrequencyDays)) {
      throw badRequest("inspection_frequency_days is required");
    }
    ensureAllowedFrequency(inspectionFrequencyDays);
    const stationId = await createStation({
      name,
      location,
      maxCapacity,
      inspectionFrequencyDays,
      notes: (input.payload.notes as string) ?? null,
      isActive: input.payload.is_active === false ? false : true,
    });
    return stationId;
  }

  if (!input.entityId) {
    throw badRequest("Station entity_id is required");
  }
  const existing = await getStationById(input.entityId);
  if (!existing) {
    throw notFound("Station not found");
  }

  if (input.actionType === "UPDATE") {
    const inspectionFrequencyDays =
      input.payload.inspection_frequency_days !== undefined
        ? Number(input.payload.inspection_frequency_days)
        : input.payload.inspectionFrequencyDays !== undefined
        ? Number(input.payload.inspectionFrequencyDays)
        : undefined;
    if (inspectionFrequencyDays !== undefined) {
      if (Number.isNaN(inspectionFrequencyDays)) {
        throw badRequest("inspection_frequency_days must be a number");
      }
      ensureAllowedFrequency(inspectionFrequencyDays);
    }
    const maxCapacity =
      input.payload.max_capacity !== undefined
        ? Number(input.payload.max_capacity)
        : input.payload.maxCapacity !== undefined
        ? Number(input.payload.maxCapacity)
        : undefined;
    if (maxCapacity !== undefined && Number.isNaN(maxCapacity)) {
      throw badRequest("max_capacity must be a number");
    }
    await updateStation(input.entityId, {
      name: input.payload.name as string,
      location: input.payload.location as string,
      maxCapacity,
      inspectionFrequencyDays,
      notes: (input.payload.notes as string) ?? null,
      isActive: input.payload.is_active as boolean,
    });
    return input.entityId;
  }

  if (input.actionType === "DEACTIVATE") {
    await updateStation(input.entityId, { isActive: false });
    return input.entityId;
  }

  throw badRequest("Unsupported station change action");
};

export const listStationsWithOverdue = async (): Promise<
  Array<Record<string, unknown>>
> => {
  const stations = await listStations();
  return stations.map((station) => ({
    ...station,
    overdue: isOverdue(station.last_approved_inspection_at, station.inspection_frequency_days),
  }));
};

export const getStationWithOverdue = async (
  stationId: number
): Promise<Record<string, unknown> | null> => {
  const station = await getStationById(stationId);
  if (!station) {
    return null;
  }
  return {
    ...station,
    overdue: isOverdue(station.last_approved_inspection_at, station.inspection_frequency_days),
  };
};

export const updateStationFromInspection = async (input: {
  stationId: number;
  inspectionId: number;
  fuelLevel: number;
  approvedAt: string;
  inspectorEmployeeId: number;
}): Promise<void> => {
  await updateStationSnapshot(input);
};

const isOverdue = (
  lastApprovedAt: string | null,
  frequencyDays: number
): boolean => {
  if (!lastApprovedAt) {
    return true;
  }
  const last = new Date(lastApprovedAt);
  if (Number.isNaN(last.getTime())) {
    return true;
  }
  const due = new Date(last);
  due.setDate(due.getDate() + frequencyDays);
  return new Date() > due;
};
