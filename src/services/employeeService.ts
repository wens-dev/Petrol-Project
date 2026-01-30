import {
  createEmployee,
  getEmployeeById,
  updateEmployee,
} from "../models/employeesModel";
import { badRequest, notFound } from "../utils/errors";

export const applyEmployeeChange = async (input: {
  actionType: string;
  entityId?: number | null;
  payload: Record<string, unknown>;
}): Promise<number | null> => {
  if (input.actionType === "CREATE") {
    const fullName = String(
      input.payload.full_name || input.payload.fullName || ""
    );
    if (!fullName) {
      throw badRequest("Employee full_name is required");
    }
    const employeeId = await createEmployee({
      fullName,
      callSign: (input.payload.call_sign as string) ?? (input.payload.callSign as string),
      rankTitle: (input.payload.rank_title as string) ?? (input.payload.rankTitle as string),
      payType: (input.payload.pay_type as string) ?? (input.payload.payType as string),
      status: (input.payload.status as string) ?? undefined,
      internalNotes:
        (input.payload.internal_notes as string) ??
        (input.payload.internalNotes as string),
    });
    return employeeId;
  }

  if (input.actionType === "UPDATE") {
    if (!input.entityId) {
      throw badRequest("Employee entity_id is required for update");
    }
    const existing = await getEmployeeById(input.entityId);
    if (!existing) {
      throw notFound("Employee not found");
    }
    await updateEmployee(input.entityId, {
      fullName: input.payload.full_name as string,
      callSign: (input.payload.call_sign as string) ?? null,
      rankTitle: (input.payload.rank_title as string) ?? null,
      payType: (input.payload.pay_type as string) ?? null,
      status: (input.payload.status as string) ?? undefined,
      internalNotes: (input.payload.internal_notes as string) ?? null,
    });
    return input.entityId;
  }

  if (input.actionType === "DEACTIVATE") {
    if (!input.entityId) {
      throw badRequest("Employee entity_id is required for deactivation");
    }
    const existing = await getEmployeeById(input.entityId);
    if (!existing) {
      throw notFound("Employee not found");
    }
    await updateEmployee(input.entityId, { status: "inactive" });
    return input.entityId;
  }

  throw badRequest("Unsupported employee change action");
};
