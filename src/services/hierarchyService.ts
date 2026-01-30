import { getHighestRoleLevel, getRoleById } from "../models/rolesModel";
import { forbidden, notFound } from "../utils/errors";

export const getRoleLevel = async (roleId: number): Promise<number> => {
  const role = await getRoleById(roleId);
  if (!role) {
    throw notFound("Role not found");
  }
  return role.hierarchy_level;
};

export const isHigherRole = async (
  actorRoleId: number,
  targetRoleId: number
): Promise<boolean> => {
  const [actorLevel, targetLevel] = await Promise.all([
    getRoleLevel(actorRoleId),
    getRoleLevel(targetRoleId),
  ]);
  return actorLevel > targetLevel;
};

export const isTopLevelRole = async (roleId: number): Promise<boolean> => {
  const [roleLevel, highestLevel] = await Promise.all([
    getRoleLevel(roleId),
    getHighestRoleLevel(),
  ]);
  return roleLevel === highestLevel;
};

export const assertHigherRole = async (
  actorRoleId: number,
  targetRoleId: number
): Promise<void> => {
  const higher = await isHigherRole(actorRoleId, targetRoleId);
  if (!higher) {
    throw forbidden("Hierarchy violation: higher role required");
  }
};

export const assertHigherRoleOrTopPeer = async (input: {
  actorRoleId: number;
  actorEmployeeId: number;
  targetRoleId: number;
  targetEmployeeId: number;
}): Promise<void> => {
  const higher = await isHigherRole(input.actorRoleId, input.targetRoleId);
  if (higher) {
    return;
  }

  const [actorIsTop, targetIsTop] = await Promise.all([
    isTopLevelRole(input.actorRoleId),
    isTopLevelRole(input.targetRoleId),
  ]);

  if (actorIsTop && targetIsTop && input.actorEmployeeId !== input.targetEmployeeId) {
    return;
  }

  throw forbidden("Hierarchy violation: higher role required");
};
