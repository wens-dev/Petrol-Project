import { execute, query } from "../db/pool";

export interface RouteStationRow {
  route_station_id: number;
  route_id: number;
  station_id: number;
  stop_order: number;
}

export const createRouteStation = async (input: {
  routeId: number;
  stationId: number;
  stopOrder: number;
}): Promise<number> => {
  const result = await execute(
    `INSERT INTO route_stations (route_id, station_id, stop_order)
     VALUES (:routeId, :stationId, :stopOrder)`,
    {
      routeId: input.routeId,
      stationId: input.stationId,
      stopOrder: input.stopOrder,
    }
  );
  return Number(result.insertId);
};

export const listRouteStations = async (
  routeId: number
): Promise<RouteStationRow[]> => {
  return query<RouteStationRow[]>(
    "SELECT * FROM route_stations WHERE route_id = :routeId ORDER BY stop_order",
    { routeId }
  );
};
