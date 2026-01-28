import { createAuditLog } from "../models/auditLogModel";

export const auditLog = async (input: {
  actorEmployeeId: number;
  actorRoleId: number;
  actionType: string;
  targetType: string;
  targetId?: number | null;
  beforeState?: Record<string, unknown> | null;
  afterState?: Record<string, unknown> | null;
  notes?: string | null;
}): Promise<number> => {
  return createAuditLog(input);
};
