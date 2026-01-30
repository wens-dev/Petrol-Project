export const PayrollItemStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  VOIDED: "VOIDED",
} as const;

export type PayrollItemStatus =
  (typeof PayrollItemStatus)[keyof typeof PayrollItemStatus];

export const PayrollSourceType = {
  INSPECTION: "inspection",
  ROUTE_COMPLETION: "route_completion",
} as const;

export type PayrollSourceType =
  (typeof PayrollSourceType)[keyof typeof PayrollSourceType];
