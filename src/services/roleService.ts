import { createRole, getRoleById, updateRole } from "../models/rolesModel";
import { badRequest, forbidden, notFound } from "../utils/errors";

export const applyRoleChange = async (input: {
  actionType: string;
  entityId?: number | null;
  payload: Record<string, unknown>;
}): Promise<number | null> => {
  if (input.actionType === "CREATE") {
    const roleName = String(input.payload.role_name || input.payload.roleName || "");
    const hierarchyLevel = Number(
      input.payload.hierarchy_level ?? input.payload.hierarchyLevel
    );
    if (!roleName || Number.isNaN(hierarchyLevel)) {
      throw badRequest("Role name and hierarchy_level are required");
    }
    const roleId = await createRole({
      roleName,
      hierarchyLevel,
      isImmutable: Boolean(input.payload.is_immutable ?? input.payload.isImmutable),
      isActive: input.payload.is_active === false ? false : true,
    });
    return roleId;
  }

  if (!input.entityId) {
    throw badRequest("Role entity_id is required");
  }

  const existing = await getRoleById(input.entityId);
  if (!existing) {
    throw notFound("Role not found");
  }
  if (existing.is_immutable === 1) {
    throw forbidden("Immutable role cannot be modified");
  }

  if (input.actionType === "UPDATE") {
    await updateRole(input.entityId, {
      roleName: input.payload.role_name as string,
      hierarchyLevel: input.payload.hierarchy_level as number,
      isActive: input.payload.is_active as boolean,
    });
    return input.entityId;
  }

  if (input.actionType === "DEACTIVATE") {
    await updateRole(input.entityId, { isActive: false });
    return input.entityId;
  }

  throw badRequest("Unsupported role change action");
};
