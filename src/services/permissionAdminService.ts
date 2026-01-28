import {
  createPermission,
  getPermissionById,
  updatePermission,
} from "../models/permissionsModel";
import { badRequest, notFound } from "../utils/errors";

export const applyPermissionChange = async (input: {
  actionType: string;
  entityId?: number | null;
  payload: Record<string, unknown>;
}): Promise<number | null> => {
  if (input.actionType === "CREATE") {
    const permissionCode = String(
      input.payload.permission_code || input.payload.permissionCode || ""
    );
    if (!permissionCode) {
      throw badRequest("permission_code is required");
    }
    const permissionId = await createPermission({
      permissionCode,
      description:
        (input.payload.description as string) ??
        (input.payload.permission_description as string),
      isActive: input.payload.is_active === false ? false : true,
    });
    return permissionId;
  }

  if (!input.entityId) {
    throw badRequest("Permission entity_id is required");
  }

  const existing = await getPermissionById(input.entityId);
  if (!existing) {
    throw notFound("Permission not found");
  }

  if (input.actionType === "UPDATE") {
    await updatePermission(input.entityId, {
      description: input.payload.description as string,
      isActive: input.payload.is_active as boolean,
    });
    return input.entityId;
  }

  if (input.actionType === "DEACTIVATE") {
    await updatePermission(input.entityId, { isActive: false });
    return input.entityId;
  }

  throw badRequest("Unsupported permission change action");
};
