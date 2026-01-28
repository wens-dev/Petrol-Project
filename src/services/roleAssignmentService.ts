import {
  createRoleAssignment,
  getActiveRoleAssignment,
  listRoleAssignments,
  revokeRoleAssignment,
} from "../models/roleAssignmentsModel";
import { getEmployeeById } from "../models/employeesModel";
import { getRoleById } from "../models/rolesModel";
import { badRequest, conflict, forbidden, notFound } from "../utils/errors";

export const applyRoleAssignmentChange = async (input: {
  actionType: string;
  entityId?: number | null;
  payload: Record<string, unknown>;
  actorEmployeeId: number;
}): Promise<number | null> => {
  if (input.actionType === "ASSIGN") {
    const employeeId = Number(
      input.payload.employee_id ?? input.payload.employeeId
    );
    const roleId = Number(input.payload.role_id ?? input.payload.roleId);
    if (Number.isNaN(employeeId) || Number.isNaN(roleId)) {
      throw badRequest("employee_id and role_id are required");
    }
    if (employeeId === input.actorEmployeeId) {
      throw forbidden("Cannot modify own role assignment");
    }
    const [employee, role] = await Promise.all([
      getEmployeeById(employeeId),
      getRoleById(roleId),
    ]);
    if (!employee) {
      throw notFound("Employee not found");
    }
    if (!role) {
      throw notFound("Role not found");
    }
    const active = await getActiveRoleAssignment(employeeId);
    if (active) {
      throw conflict("Employee already has an active role assignment");
    }
    const assignmentId = await createRoleAssignment({
      employeeId,
      roleId,
      assignedByEmployeeId: input.actorEmployeeId,
    });
    return assignmentId;
  }

  if (input.actionType === "REVOKE") {
    if (!input.entityId) {
      throw badRequest("assignment entity_id is required");
    }
    const assignments = await listRoleAssignments();
    const target = assignments.find(
      (assignment) => assignment.assignment_id === input.entityId
    );
    if (!target) {
      throw notFound("Role assignment not found");
    }
    if (target.employee_id === input.actorEmployeeId) {
      throw forbidden("Cannot modify own role assignment");
    }
    if (target.is_active === 0) {
      throw conflict("Role assignment already inactive");
    }
    await revokeRoleAssignment(input.entityId);
    return input.entityId;
  }

  throw badRequest("Unsupported role assignment action");
};
