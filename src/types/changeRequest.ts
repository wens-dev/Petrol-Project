export const ChangeRequestEntity = {
  EMPLOYEE: "employee",
  ROLE: "role",
  PERMISSION: "permission",
  STATION: "station",
  ROLE_ASSIGNMENT: "role_assignment",
  ROLE_PERMISSION: "role_permission",
} as const;

export type ChangeRequestEntity =
  (typeof ChangeRequestEntity)[keyof typeof ChangeRequestEntity];

export const ChangeRequestAction = {
  CREATE: "CREATE",
  UPDATE: "UPDATE",
  DEACTIVATE: "DEACTIVATE",
  ASSIGN: "ASSIGN",
  REVOKE: "REVOKE",
} as const;

export type ChangeRequestAction =
  (typeof ChangeRequestAction)[keyof typeof ChangeRequestAction];
