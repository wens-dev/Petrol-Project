import { getActivePermissionCodesForRole } from "../models/rolePermissionsModel";

export const getPermissionsForRole = async (
  roleId: number
): Promise<string[]> => {
  return getActivePermissionCodesForRole(roleId);
};

export const hasPermission = async (
  roleId: number,
  permissionCode: string
): Promise<boolean> => {
  const permissions = await getActivePermissionCodesForRole(roleId);
  return permissions.includes(permissionCode);
};
