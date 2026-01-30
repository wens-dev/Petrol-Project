import {
  addRolePermission,
  findActiveRolePermission,
  listRolePermissions,
  revokeRolePermission,
} from "../models/rolePermissionsModel";
import { getPermissionById } from "../models/permissionsModel";
import { getRoleById } from "../models/rolesModel";
import { badRequest, conflict, forbidden, notFound } from "../utils/errors";

export const applyRolePermissionChange = async (input: {
  actionType: string;
  entityId?: number | null;
  payload: Record<string, unknown>;
  actorRoleId: number;
  actorEmployeeId: number;
}): Promise<number | null> => {
  if (input.actionType === "ASSIGN") {
    const roleId = Number(input.payload.role_id ?? input.payload.roleId);
    const permissionId = Number(
      input.payload.permission_id ?? input.payload.permissionId
    );
    if (Number.isNaN(roleId) || Number.isNaN(permissionId)) {
      throw badRequest("role_id and permission_id are required");
    }
    if (roleId === input.actorRoleId) {
      throw forbidden("Cannot modify own role permissions");
    }
    const [role, permission] = await Promise.all([
      getRoleById(roleId),
      getPermissionById(permissionId),
    ]);
    if (!role) {
      throw notFound("Role not found");
    }
    if (!permission) {
      throw notFound("Permission not found");
    }
    const existing = await findActiveRolePermission(roleId, permissionId);
    if (existing) {
      throw conflict("Role permission already active");
    }
    const rolePermissionId = await addRolePermission({
      roleId,
      permissionId,
      assignedByEmployeeId: input.actorEmployeeId,
    });
    return rolePermissionId;
  }

  if (input.actionType === "REVOKE") {
    if (!input.entityId) {
      throw badRequest("role_permission entity_id is required");
    }
    const rolePermissions = await listRolePermissions();
    const target = rolePermissions.find(
      (row) => row.role_permission_id === input.entityId
    );
    if (!target) {
      throw notFound("Role permission not found");
    }
    if (target.role_id === input.actorRoleId) {
      throw forbidden("Cannot modify own role permissions");
    }
    if (target.is_active === 0) {
      throw conflict("Role permission already inactive");
    }
    await revokeRolePermission(input.entityId);
    return input.entityId;
  }

  throw badRequest("Unsupported role permission action");
};
